import 'dotenv/config';
import { createRequire } from 'node:module';
import { z } from 'zod';

const require = createRequire(import.meta.url);
const pkg = require('../../package.json');

// Treat empty strings (e.g. `RESEND_API_KEY=`) as "not set".
const optionalString = z.preprocess(
  (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
  z.string().trim().optional(),
);

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),

  MONGODB_URI: z
    .string({ error: 'MONGODB_URI is required' })
    .trim()
    .min(1, 'MONGODB_URI is required')
    .refine((v) => /^mongodb(\+srv)?:\/\//.test(v), {
      message: 'MONGODB_URI must start with mongodb:// or mongodb+srv://',
    })
    .refine((v) => !/<[^>]+>/.test(v), {
      message: 'MONGODB_URI still contains <placeholder> values',
    }),

  JWT_SECRET: z
    .string({ error: 'JWT_SECRET is required' })
    .min(32, 'JWT_SECRET must be at least 32 characters long'),

  CLIENT_URL: z.string().trim().default('http://localhost:5173'),
  // `lax` for same-site setups (Vite proxy / Vercel rewrite). `none` only if
  // the browser calls the API on a different site (requires HTTPS).
  COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  // Reverse-proxy hops in front of the API in production (Render = 1). Used for
  // client IPs in rate limiting and for Secure cookies behind TLS termination.
  TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(1),

  RESEND_API_KEY: optionalString,
  EMAIL_FROM: optionalString,

  // Gmail SMTP (alternative to Resend): the Gmail address + a 16-character App Password.
  GMAIL_USER: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
    z.string().trim().toLowerCase().regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'GMAIL_USER must be an email address').optional(),
  ),
  GMAIL_APP_PASSWORD: z.preprocess(
    // Google displays App Passwords in groups of 4 ("abcd efgh ijkl mnop"); spaces are not part of it.
    (v) => (typeof v === 'string' ? v.replace(/\s+/g, '') || undefined : v),
    z.string().length(16, 'GMAIL_APP_PASSWORD must be the 16-character App Password from Google').optional(),
  ),

  // Gmail API over HTTPS (works on hosts that block SMTP, e.g. Render free):
  // an OAuth "Desktop app" client + a refresh token from `npm run gmail:token`.
  GMAIL_CLIENT_ID: optionalString,
  GMAIL_CLIENT_SECRET: optionalString,
  GMAIL_REFRESH_TOKEN: optionalString,

  CLOUDINARY_CLOUD_NAME: optionalString,
  CLOUDINARY_API_KEY: optionalString,
  CLOUDINARY_API_SECRET: optionalString,
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error('\n[config] Invalid environment configuration:');
  for (const issue of parsed.error.issues) {
    console.error(`  - ${issue.path.join('.') || '(root)'}: ${issue.message}`);
  }
  console.error('\nCheck backend/.env against backend/.env.example.\n');
  process.exit(1);
}

const raw = parsed.data;

// Priority: Resend, then Gmail API (HTTPS), then Gmail SMTP; otherwise none (dev console fallback).
const emailProvider =
  raw.RESEND_API_KEY && raw.EMAIL_FROM
    ? 'resend'
    : raw.GMAIL_USER && raw.GMAIL_CLIENT_ID && raw.GMAIL_CLIENT_SECRET && raw.GMAIL_REFRESH_TOKEN
      ? 'gmail-api'
      : raw.GMAIL_USER && raw.GMAIL_APP_PASSWORD
        ? 'gmail'
        : null;

export const env = Object.freeze({
  ...raw,
  APP_NAME: 'Sankalp API',
  APP_VERSION: pkg.version,
  isProd: raw.NODE_ENV === 'production',
  isDev: raw.NODE_ENV === 'development',
  clientOrigins: raw.CLIENT_URL.split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean),
  emailProvider,
  features: Object.freeze({
    email: Boolean(emailProvider),
    uploads: Boolean(
      raw.CLOUDINARY_CLOUD_NAME && raw.CLOUDINARY_API_KEY && raw.CLOUDINARY_API_SECRET,
    ),
  }),
});

if (env.isProd && env.clientOrigins.some((o) => /localhost|127\.0\.0\.1/.test(o))) {
  console.warn(
    `[config] CLIENT_URL is "${raw.CLIENT_URL}" in production. Set it to the public frontend URL ` +
      '(e.g. https://your-app.vercel.app), otherwise browsers get "origin is not allowed".',
  );
}
