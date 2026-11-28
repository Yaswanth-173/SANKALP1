import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';

/**
 * Validate and coerce request parts with Zod. Parsed values replace the
 * raw input, so controllers only ever see whitelisted, typed fields.
 *   router.post('/', validate({ body: schema }), handler)
 */
export function validate({ body, query, params } = {}) {
  return (req, res, next) => {
    if (params) Object.assign(req.params, params.parse(req.params));
    if (query) {
      Object.defineProperty(req, 'query', {
        value: query.parse(req.query),
        writable: true,
        enumerable: true,
        configurable: true,
      });
    }
    if (body) req.body = body.parse(req.body ?? {});
    next();
  };
}

/** 404 instead of a CastError when a route id isn't a valid ObjectId. */
export function validObjectId(...names) {
  return (req, res, next) => {
    for (const name of names) {
      if (!mongoose.isValidObjectId(req.params[name])) {
        return next(ApiError.notFound('Not found'));
      }
    }
    next();
  };
}
