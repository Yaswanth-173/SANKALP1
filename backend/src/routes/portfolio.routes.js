import { Router } from 'express';
import { z } from 'zod';
import * as c from '../controllers/portfolio.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { portfolioLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import { PORTFOLIO_CAPTION_MAX, PORTFOLIO_ROLES } from '../models/User.js';
import { imagesUpload, requireStorage } from '../services/storage.service.js';
import { ApiError } from '../utils/ApiError.js';
import { objectId } from '../validators/common.js';

/** Only partners the Sankalp team approved can show work photos to homeowners. */
function requireApproved(req, res, next) {
  if (req.user.approval?.status !== 'approved' || !req.user.partnerId) {
    return next(ApiError.forbidden('Work photos open once your application is approved'));
  }
  next();
}

const photoParams = z.object({ photoId: objectId('That photo was not found') });
const captionBody = z.object({
  caption: z
    .string({ error: 'Enter a caption' })
    .trim()
    .max(PORTFOLIO_CAPTION_MAX, `Keep the caption under ${PORTFOLIO_CAPTION_MAX} characters`),
});

/* /api/portfolio - a contractor's or supervisor's own work photos. */
const router = Router().use(requireAuth, requireRole(...PORTFOLIO_ROLES), requireApproved);
router.get('/', c.listMine);
router.post('/', portfolioLimiter, requireStorage, imagesUpload, c.addPhotos);
router.patch('/:photoId', portfolioLimiter, validate({ params: photoParams, body: captionBody }), c.updateCaption);
router.delete('/:photoId', portfolioLimiter, validate({ params: photoParams }), c.removePhoto);

export default router;
