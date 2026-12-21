import { Router } from 'express';
import * as p from '../controllers/projects.controller.js';
import * as t from '../controllers/tasks.controller.js';
import * as d from '../controllers/directory.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { createLimiter } from '../middleware/rateLimiter.js';
import { validate, validObjectId } from '../middleware/validate.js';
import { documentUpload, imagesUpload, requireStorage } from '../services/storage.service.js';
import * as v from '../validators/project.validators.js';

const ALL_PROJECT_ROLES = ['customer', 'supervisor', 'contractor'];
const OWNER = requireRole('customer');
const OWNER_OR_SUPERVISOR = requireRole('customer', 'supervisor');
const ANY_MEMBER = requireRole(...ALL_PROJECT_ROLES);
const uploadLimiter = createLimiter({ windowMs: 15 * 60 * 1000, limit: 40, message: 'Too many uploads. Please wait a few minutes.' });

/* ---------------- /api/projects ---------------- */
// Role checks here; per-project ownership/membership is checked in every
// controller via getAccessibleProject().
export const projectsRouter = Router().use(requireAuth);
projectsRouter.param('id', validObjectId('id'));

projectsRouter.post('/', OWNER, validate({ body: v.projectCreateSchema }), p.createProject);
projectsRouter.get('/', ANY_MEMBER, p.listMyProjects);
projectsRouter.get('/:id', ANY_MEMBER, p.getProject);
projectsRouter.put('/:id', OWNER, validate({ body: v.projectUpdateSchema }), p.updateProject);
projectsRouter.delete('/:id', OWNER, p.deleteProject);

// Owners add admin-approved supervisors/contractors by Sankalp ID (see /api/partners).
projectsRouter.post('/:id/members', OWNER, validate({ body: v.addMemberSchema }), p.addMember);
projectsRouter.delete('/:id/members/:userId', OWNER, validObjectId('userId'), p.removeMember);
projectsRouter.get('/:id/contractors', ANY_MEMBER, p.listProjectContractors);
projectsRouter.post('/:id/contractors', OWNER, validate({ body: v.assignContractorSchema }), p.assignContractorToProject);

projectsRouter.get('/:id/progress', ANY_MEMBER, p.getProjectProgress);
projectsRouter.post('/:id/progress-updates', ANY_MEMBER, validate({ body: v.progressCreateSchema }), p.addProgressUpdate);
projectsRouter.put('/:id/progress-updates/:updateId', OWNER_OR_SUPERVISOR, validObjectId('updateId'), validate({ body: v.progressUpdateSchema }), p.editProgressUpdate);
projectsRouter.delete('/:id/progress-updates/:updateId', OWNER_OR_SUPERVISOR, validObjectId('updateId'), p.deleteProgressUpdate);

projectsRouter.get('/:id/tasks', ANY_MEMBER, p.listProjectTasks);
projectsRouter.put('/:id/tasks/:taskId/assign', OWNER_OR_SUPERVISOR, validObjectId('taskId'), validate({ body: v.taskAssignSchema }), p.assignTask);
projectsRouter.patch('/:id/tasks/:taskId/progress', ANY_MEMBER, validObjectId('taskId'), validate({ body: v.taskProgressSchema }), p.updateProjectTaskProgress);
projectsRouter.delete('/:id/tasks/:taskId', OWNER_OR_SUPERVISOR, validObjectId('taskId'), p.deleteProjectTask);

// Contractors never see project finances.
projectsRouter.get('/:id/budget', OWNER_OR_SUPERVISOR, p.getBudgetOverview);
projectsRouter.put('/:id/budget', OWNER, validate({ body: v.budgetSetSchema }), p.setBudgetCategories);
projectsRouter.get('/:id/expenses', OWNER_OR_SUPERVISOR, p.listExpenses);
projectsRouter.post('/:id/expenses', OWNER_OR_SUPERVISOR, validate({ body: v.expenseSchema }), p.createExpense);
projectsRouter.put('/:id/expenses/:expenseId', OWNER_OR_SUPERVISOR, validObjectId('expenseId'), validate({ body: v.expenseSchema }), p.updateExpense);
projectsRouter.delete('/:id/expenses/:expenseId', OWNER, validObjectId('expenseId'), p.deleteExpense);

projectsRouter.post('/:id/files/images', ANY_MEMBER, uploadLimiter, requireStorage, imagesUpload, p.uploadProjectImages);
projectsRouter.post('/:id/files/document', ANY_MEMBER, uploadLimiter, requireStorage, documentUpload, p.uploadProjectDocument);

/* ---------------- /api/tasks (personal task tracker) ---------------- */
export const tasksRouter = Router().use(requireAuth);
tasksRouter.get('/', t.listTasks);
tasksRouter.post('/', validate({ body: v.taskCreateSchema }), t.createTask);
tasksRouter.patch('/:id/status', validObjectId('id'), validate({ body: v.taskStatusSchema }), t.updateTaskStatus);
tasksRouter.delete('/:id', validObjectId('id'), t.deleteTask);

/* ---------------- /api/contractors (directory) ---------------- */
export const contractorsRouter = Router().use(requireAuth);
contractorsRouter.get('/', d.listContractors);

/* ---------------- /api/budget-categories ---------------- */
export const budgetCategoriesRouter = Router().use(requireAuth);
budgetCategoriesRouter.get('/', d.listBudgetCategories);
budgetCategoriesRouter.post('/', requireRole('admin'), validate({ body: v.budgetCategorySchema }), d.createBudgetCategory);
budgetCategoriesRouter.patch('/reorder', requireRole('admin'), validate({ body: v.budgetCategoryReorderSchema }), d.reorderBudgetCategories);
budgetCategoriesRouter.put('/:id', requireRole('admin'), validObjectId('id'), validate({ body: v.budgetCategorySchema }), d.updateBudgetCategory);
budgetCategoriesRouter.patch('/:id/active', requireRole('admin'), validObjectId('id'), validate({ body: v.budgetCategoryToggleSchema }), d.toggleBudgetCategory);
