import { Router } from 'express';
import { z } from 'zod';
import * as c from '../controllers/partners.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { PARTNER_ROLES } from '../models/User.js';
import { partnerId } from '../validators/common.js';

const blank = (v) => (v === '' ? undefined : v);
const listQuery = z.object({
  type: z.enum(PARTNER_ROLES, { error: 'Choose supervisor, contractor or supplier' }),
  q: z.preprocess(blank, z.string().trim().max(120).optional()),
  city: z.preprocess(blank, z.string().trim().max(80).optional()),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(60).optional(),
});

/* /api/partners - the directory of approved partners, for homeowners (and admins). */
const router = Router().use(requireAuth, requireRole('customer', 'admin'));
router.get('/', validate({ query: listQuery }), c.listPartners);
router.get('/by-id/:partnerId', validate({ params: z.object({ partnerId }) }), c.getPartnerById);

export default router;
