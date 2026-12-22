import { Router } from 'express';
import healthRoutes from './health.routes.js';
import authRoutes from './auth.routes.js';
import { calendarRouter, messagesRouter, notesRouter } from './personal.routes.js';
import { budgetCategoriesRouter, contractorsRouter, projectsRouter, tasksRouter } from './projects.routes.js';
import { materialsRouter, supplierMaterialsRouter, suppliersRouter } from './marketplace.routes.js';
import adminRoutes from './admin.routes.js';
import partnersRoutes from './partners.routes.js';
import portfolioRoutes from './portfolio.routes.js';
import notificationsRoutes from './notifications.routes.js';
import { apiLimiter } from '../middleware/rateLimiter.js';

const router = Router();

// Health is mounted before the rate limiter so uptime probes never get throttled.
router.use('/health', healthRoutes);

router.use(apiLimiter);

router.use('/auth', authRoutes);
router.use('/notes', notesRouter);
router.use('/calendar', calendarRouter);
router.use('/messages', messagesRouter);
router.use('/tasks', tasksRouter);
router.use('/contractors', contractorsRouter);
router.use('/budget-categories', budgetCategoriesRouter);
router.use('/projects', projectsRouter);
router.use('/materials', materialsRouter);
router.use('/suppliers', suppliersRouter);
router.use('/supplier-materials', supplierMaterialsRouter);
router.use('/partners', partnersRoutes);
router.use('/portfolio', portfolioRoutes);
router.use('/notifications', notificationsRoutes);
router.use('/admin', adminRoutes);

export default router;
