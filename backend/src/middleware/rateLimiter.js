import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';

/**
 * Factory so each sensitive route group (auth, OTP, uploads) gets its own
 * bucket and message. Responses use the standard API error envelope. Extra
 * options (keyGenerator, skipSuccessfulRequests, ...) go to express-rate-limit.
 */
export function createLimiter({ windowMs, limit, message, ...options }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: () => env.NODE_ENV === 'test',
    ...options,
    handler: (req, res, next, options) => {
      res.status(options.statusCode).json({
        success: false,
        message: message ?? 'Too many requests, please try again later.',
      });
    },
  });
}

/** General ceiling for every /api route (roomier locally, where one developer drives every page). */
export const apiLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: env.isProd ? 300 : 3000,
  message: 'Too many requests from this network. Please wait a few minutes and try again.',
});

/*
 * Per-account limits. The IP limits trust X-Forwarded-For (TRUST_PROXY), and
 * anyone calling the Render host directly can forge that header, so these key
 * on the account or email instead and hold whatever IP the caller claims.
 * Mount them after validate(): they read the cleaned, lower-cased body.
 */

/** Wrong passwords for one email, username or Sankalp ID. Successful sign-ins don't count. */
export const loginAccountLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  // Whitespace stripped: Sankalp IDs ignore spaces, so 'ct 0001' must share 'ct-0001''s bucket.
  keyGenerator: (req) => `login:${req.body.email.replace(/\s+/g, '')}`,
  message: 'Too many wrong passwords for this account. Wait 15 minutes, or reset your password.',
});

/** Lifts that lock, e.g. after a password reset proved the person owns the email. */
export function clearLoginLock(...identifiers) {
  for (const id of identifiers) if (id) loginAccountLimiter.resetKey(`login:${id}`);
}

/** Code emails (sign-up, apply, resend, password reset) to one address or Sankalp ID. Rejected requests don't count. */
export const otpEmailLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipFailedRequests: true,
  keyGenerator: (req) => `otp:${req.body.email ?? req.body.partnerId}`,
  message: 'Too many codes sent to this email address. Please wait 15 minutes before asking again.',
});

/**
 * Site-wide ceiling on code emails, below Gmail's ~500 messages a day, so a
 * flood of fake sign-ups can't get the sending Gmail account suspended.
 * In-memory, so it resets when the server restarts.
 */
export const emailDailyCap = createLimiter({
  windowMs: 24 * 60 * 60 * 1000,
  limit: env.isProd ? 400 : 4000,
  skipFailedRequests: true,
  keyGenerator: () => 'all',
  message: 'Sankalp has sent too many emails today. Please try again tomorrow.',
});

/*
 * Photo changes, counted per signed-in account (mount after requireAuth).
 * Many people in India share one public IP on mobile data, so an IP count
 * would let one busy account block others on the same network.
 */
const photoMessage = 'Too many photo changes. Please wait a few minutes.';

/** Profile photo: upload, change or remove. */
export const avatarLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  keyGenerator: (req) => `avatar:${req.user._id}`,
  message: photoMessage,
});

/** Work photos: add, caption or remove (a full set of 12 with captions takes about 15). */
export const portfolioLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  keyGenerator: (req) => `portfolio:${req.user._id}`,
  message: photoMessage,
});
