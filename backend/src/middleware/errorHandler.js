import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Normalise any thrown error into { statusCode, message, errors }.
 * Unknown errors become a generic 500 so internals never leak to clients.
 */
function normalise(err) {
  if (err instanceof ApiError) {
    return { statusCode: err.statusCode, message: err.message, errors: err.errors };
  }

  if (err instanceof ZodError) {
    // Keep only the first message per field so forms show one clear error each.
    const seen = new Set();
    const errors = [];
    for (const i of err.issues) {
      const field = i.path.join('.') || 'form';
      if (!seen.has(field)) {
        seen.add(field);
        errors.push({ field, message: i.message });
      }
    }
    return { statusCode: 400, message: 'Please fix the highlighted fields', errors };
  }

  if (err instanceof mongoose.Error.ValidationError) {
    return {
      statusCode: 400,
      message: 'Please fix the highlighted fields',
      errors: Object.values(err.errors).map((e) => ({ field: e.path, message: e.message })),
    };
  }

  if (err instanceof mongoose.Error.CastError) {
    return { statusCode: 400, message: `Invalid value for "${err.path}"` };
  }

  // Duplicate key on a unique index (e.g. email already registered)
  if (err?.code === 11000) {
    const field = Object.keys(err.keyValue ?? err.keyPattern ?? {})[0] ?? 'field';
    return { statusCode: 409, message: `A record with this ${field} already exists` };
  }

  // body-parser errors
  if (err?.type === 'entity.parse.failed') {
    return { statusCode: 400, message: 'Malformed JSON in request body' };
  }
  if (err?.type === 'entity.too.large') {
    return { statusCode: 413, message: 'Request body is too large' };
  }

  if (err?.name === 'JsonWebTokenError' || err?.name === 'TokenExpiredError') {
    return { statusCode: 401, message: 'Your session is invalid or has expired. Please log in again.' };
  }

  return { statusCode: 500, message: 'Something went wrong on our side. Please try again.' };
}

// Express recognises error middleware by its 4-argument signature.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  const { statusCode, message, errors } = normalise(err);

  if (statusCode >= 500) {
    console.error(`[error] ${req.method} ${req.originalUrl}`, err);
  }

  const body = { success: false, message };
  if (errors) body.errors = errors;
  if (!env.isProd && statusCode >= 500) body.stack = err?.stack;

  res.status(statusCode).json(body);
}
