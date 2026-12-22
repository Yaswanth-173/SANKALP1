import mongoose from 'mongoose';

/**
 * Sessions that were signed out before they expired (collection `revokedSessions`).
 * Only a SHA-256 fingerprint of the session token is stored, never the token.
 * MongoDB removes each entry by itself once the token would have expired anyway.
 */
const revokedSessionSchema = new mongoose.Schema(
  {
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
  },
  { collection: 'revokedSessions', versionKey: false },
);

revokedSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RevokedSession = mongoose.model('RevokedSession', revokedSessionSchema);
