import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { RevokedSession } from '../models/RevokedSession.js';
import { SESSION_COOKIE, readSession, sessionFingerprint } from '../utils/session.js';

/**
 * Resolve the session cookie to a live user. Rejects expired tokens,
 * signed-out tokens, deactivated accounts and tokens issued before a password change.
 */
export async function requireAuth(req, res, next) {
  const token = req.cookies?.[SESSION_COOKIE];
  if (!token) return next(ApiError.unauthorized('Please sign in to continue'));

  let payload;
  try {
    payload = readSession(token);
  } catch {
    return next(ApiError.unauthorized('Your session has expired. Please sign in again.'));
  }

  const [user, signedOut] = await Promise.all([
    User.findById(payload.sub).select('+tokenVersion'),
    RevokedSession.exists({ tokenHash: sessionFingerprint(token) }),
  ]);
  if (signedOut || !user || !user.isActive || (user.tokenVersion ?? 0) !== (payload.v ?? 0)) {
    return next(ApiError.unauthorized('Your session has expired. Please sign in again.'));
  }

  req.user = user;
  next();
}

/** Use after requireAuth. Checks the account role only - routes still check resource ownership. */
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(ApiError.forbidden('You do not have access to this resource'));
    }
    next();
  };
}
