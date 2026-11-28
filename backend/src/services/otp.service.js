import { randomInt } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { OtpVerification } from '../models/OtpVerification.js';
import { ApiError } from '../utils/ApiError.js';

export const OTP_TTL_MINUTES = 5;
export const OTP_RESEND_COOLDOWN_SECONDS = 60;
export const OTP_MAX_ATTEMPTS = 5;

const generateCode = () => String(randomInt(0, 1_000_000)).padStart(6, '0');

/**
 * Create a fresh code for (user, purpose), replacing any previous one.
 * Enforces the resend cooldown. Returns the plain code for delivery only.
 */
export async function issueOtp(user, purpose) {
  const email = user.email.toLowerCase();
  const existing = await OtpVerification.findOne({ email, purpose }).sort({ lastSentAt: -1 });

  if (existing) {
    const elapsed = (Date.now() - existing.lastSentAt.getTime()) / 1000;
    if (elapsed < OTP_RESEND_COOLDOWN_SECONDS) {
      const wait = Math.ceil(OTP_RESEND_COOLDOWN_SECONDS - elapsed);
      const err = new ApiError(429, `Please wait ${wait} seconds before requesting another code.`);
      err.errors = [{ field: 'retryAfter', message: String(wait) }];
      throw err;
    }
  }

  const code = generateCode();
  const now = new Date();
  // Invalidate every previous code for this purpose before storing the new one.
  await OtpVerification.deleteMany({ email, purpose });
  await OtpVerification.create({
    user: user._id,
    email,
    purpose,
    codeHash: await bcrypt.hash(code, 10),
    expiresAt: new Date(now.getTime() + OTP_TTL_MINUTES * 60 * 1000),
    lastSentAt: now,
  });
  return code;
}

/**
 * Check a submitted code. Wrong codes count toward the attempt limit; a
 * correct code is consumed immediately so it can never be replayed.
 */
export async function verifyOtp(email, purpose, code) {
  const invalid = () => ApiError.badRequest('Invalid or expired code', [{ field: 'otp', message: 'Invalid or expired code' }]);
  const record = await OtpVerification.findOne({ email: email.toLowerCase(), purpose });

  if (!record || record.expiresAt.getTime() < Date.now()) throw invalid();
  if (record.attempts >= OTP_MAX_ATTEMPTS) {
    throw ApiError.badRequest('Too many incorrect attempts. Request a new code.', [
      { field: 'otp', message: 'Too many incorrect attempts. Request a new code.' },
    ]);
  }

  const matches = await bcrypt.compare(String(code), record.codeHash);
  if (!matches) {
    await OtpVerification.updateOne({ _id: record._id }, { $inc: { attempts: 1 } });
    throw invalid();
  }

  await OtpVerification.deleteOne({ _id: record._id });
  return record.user;
}
