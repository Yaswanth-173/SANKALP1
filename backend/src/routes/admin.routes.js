import { Router } from 'express';
import { z } from 'zod';
import * as a from '../controllers/admin.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate, validObjectId } from '../middleware/validate.js';
import { ROLES } from '../models/User.js';

const usersQuery = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  role: z.preprocess((v) => (v === '' ? undefined : v), z.enum(ROLES).optional()),
  q: z.preprocess((v) => (v === '' ? undefined : v), z.string().trim().max(120).optional()),
});

// Every route below is admin-only: requireAuth (401 without a valid session), then requireRole (403 otherwise).
const router = Router().use(requireAuth, requireRole('admin'));
router.get('/stats', a.stats);
router.get('/overview', a.overview);
router.get('/users', validate({ query: usersQuery }), a.listUsers);
router.patch('/users/:id/active', validObjectId('id'), validate({ body: z.object({ isActive: z.boolean() }) }), a.setUserActive);

export default router;
