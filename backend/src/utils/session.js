import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const SESSION_COOKIE = 'token';
const DAY_MS = 24 * 60 * 60 * 1000;

function cookieOptions(maxAgeMs) {
  return {
    httpOnly: true,
    secure: env.isProd,
    // `lax` works because the frontend reaches the API on the same site
    // (Vite proxy locally, Vercel rewrite in production). Set
    // COOKIE_SAME_SITE=none only if the API is called cross-site.
    sameSite: env.COOKIE_SAME_SITE,
    path: '/',
    ...(maxAgeMs ? { maxAge: maxAgeMs } : {}),
  };
}

/** Issue a JWT for the user and set it as an HTTP-only cookie. */
export function startSession(res, user, { remember = false } = {}) {
  const days = remember ? 30 : 7;
  const token = jwt.sign(
    { sub: user._id.toString(), role: user.role, v: user.tokenVersion ?? 0 },
    env.JWT_SECRET,
    { expiresIn: `${days}d`, issuer: 'sankalp-api' },
  );
  // "Remember me" persists for 30 days; otherwise a browser-session cookie.
  res.cookie(SESSION_COOKIE, token, cookieOptions(remember ? days * DAY_MS : undefined));
}

export function endSession(res) {
  res.clearCookie(SESSION_COOKIE, cookieOptions());
}

export function readSession(token) {
  return jwt.verify(token, env.JWT_SECRET, { issuer: 'sankalp-api' });
}
