import { z } from 'zod';
import { CONTACT_ROLES, EVENT_TYPES, NOTE_COLORS } from '../models/personal.js';
import { optionalText, requiredText } from './common.js';

const dateKey = z
  .string({ error: 'Choose a date' })
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a valid date')
  .refine((v) => !Number.isNaN(Date.parse(`${v}T00:00:00Z`)), 'Choose a valid date');

export const noteCreateSchema = z.object({
  title: optionalText(160),
  content: requiredText('Write something first', 5000),
  color: z.enum(NOTE_COLORS).optional().default('gold'),
});
export const noteUpdateSchema = z
  .object({
    title: optionalText(160),
    content: requiredText('Write something first', 5000).optional(),
    color: z.enum(NOTE_COLORS).optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'Nothing to update' });

export const eventCreateSchema = z.object({
  title: requiredText('Enter a title', 160),
  notes: optionalText(1000),
  date: dateKey,
  type: z.enum(EVENT_TYPES, { error: 'Choose an event type' }).optional().default('other'),
});
export const eventUpdateSchema = z
  .object({
    title: requiredText('Enter a title', 160).optional(),
    notes: optionalText(1000),
    date: dateKey.optional(),
    type: z.enum(EVENT_TYPES).optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'Nothing to update' });
export const eventListQuery = z.object({
  month: z.coerce.number().int().min(1).max(12).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
});

export const contactCreateSchema = z.object({
  name: requiredText('Enter a name', 120),
  role: z.enum(CONTACT_ROLES, { error: 'Choose a valid role' }),
  phone: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
    z.string().trim().regex(/^[0-9+\-\s()]{7,15}$/, 'Enter a valid phone number').optional(),
  ),
  dealNote: optionalText(300),
});

export const messageCreateSchema = z.object({
  content: requiredText('Write a message first', 2000),
});
