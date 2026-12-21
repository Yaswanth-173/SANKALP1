import mongoose from 'mongoose';

// wrong_portal: right password, but signed in on another role's tab (e.g. a contractor on the Homeowner tab).
export const LOGIN_RESULTS = Object.freeze(['success', 'invalid_password', 'unknown_account', 'unverified', 'deactivated', 'wrong_portal']);

/**
 * One document per sign-in attempt, successful or not (collection `loginEvents`).
 * Failed attempts for unknown accounts keep only what was typed (`identifier`).
 */
const loginEventSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    email: { type: String, default: null },
    // What was typed in the email/username box (lowercased, trimmed, max 255).
    identifier: { type: String, required: true, maxlength: 255 },
    success: { type: Boolean, required: true },
    result: { type: String, enum: LOGIN_RESULTS, required: true },
    // `email_verification`: verifying the sign-up code also signs the user in.
    method: { type: String, enum: ['password', 'email_verification'], default: 'password' },
    ip: { type: String, default: null },
    // Raw X-Forwarded-For chain, kept to confirm the proxy setup (TRUST_PROXY) in production.
    forwardedFor: { type: String, default: null },
    userAgent: { type: String, default: null, maxlength: 512 },
    device: {
      browser: { type: String, default: 'Unknown' },
      os: { type: String, default: 'Unknown' },
      type: { type: String, enum: ['desktop', 'mobile', 'tablet', 'unknown'], default: 'unknown' },
    },
  },
  { collection: 'loginEvents', timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
);

loginEventSchema.index({ createdAt: -1 });
loginEventSchema.index({ success: 1, createdAt: -1 });
loginEventSchema.index({ user: 1, createdAt: -1 });

export const LoginEvent = mongoose.model('LoginEvent', loginEventSchema);
