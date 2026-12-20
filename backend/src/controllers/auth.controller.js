import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { OtpVerification } from '../models/OtpVerification.js';
import { issueOtp, verifyOtp, OTP_TTL_MINUTES, OTP_RESEND_COOLDOWN_SECONDS } from '../services/otp.service.js';
import { sendPasswordResetOtp, sendVerificationOtp } from '../services/email.service.js';
import { recordLoginAttempt } from '../services/loginTracking.js';
import { clearLoginLock } from '../middleware/rateLimiter.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { endSession, startSession } from '../utils/session.js';

const BCRYPT_ROUNDS = 12;
// Compared against when an account doesn't exist, so response time doesn't reveal it.
const DUMMY_HASH = bcrypt.hashSync('sankalp-timing-equaliser', BCRYPT_ROUNDS);

const otpMeta = { otpExpiresInSeconds: OTP_TTL_MINUTES * 60, resendAfterSeconds: OTP_RESEND_COOLDOWN_SECONDS };

/** POST /api/auth/register */
export async function register(req, res) {
  const { fullName, username, email, phone, password } = req.body;

  const existing = await User.findOne({ email });
  if (existing?.emailVerifiedAt) {
    throw ApiError.conflict('An account with this email already exists. Please sign in.', [
      { field: 'email', message: 'Email already registered' },
    ]);
  }
  const usernameTaken = await User.exists({ username, _id: { $ne: existing?._id } });
  if (usernameTaken) {
    throw ApiError.conflict('That username is already taken', [{ field: 'username', message: 'Username already taken' }]);
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  let user;
  if (existing) {
    // Unverified sign-up being retried: refresh details; only the real inbox owner can verify.
    existing.set({ fullName, username, phone, passwordHash });
    user = await existing.save();
  } else {
    user = await User.create({ fullName, username, email, phone, passwordHash, role: 'customer' });
  }

  const code = await issueOtp(user, 'verify_email');
  await sendVerificationOtp(user.email, code, OTP_TTL_MINUTES);

  sendSuccess(res, {
    status: 201,
    message: 'Account created. Check your email for the 6-digit verification code.',
    data: { verificationRequired: true, email: user.email, ...otpMeta },
  });
}

/** POST /api/auth/verify-email - activates the account and signs the user in. */
export async function verifyEmail(req, res) {
  const { email, otp } = req.body;
  const user = await User.findOne({ email });
  if (!user || user.emailVerifiedAt) {
    throw ApiError.badRequest('Invalid or expired code', [{ field: 'otp', message: 'Invalid or expired code' }]);
  }

  await verifyOtp(email, 'verify_email', otp);
  // Verifying signs the user in, so it counts as their first login.
  const now = new Date();
  await User.updateOne({ _id: user._id }, { $set: { emailVerifiedAt: now, lastLoginAt: now }, $inc: { loginCount: 1 } });

  const fresh = await User.findById(user._id).select('+tokenVersion');
  await recordLoginAttempt(req, { user: fresh, identifier: email, result: 'success', method: 'email_verification' });
  startSession(res, fresh, { remember: true });
  sendSuccess(res, { message: 'Email verified successfully', data: { user: fresh.toPublic() } });
}

/** POST /api/auth/resend-verification */
export async function resendVerification(req, res) {
  const { email } = req.body;
  const generic = 'If the account needs verification, a new code has been sent.';
  const user = await User.findOne({ email });

  if (user && !user.emailVerifiedAt) {
    const code = await issueOtp(user, 'verify_email');
    await sendVerificationOtp(user.email, code, OTP_TTL_MINUTES);
  }
  sendSuccess(res, { message: generic, data: otpMeta });
}

/** POST /api/auth/login - accepts email or username. */
export async function login(req, res) {
  const { email: identifier, password, remember } = req.body;
  const user = await User.findOne({ $or: [{ email: identifier }, { username: identifier }] }).select(
    '+passwordHash +tokenVersion',
  );

  const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  // Every outcome is recorded in loginEvents; the client-facing answers stay as generic as before.
  const fail = async (result, error) => {
    await recordLoginAttempt(req, { user, identifier, result });
    throw error;
  };
  if (!user) await fail('unknown_account', ApiError.unauthorized('Invalid email or password'));
  if (!valid) await fail('invalid_password', ApiError.unauthorized('Invalid email or password'));
  if (!user.isActive) await fail('deactivated', ApiError.forbidden('This account has been deactivated. Contact support.'));
  if (!user.emailVerifiedAt) {
    await fail(
      'unverified',
      new ApiError(403, 'Please verify your email before signing in.', [{ field: 'verificationRequired', message: user.email }]),
    );
  }

  const now = new Date();
  // Atomic: concurrent logins can't lose an increment.
  await User.updateOne({ _id: user._id }, { $set: { lastLoginAt: now }, $inc: { loginCount: 1 } });
  user.lastLoginAt = now;
  await recordLoginAttempt(req, { user, identifier, result: 'success' });
  startSession(res, user, { remember });
  sendSuccess(res, { message: 'Signed in successfully', data: { user: user.toPublic() } });
}

/** POST /api/auth/logout */
export async function logout(req, res) {
  endSession(res);
  sendSuccess(res, { message: 'Signed out' });
}

/** GET /api/auth/me */
export async function me(req, res) {
  sendSuccess(res, { data: { user: req.user.toPublic() } });
}

/** POST /api/auth/forgot-password - always answers generically. */
export async function forgotPassword(req, res) {
  const { email } = req.body;
  const user = await User.findOne({ email, isActive: true });

  if (user?.emailVerifiedAt) {
    const code = await issueOtp(user, 'reset_password');
    await sendPasswordResetOtp(user.email, code, OTP_TTL_MINUTES);
  }
  sendSuccess(res, {
    message: 'If an account exists for that email, a reset code has been sent.',
    data: otpMeta,
  });
}

/** POST /api/auth/reset-password - verifies the code, sets the password, revokes all sessions. */
export async function resetPassword(req, res) {
  const { email, otp, newPassword } = req.body;
  const userId = await verifyOtp(email, 'reset_password', otp);

  const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  const user = await User.findOneAndUpdate(
    { _id: userId, email },
    { $set: { passwordHash }, $inc: { tokenVersion: 1 } },
  )
    .select('username')
    .lean();
  if (!user) throw ApiError.badRequest('Invalid or expired code');

  await OtpVerification.deleteMany({ email, purpose: 'reset_password' });
  // The code proved they own the email, so lift any wrong-password lock (by email or username).
  clearLoginLock(email, user.username);
  endSession(res);
  sendSuccess(res, { message: 'Password reset successfully. Please sign in with your new password.' });
}

/** PATCH /api/auth/profile */
export async function updateProfile(req, res) {
  const { fullName, phone, location } = req.body;
  req.user.set({ fullName, phone: phone ?? undefined, location: location ?? undefined });
  await req.user.save();
  sendSuccess(res, { message: 'Profile updated', data: { user: req.user.toPublic() } });
}

/** POST /api/auth/change-password - signs out other devices, keeps this one. */
export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash +tokenVersion');

  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw ApiError.badRequest('Current password is incorrect', [
      { field: 'currentPassword', message: 'Current password is incorrect' },
    ]);
  }

  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  await user.save();
  startSession(res, user, { remember: true });
  sendSuccess(res, { message: 'Password updated successfully' });
}

/** PATCH /api/auth/preferences */
export async function updatePreferences(req, res) {
  for (const [key, value] of Object.entries(req.body)) {
    req.user.preferences[key] = value;
  }
  await req.user.save();
  sendSuccess(res, { message: 'Preferences saved', data: { user: req.user.toPublic() } });
}
