import mongoose from 'mongoose';

export const OTP_PURPOSES = Object.freeze(['verify_email', 'reset_password']);

/**
 * One active code per (email, purpose). Codes are stored only as bcrypt
 * hashes; the TTL index lets MongoDB purge expired rows automatically.
 */
const otpSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    purpose: { type: String, enum: OTP_PURPOSES, required: true },
    codeHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
    lastSentAt: { type: Date, required: true },
  },
  { timestamps: true, collection: 'otpverifications' },
);

otpSchema.index({ email: 1, purpose: 1 });
otpSchema.index({ user: 1 });
// Keep the row a little past expiry so the resend cooldown still applies, then purge.
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 15 * 60 });

export const OtpVerification = mongoose.model('OtpVerification', otpSchema);
