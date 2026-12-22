import bcrypt from 'bcryptjs';
import { isPartnerRole, PARTNER_ID_RE, User } from '../models/User.js';
import { OtpVerification } from '../models/OtpVerification.js';
import { issueOtp, verifyOtp, OTP_TTL_MINUTES, OTP_RESEND_COOLDOWN_SECONDS } from '../services/otp.service.js';
import { sendPasswordResetOtp, sendVerificationOtp } from '../services/email.service.js';
import { recordLoginAttempt } from '../services/loginTracking.js';
import { notifyAdminsOfApplication } from '../services/partner.service.js';
import { clearLoginLock } from '../middleware/rateLimiter.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { RevokedSession } from '../models/RevokedSession.js';
import { releaseUserFilesLater, storeUserImage } from '../services/userFiles.js';
import { SESSION_COOKIE, endSession, readSession, sessionFingerprint, startSession } from '../utils/session.js';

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
    // An abandoned (never verified) partner application becomes a homeowner sign-up.
    existing.set({ fullName, username, phone, passwordHash, role: 'customer', approval: undefined, partnerProfile: undefined });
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

/**
 * POST /api/auth/apply - a supervisor, contractor or material supplier applies.
 * They verify their email next; the admin then approves or rejects. Nobody can
 * sign in as a partner until approval issues their Sankalp ID.
 */
export async function apply(req, res) {
  const { type, fullName, email, phone, password, state, city, about } = req.body;
  const existing = await User.findOne({ email });
  // A verified account keeps its email, unless it is a rejected application being resubmitted.
  const resubmission = existing?.approval?.status === 'rejected';
  if (existing?.emailVerifiedAt && !resubmission) {
    const pending = existing.approval?.status === 'pending';
    throw ApiError.conflict(
      pending
        ? 'You have already applied with this email. The admin will email you once it is reviewed.'
        : 'This email already has a Sankalp account. Please use a different email for your application.',
      [{ field: 'email', message: pending ? 'Application already submitted' : 'Email already registered' }],
    );
  }

  const b = req.body;
  const partnerProfile = {
    state,
    city,
    about,
    experienceYears: b.experienceYears,
    qualification: b.qualification,
    trade: b.trade,
    companyName: b.companyName,
    business:
      type === 'supplier'
        ? {
            name: b.businessName,
            gstNumber: b.gstNumber,
            supplierType: b.supplierType,
            address: b.address,
            district: b.district,
            pincode: b.pincode,
            latitude: b.latitude,
            longitude: b.longitude,
            deliveryAvailable: b.deliveryAvailable,
            deliveryRadiusKm: b.deliveryRadiusKm,
          }
        : undefined,
  };
  const fields = {
    fullName,
    phone,
    passwordHash: await bcrypt.hash(password, BCRYPT_ROUNDS),
    role: type,
    username: undefined,
    // Resubmitting proves the inbox again before it reaches the admin.
    emailVerifiedAt: null,
    approval: { status: 'pending', submittedAt: new Date() },
    partnerProfile,
  };

  let user;
  if (existing) {
    existing.set(fields);
    user = await existing.save();
  } else {
    user = await User.create({ ...fields, email });
  }

  const code = await issueOtp(user, 'verify_email');
  await sendVerificationOtp(user.email, code, OTP_TTL_MINUTES);
  sendSuccess(res, {
    status: 201,
    message: 'Application started. Check your email for the 6-digit code to confirm your email address.',
    data: { verificationRequired: true, email: user.email, ...otpMeta },
  });
}

/**
 * POST /api/auth/verify-email - activates the account and signs the user in.
 * For a partner application it only confirms the email and sends it to the admin.
 */
export async function verifyEmail(req, res) {
  const { email, otp } = req.body;
  const user = await User.findOne({ email });
  if (!user || user.emailVerifiedAt) {
    throw ApiError.badRequest('Invalid or expired code', [{ field: 'otp', message: 'Invalid or expired code' }]);
  }

  await verifyOtp(email, 'verify_email', otp);

  if (isPartnerRole(user.role) && user.approval?.status !== 'approved') {
    await User.updateOne({ _id: user._id }, { $set: { emailVerifiedAt: new Date() } });
    await notifyAdminsOfApplication(user);
    return sendSuccess(res, {
      message: 'Email verified. Your application is now with the Sankalp admin.',
      data: { applicationSubmitted: true, type: user.role, status: 'pending' },
    });
  }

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

const PORTAL_LABEL = { homeowner: 'Homeowner', supervisor: 'Supervisor', contractor: 'Contractor', supplier: 'Material supplier' };
const PREFIX_PORTAL = { SV: 'supervisor', CT: 'contractor', MS: 'supplier' };
const portalOf = (role) => (isPartnerRole(role) ? role : 'homeowner');

/**
 * POST /api/auth/login
 *   portal "homeowner" (default): email or username - homeowners and admins.
 *   portal "supervisor" | "contractor" | "supplier": the Sankalp ID issued on approval.
 */
export async function login(req, res) {
  const { email: identifier, password, remember, portal } = req.body;
  const byId = portal !== 'homeowner';

  if (byId) {
    const id = identifier.replace(/\s+/g, '').toUpperCase();
    if (!PARTNER_ID_RE.test(id)) {
      throw ApiError.badRequest(`Sign in with your Sankalp ID (for example ${portal === 'supervisor' ? 'SV' : portal === 'contractor' ? 'CT' : 'MS'}-0001), not your email.`, [
        { field: 'email', message: 'Enter your Sankalp ID' },
      ]);
    }
    // The prefix is part of the ID itself, so pointing to the right tab reveals nothing.
    const idPortal = PREFIX_PORTAL[id.slice(0, 2)];
    if (idPortal !== portal) {
      throw ApiError.badRequest(`${id} is a ${PORTAL_LABEL[idPortal].toLowerCase()} ID. Choose the "${PORTAL_LABEL[idPortal]}" tab.`, [
        { field: 'email', message: `Use the ${PORTAL_LABEL[idPortal]} tab` },
      ]);
    }
  }

  const query = byId
    ? { partnerId: identifier.replace(/\s+/g, '').toUpperCase() }
    : { $or: [{ email: identifier }, { username: identifier }] };
  const user = await User.findOne(query).select('+passwordHash +tokenVersion');

  const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  // Every outcome is recorded in loginEvents; the client-facing answers stay as generic as before.
  const fail = async (result, error) => {
    await recordLoginAttempt(req, { user, identifier, result });
    throw error;
  };
  const invalid = byId ? 'Invalid Sankalp ID or password' : 'Invalid email or password';
  if (!user) await fail('unknown_account', ApiError.unauthorized(invalid));
  if (!valid) await fail('invalid_password', ApiError.unauthorized(invalid));
  // Only after the password is right: say which tab this account belongs to.
  if (portalOf(user.role) !== portal) {
    const right = PORTAL_LABEL[portalOf(user.role)];
    await fail(
      'wrong_portal',
      new ApiError(
        403,
        !isPartnerRole(user.role)
          ? 'This account signs in on the "Homeowner" tab with its email address.'
          : user.partnerId
            ? `This is a ${right.toLowerCase()} account. Choose the "${right}" tab and sign in with your Sankalp ID ${user.partnerId}.`
            : user.approval?.status === 'rejected'
              ? 'Your application was not approved. The email we sent you has the reason, and you can apply again.'
              : 'Your application has not been approved yet. You can sign in once the admin approves it and emails you your Sankalp ID.',
        [{ field: 'portal', message: portalOf(user.role) }],
      ),
    );
  }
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
  // Clearing the cookie is not enough: a copy of the token would keep working
  // until it expires. Remember its fingerprint so requireAuth refuses it.
  const token = req.cookies?.[SESSION_COOKIE];
  let payload = null;
  try {
    payload = token ? readSession(token) : null;
  } catch {
    // Already expired or not ours: nothing to revoke.
  }
  if (payload?.exp) {
    await RevokedSession.updateOne(
      { tokenHash: sessionFingerprint(token) },
      { $setOnInsert: { expiresAt: new Date(payload.exp * 1000) } },
      { upsert: true },
    ).catch((err) => console.error(`[auth] could not revoke session: ${err.message}`));
  }
  endSession(res);
  sendSuccess(res, { message: 'Signed out' });
}

/** GET /api/auth/me */
export async function me(req, res) {
  sendSuccess(res, { data: { user: req.user.toPublic() } });
}

/** The account a reset is for: by email (homeowners, admins) or by Sankalp ID (partners). */
const resetTarget = ({ email, partnerId }) => (partnerId ? { partnerId } : { email });

/** POST /api/auth/forgot-password - always answers generically. */
export async function forgotPassword(req, res) {
  const user = await User.findOne({ ...resetTarget(req.body), isActive: true });

  if (user?.emailVerifiedAt) {
    const code = await issueOtp(user, 'reset_password');
    await sendPasswordResetOtp(user.email, code, OTP_TTL_MINUTES);
  }
  sendSuccess(res, {
    message: req.body.partnerId
      ? 'If that Sankalp ID exists, a reset code has been sent to its registered email.'
      : 'If an account exists for that email, a reset code has been sent.',
    data: otpMeta,
  });
}

/** POST /api/auth/reset-password - verifies the code, sets the password, revokes all sessions. */
export async function resetPassword(req, res) {
  const { otp, newPassword } = req.body;
  // Partners reset by ID; their code was sent to (and is stored under) the account's email.
  const account = await User.findOne(resetTarget(req.body), { email: 1 }).lean();
  if (!account) throw ApiError.badRequest('Invalid or expired code', [{ field: 'otp', message: 'Invalid or expired code' }]);
  const { email } = account;
  const userId = await verifyOtp(email, 'reset_password', otp);

  const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  const user = await User.findOneAndUpdate(
    { _id: userId, email },
    { $set: { passwordHash }, $inc: { tokenVersion: 1 } },
  )
    .select('username partnerId')
    .lean();
  if (!user) throw ApiError.badRequest('Invalid or expired code');

  await OtpVerification.deleteMany({ email, purpose: 'reset_password' });
  // The code proved they own the email, so lift any wrong-password lock (email, username or ID).
  clearLoginLock(email, user.username, user.partnerId?.toLowerCase());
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

/** POST /api/auth/avatar - sets a new profile photo; the old one is deleted from storage. */
export async function uploadAvatar(req, res) {
  if (!req.file) throw ApiError.badRequest('Choose a photo to upload');
  const url = await storeUserImage(req.user._id, req.file, 'avatar');
  const previous = req.user.avatarUrl;
  req.user.avatarUrl = url;
  try {
    await req.user.save();
  } catch (err) {
    releaseUserFilesLater(req.user._id, [url]);
    throw err;
  }
  if (previous) releaseUserFilesLater(req.user._id, [previous]);
  sendSuccess(res, { message: 'Profile photo updated', data: { user: req.user.toPublic() } });
}

/** DELETE /api/auth/avatar - back to initials; the photo is deleted from storage. */
export async function removeAvatar(req, res) {
  const previous = req.user.avatarUrl;
  if (previous) {
    req.user.avatarUrl = undefined;
    await req.user.save();
    releaseUserFilesLater(req.user._id, [previous]);
  }
  sendSuccess(res, { message: 'Profile photo removed', data: { user: req.user.toPublic() } });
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
