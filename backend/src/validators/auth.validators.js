import { z } from 'zod';
import { LANGUAGES, THEMES } from '../models/User.js';
import {
  email,
  optionalText,
  otp,
  password,
  phoneOptional,
  USERNAME_RE,
} from './common.js';

const fullName = z
  .string({ error: 'Enter your full name' })
  .trim()
  .min(2, 'Enter your full name')
  .max(120, 'Keep your name under 120 characters');

const passwordsMatch = (pw, confirm) => (d) => d[pw] === d[confirm];

export const registerSchema = z
  .object({
    fullName,
    username: z
      .string({ error: 'Use 3-30 letters, numbers or underscores' })
      .trim()
      .regex(USERNAME_RE, 'Use 3-30 letters, numbers or underscores')
      .transform((v) => v.toLowerCase()),
    email,
    phone: phoneOptional,
    password,
    confirmPassword: z.string({ error: 'Passwords do not match' }),
  })
  .refine(passwordsMatch('password', 'confirmPassword'), {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const verifyEmailSchema = z.object({ email, otp });
export const emailOnlySchema = z.object({ email });

export const loginSchema = z.object({
  // Accepts an email address or a username, as the old UI did.
  email: z
    .string({ error: 'Enter your email address or username' })
    .trim()
    .toLowerCase()
    .min(1, 'Enter your email address or username')
    .max(255),
  password: z.string({ error: 'Enter your password' }).min(1, 'Enter your password').max(128),
  remember: z.boolean().optional().default(false),
});

export const resetPasswordSchema = z
  .object({
    email,
    otp,
    newPassword: password,
    confirmPassword: z.string({ error: 'Passwords do not match' }),
  })
  .refine(passwordsMatch('newPassword', 'confirmPassword'), {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const profileSchema = z.object({
  fullName,
  phone: phoneOptional,
  location: optionalText(80),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string({ error: 'Enter your current password' }).min(1, 'Enter your current password'),
    newPassword: password,
    confirmPassword: z.string({ error: 'Passwords do not match' }),
  })
  .refine(passwordsMatch('newPassword', 'confirmPassword'), {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })
  .refine((d) => d.currentPassword !== d.newPassword, {
    message: 'Choose a password different from your current one',
    path: ['newPassword'],
  });

export const preferencesSchema = z
  .object({
    theme: z.enum(THEMES, { error: 'Invalid theme' }).optional(),
    language: z.enum(LANGUAGES, { error: 'Invalid language' }).optional(),
    emailNotifications: z.boolean({ error: 'Invalid value' }).optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'Nothing to update' });
