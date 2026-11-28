/**
 * NoSQL-injection and prototype-pollution guard.
 *
 * Removes any object key that starts with `$` (MongoDB operators such as
 * `$ne`, `$gt`, `$where`), contains a `.` (nested path injection), or is a
 * prototype key. Applied to body, params and query before any controller runs.
 * Validators (Zod) then enforce exact types, so a field expecting a string
 * can never receive an operator object.
 */
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function isUnsafeKey(key) {
  return key.startsWith('$') || key.includes('.') || FORBIDDEN_KEYS.has(key);
}

function clean(value) {
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) value[i] = clean(value[i]);
    return value;
  }
  if (value && typeof value === 'object' && !(value instanceof Date) && !Buffer.isBuffer(value)) {
    for (const key of Object.keys(value)) {
      if (isUnsafeKey(key)) delete value[key];
      else value[key] = clean(value[key]);
    }
  }
  return value;
}

export function sanitizeRequest(req, res, next) {
  if (req.body && typeof req.body === 'object') clean(req.body);
  if (req.params && typeof req.params === 'object') clean(req.params);

  // Express 5 exposes req.query as a getter that re-parses on each access,
  // so shadow it with a cleaned, writable own property.
  const query = clean({ ...req.query });
  Object.defineProperty(req, 'query', {
    value: query,
    writable: true,
    enumerable: true,
    configurable: true,
  });

  next();
}
