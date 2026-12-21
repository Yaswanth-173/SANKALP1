import { z } from 'zod';
import { LANGUAGES, THEMES } from '../models/User.js';
import {
  email,
  optionalText,
  otp,
  partnerId,
  password,
  phoneOptional,
  phoneRequired,
  requiredText,
  USERNAME_RE,
} from './common.js';

/** Kinds of work a contractor can apply for (mirrored in the frontend's apply form). */
export const CONTRACTOR_TRADES = Object.freeze([
  'Full house construction',
  'Civil & masonry',
  'Electrical',
  'Plumbing',
  'Carpentry & woodwork',
  'Painting',
  'Tiling & flooring',
  'Interior design',
  'Fabrication & welding',
  'Waterproofing',
  'Other',
]);

/** Which tab of the sign-in page the person used. Partners sign in with their Sankalp ID. */
export const LOGIN_PORTALS = Object.freeze(['homeowner', 'supervisor', 'contractor', 'supplier']);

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
  portal: z.enum(LOGIN_PORTALS).optional().default('homeowner'),
});

// Homeowners reset by email; partners by their Sankalp ID (the code still goes to their email).
const exactlyOneAccountKey = [
  (d) => Boolean(d.email) !== Boolean(d.partnerId),
  { message: 'Enter your email address or your Sankalp ID', path: ['email'] },
];

export const forgotPasswordSchema = z
  .object({ email: email.optional(), partnerId: partnerId.optional() })
  .refine(...exactlyOneAccountKey);

export const resetPasswordSchema = z
  .object({
    email: email.optional(),
    partnerId: partnerId.optional(),
    otp,
    newPassword: password,
    confirmPassword: z.string({ error: 'Passwords do not match' }),
  })
  .refine(...exactlyOneAccountKey)
  .refine(passwordsMatch('newPassword', 'confirmPassword'), {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

/* ---------------- Partner applications (supervisor / contractor / material supplier) ---------------- */

const experienceYears = z.coerce
  .number({ error: 'Enter your years of experience' })
  .int('Use whole years')
  .min(0, 'Experience cannot be negative')
  .max(60, 'Enter your years of experience');

const applicantFields = {
  fullName,
  email,
  phone: phoneRequired,
  password,
  confirmPassword: z.string({ error: 'Passwords do not match' }),
  state: requiredText('Choose your state', 80),
  city: requiredText('Choose your city', 80),
  about: optionalText(1000),
};

export const applySchema = z
  .discriminatedUnion(
    'type',
    [
      z.object({
        type: z.literal('supervisor'),
        ...applicantFields,
        experienceYears,
        qualification: optionalText(160),
      }),
      z.object({
        type: z.literal('contractor'),
        ...applicantFields,
        experienceYears,
        trade: z.enum(CONTRACTOR_TRADES, { error: 'Choose the kind of work you do' }),
        companyName: optionalText(160),
      }),
      z.object({
        type: z.literal('supplier'),
        ...applicantFields,
        businessName: requiredText('Enter your business name', 200),
        gstNumber: z.preprocess(
          (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
          z
            .string()
            .trim()
            .toUpperCase()
            .regex(/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/, 'Enter a valid 15-character GSTIN')
            .optional(),
        ),
        supplierType: optionalText(60),
        address: requiredText('Enter your shop address', 240),
        district: optionalText(80),
        pincode: z.preprocess(
          (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
          z.string().trim().regex(/^\d{6}$/, 'Enter a 6-digit pincode').optional(),
        ),
        latitude: z.coerce.number({ error: 'Set your shop location' }).min(-90).max(90),
        longitude: z.coerce.number({ error: 'Set your shop location' }).min(-180).max(180),
        deliveryAvailable: z.boolean().optional().default(false),
        deliveryRadiusKm: z.preprocess(
          (v) => (v === '' || v === null ? undefined : v),
          z.coerce.number().int().min(0).max(1000).optional(),
        ),
      }),
    ],
    { error: 'Choose supervisor, contractor or material supplier' },
  )
  .refine(passwordsMatch('password', 'confirmPassword'), {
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
