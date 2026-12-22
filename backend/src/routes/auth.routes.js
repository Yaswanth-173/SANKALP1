import { Router } from 'express';
import * as auth from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.js';
import {
  avatarLimiter,
  createLimiter,
  emailDailyCap,
  loginAccountLimiter,
  otpEmailLimiter,
} from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import { imageUpload, requireStorage } from '../services/storage.service.js';
import * as v from '../validators/auth.validators.js';

const router = Router();

// Credential stuffing / OTP guessing protection. /me and /logout are not
// limited: they run on every page load for an existing session.
const authLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  message: 'Too many authentication attempts. Please try again in a few minutes.',
});
// Endpoints that send an email - tighter, to stop OTP spam.
const otpSendLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  message: 'Too many code requests. Please wait a few minutes before trying again.',
});

// Per-address limits on top of the IP limit, for every route that emails a code.
const sendsCode = [otpEmailLimiter, emailDailyCap];

router.post('/register', otpSendLimiter, validate({ body: v.registerSchema }), ...sendsCode, auth.register);
// Supervisors, contractors and material suppliers apply; an admin approves them.
router.post('/apply', otpSendLimiter, validate({ body: v.applySchema }), ...sendsCode, auth.apply);
router.post('/verify-email', authLimiter, validate({ body: v.verifyEmailSchema }), auth.verifyEmail);
router.post('/resend-verification', otpSendLimiter, validate({ body: v.emailOnlySchema }), ...sendsCode, auth.resendVerification);
router.post('/login', authLimiter, validate({ body: v.loginSchema }), loginAccountLimiter, auth.login);
router.post('/logout', auth.logout);
router.get('/me', requireAuth, auth.me);
router.post('/forgot-password', otpSendLimiter, validate({ body: v.forgotPasswordSchema }), ...sendsCode, auth.forgotPassword);
router.post('/reset-password', authLimiter, validate({ body: v.resetPasswordSchema }), auth.resetPassword);
router.patch('/profile', requireAuth, validate({ body: v.profileSchema }), auth.updateProfile);
router.post('/change-password', requireAuth, authLimiter, validate({ body: v.changePasswordSchema }), auth.changePassword);
router.patch('/preferences', requireAuth, validate({ body: v.preferencesSchema }), auth.updatePreferences);
router.post('/avatar', requireAuth, avatarLimiter, requireStorage, imageUpload, auth.uploadAvatar);
router.delete('/avatar', requireAuth, avatarLimiter, auth.removeAvatar);

export default router;
