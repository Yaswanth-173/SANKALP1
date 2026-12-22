import { Router } from 'express';
import { z } from 'zod';
import * as a from '../controllers/admin.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate, validObjectId } from '../middleware/validate.js';
import { APPROVAL_STATUSES, PARTNER_ROLES, ROLES } from '../models/User.js';

const usersQuery = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  role: z.preprocess((v) => (v === '' ? undefined : v), z.enum(ROLES).optional()),
  q: z.preprocess((v) => (v === '' ? undefined : v), z.string().trim().max(120).optional()),
});

const blank = (v) => (v === '' ? undefined : v);
const applicationsQuery = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  status: z.preprocess(blank, z.enum(APPROVAL_STATUSES).optional()),
  type: z.preprocess(blank, z.enum(PARTNER_ROLES).optional()),
  q: z.preprocess(blank, z.string().trim().max(120).optional()),
});
const rejectBody = z.object({
  reason: z.string({ error: 'Tell the applicant why' }).trim().min(5, 'Tell the applicant why (at least 5 characters)').max(500),
});

// Every route below is admin-only: requireAuth (401 without a valid session), then requireRole (403 otherwise).
const router = Router().use(requireAuth, requireRole('admin'));
router.get('/stats', a.stats);
router.get('/overview', a.overview);
router.get('/users', validate({ query: usersQuery }), a.listUsers);
router.get('/applications', validate({ query: applicationsQuery }), a.listApplications);
router.post('/applications/:id/approve', validObjectId('id'), a.approve);
router.post('/applications/:id/reject', validObjectId('id'), validate({ body: rejectBody }), a.reject);
router.patch('/users/:id/active', validObjectId('id'), validate({ body: z.object({ isActive: z.boolean() }) }), a.setUserActive);
router.delete('/users/:id/avatar', validObjectId('id'), a.removeUserAvatar);
router.delete('/users/:id/photos/:photoId', validObjectId('id'), validObjectId('photoId'), a.removeUserPhoto);

export default router;
