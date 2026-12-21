import { Router } from 'express';
import { z } from 'zod';
import * as c from '../controllers/notifications.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate, validObjectId } from '../middleware/validate.js';

const listQuery = z.object({ limit: z.coerce.number().int().min(1).max(50).optional() });

// The signed-in person's own notifications (any role).
const router = Router().use(requireAuth);
router.get('/', validate({ query: listQuery }), c.listNotifications);
router.get('/unread-count', c.getUnreadCount);
router.post('/read-all', c.markAllRead);
router.patch('/:id/read', validObjectId('id'), c.markRead);

export default router;
