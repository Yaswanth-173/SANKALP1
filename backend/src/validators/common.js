import mongoose from 'mongoose';
import { z } from 'zod';
import { PARTNER_ID_RE } from '../models/User.js';

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_RE = /^(?:\+91[\s-]?)?[6-9]\d{9}$/;
export const USERNAME_RE = /^[a-zA-Z0-9_]{3,30}$/;
export const PASSWORD_RE = /^(?=.*[A-Za-z])(?=.*\d).{8,128}$/;
export const PASSWORD_MESSAGE = 'At least 8 characters, with a letter and a number';

/** Treat '', null and undefined as "not provided". */
export const blankToUndefined = (v) => (v === '' || v === null || v === undefined ? undefined : v);

export const requiredText = (message, max = 200) =>
  z
    .string({ error: message })
    .trim()
    .min(1, message)
    .max(max, `Keep this under ${max} characters`);

export const optionalText = (max = 500) =>
  z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? undefined : blankToUndefined(v)),
    z.string().trim().max(max, `Keep this under ${max} characters`).optional(),
  );

export const email = z
  .string({ error: 'Enter a valid email address' })
  .trim()
  .toLowerCase()
  .max(255)
  .regex(EMAIL_RE, 'Enter a valid email address');

export const phoneRequired = z
  .string({ error: 'Enter a valid Indian phone number' })
  .transform((v) => v.replace(/[\s-]/g, '').trim())
  .pipe(z.string().regex(PHONE_RE, 'Enter a valid Indian phone number'));

export const phoneOptional = z.preprocess(
  (v) => (typeof v === 'string' ? v.replace(/[\s-]/g, '').trim() || undefined : blankToUndefined(v)),
  z.string().regex(PHONE_RE, 'Enter a valid Indian phone number').optional(),
);

export const password = z
  .string({ error: PASSWORD_MESSAGE })
  .regex(PASSWORD_RE, PASSWORD_MESSAGE);

/** Sankalp ID of an approved partner (SV-0001, CT-0001, MS-0001). Spaces and case are ignored. */
export const partnerId = z
  .string({ error: 'Enter your Sankalp ID, for example CT-0001' })
  .transform((v) => v.replace(/\s+/g, '').toUpperCase())
  .pipe(z.string().regex(PARTNER_ID_RE, 'Enter your Sankalp ID, for example CT-0001'));

export const otp = z
  .string({ error: 'Enter the 6-digit code' })
  .trim()
  .regex(/^\d{6}$/, 'Enter the 6-digit code');

export const objectId = (message = 'Invalid id') =>
  z.string({ error: message }).refine((v) => mongoose.isValidObjectId(v), message);

export const optionalObjectId = z.preprocess(
  blankToUndefined,
  z.string().refine((v) => mongoose.isValidObjectId(v), 'Invalid id').optional(),
);

/** 'YYYY-MM-DD' or ISO string -> Date. */
export const dateInput = (message = 'Enter a valid date') =>
  z.coerce.date({ error: message }).refine((d) => !Number.isNaN(d.getTime()), message);

export const optionalDate = z.preprocess(
  blankToUndefined,
  z.coerce.date({ error: 'Enter a valid date' }).optional(),
);

export const optionalNumber = (min = 0, max = Number.MAX_SAFE_INTEGER) =>
  z.preprocess(
    blankToUndefined,
    z.coerce.number({ error: 'Enter a valid number' }).min(min).max(max).optional(),
  );

export const percent = z.coerce
  .number({ error: 'Enter a percentage between 0 and 100' })
  .int('Use a whole number')
  .min(0, 'Enter a percentage between 0 and 100')
  .max(100, 'Enter a percentage between 0 and 100');
