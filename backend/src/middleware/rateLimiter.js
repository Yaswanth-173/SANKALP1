import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';

/**
 * Factory so each sensitive route group (auth, OTP, uploads) gets its own
 * bucket and message. Responses use the standard API error envelope.
 */
export function createLimiter({ windowMs, limit, message }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: () => env.NODE_ENV === 'test',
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
