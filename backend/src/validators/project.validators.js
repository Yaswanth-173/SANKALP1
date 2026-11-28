import { z } from 'zod';
import { PAYMENT_MODES, PROJECT_STATUSES, TASK_PRIORITIES, TASK_STATUSES, TASK_TYPES } from '../models/project.js';
import { email, objectId, optionalObjectId, optionalText, percent, phoneRequired, phoneOptional, requiredText } from './common.js';

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;
const isBlank = (v) => v === '' || v === null || v === undefined;

/** 'YYYY-MM-DD'; '' on create = not set. */
const dateKey = (message = 'Choose a valid date') =>
  z.string({ error: message }).regex(DATE_KEY, message).refine((v) => !Number.isNaN(Date.parse(`${v}T00:00:00Z`)), message);
const optionalDateKey = z.preprocess((v) => (isBlank(v) ? undefined : v), dateKey().optional());
/** On update: '' or null clears the field. */
const nullableDateKey = z.preprocess((v) => (v === '' ? null : v), dateKey().nullable().optional());

const money = z.coerce.number({ error: 'Enter a valid amount' }).min(0, 'Amount cannot be negative').max(1e12, 'Amount is too large');
const optionalMoney = z.preprocess((v) => (isBlank(v) ? undefined : v), money.optional());
const nullableMoney = z.preprocess((v) => (v === '' ? null : v), money.nullable().optional());

const httpUrl = z
  .string()
  .trim()
  .max(1000)
  .refine((v) => {
    try {
      const u = new URL(v);
      return u.protocol === 'https:' || u.protocol === 'http:';
    } catch {
      return false;
    }
  }, 'Enter a valid link');

const datesInOrder = (d) => !d.startDate || !d.expectedCompletion || d.expectedCompletion >= d.startDate;
const dateOrderIssue = { message: 'Expected completion must be on or after the start date', path: ['expectedCompletion'] };

/* ---------------- Projects ---------------- */
export const projectCreateSchema = z
  .object({
    name: z.string({ error: 'Give the project a name' }).trim().min(2, 'Give the project a name').max(160),
    location: optionalText(160),
    address: optionalText(240),
    description: optionalText(3000),
    projectType: optionalText(40),
    status: z.enum(PROJECT_STATUSES).optional(),
    startDate: optionalDateKey,
    expectedCompletion: optionalDateKey,
    totalBudget: optionalMoney,
  })
  .refine(datesInOrder, dateOrderIssue);

export const projectUpdateSchema = z
  .object({
    name: z.string().trim().min(2, 'Give the project a name').max(160).optional(),
    location: optionalText(160),
    address: optionalText(240),
    description: optionalText(3000),
    projectType: optionalText(40),
    status: z.enum(PROJECT_STATUSES).optional(),
    startDate: nullableDateKey,
    expectedCompletion: nullableDateKey,
    totalBudget: nullableMoney,
    imageUrl: z.preprocess((v) => (v === '' ? null : v), httpUrl.nullable().optional()),
  })
  .refine(datesInOrder, dateOrderIssue)
  .refine((d) => Object.keys(d).length > 0, { message: 'Nothing to update' });

export const inviteSupervisorSchema = z.object({
  fullName: z.string({ error: 'Enter the supervisor’s full name' }).trim().min(2, 'Enter the supervisor’s full name').max(120),
  email,
  phone: phoneRequired,
});

export const assignContractorSchema = z.object({
  teamMemberId: objectId('Choose a contractor to assign'),
  email: z.preprocess((v) => (isBlank(v) ? undefined : v), email.optional()),
  phone: phoneOptional,
});

/* ---------------- Progress updates ---------------- */
const progressFields = {
  title: z.string({ error: 'Give the update a title' }).trim().min(2, 'Give the update a title').max(200),
  description: optionalText(3000),
  progressPercent: z.preprocess((v) => (isBlank(v) ? undefined : v), percent.optional()),
  photoUrls: z.array(httpUrl).max(6, 'Attach up to 6 photos').optional().default([]),
  location: optionalText(160),
};
export const progressCreateSchema = z.object({ ...progressFields, taskId: optionalObjectId });
export const progressUpdateSchema = z.object(progressFields);

/* ---------------- Tasks ---------------- */
export const taskCreateSchema = z.object({
  type: z.enum(TASK_TYPES, { error: 'Choose a valid type' }),
  title: requiredText('Enter a title', 160),
  description: optionalText(500),
  projectName: optionalText(120),
  projectLocation: optionalText(120),
  personName: optionalText(120),
  priority: z.enum(TASK_PRIORITIES, { error: 'Choose a valid priority' }).optional().default('medium'),
  projectId: optionalObjectId,
});
export const taskStatusSchema = z.object({ status: z.enum(TASK_STATUSES, { error: 'Choose a valid status' }) });
export const taskProgressSchema = z
  .object({
    status: z.enum(TASK_STATUSES, { error: 'Choose a valid status' }).optional(),
    progressPercent: z.preprocess((v) => (isBlank(v) ? undefined : v), percent.optional()),
  })
  .refine((d) => d.status || d.progressPercent != null, { message: 'Nothing to update' });
export const taskAssignSchema = z
  .object({
    contractorMemberId: z.preprocess((v) => (isBlank(v) ? null : v), objectId('Invalid contractor').nullable()),
    startDate: nullableDateKey,
    dueDate: nullableDateKey,
  })
  .refine((d) => !d.startDate || !d.dueDate || d.dueDate >= d.startDate, {
    message: 'Due date must be on or after the start date',
    path: ['dueDate'],
  });

/* ---------------- Budget & expenses ---------------- */
export const budgetSetSchema = z.object({
  categories: z
    .array(z.object({ category: requiredText('Choose a category', 60), budgetedAmount: money }))
    .max(100),
  totalBudget: optionalMoney,
});

export const expenseSchema = z.object({
  category: requiredText('Choose a valid category', 60),
  description: z.string({ error: 'Enter a description' }).trim().min(2, 'Enter a description').max(200),
  amount: money.refine((v) => v > 0, 'Enter an amount greater than zero'),
  paymentMode: z.enum(PAYMENT_MODES, { error: 'Invalid payment mode' }).optional().default('cash'),
  status: z.enum(['paid', 'pending']).optional().default('paid'),
  // Defaults to today in India when not given.
  expenseDate: z.preprocess(
    (v) => (isBlank(v) ? new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date()) : v),
    dateKey(),
  ),
  vendor: optionalText(120),
  invoiceNumber: optionalText(60),
  notes: optionalText(500),
  receiptUrl: z.preprocess((v) => (isBlank(v) ? undefined : v), httpUrl.optional()),
  subcategory: optionalText(80),
  material: optionalText(120),
});

/* ---------------- Budget categories (admin) ---------------- */
export const budgetCategorySchema = z.object({
  name: requiredText('Enter a category name', 60),
  description: optionalText(240),
  parentCategoryId: optionalObjectId,
});
export const budgetCategoryToggleSchema = z.object({ isActive: z.boolean({ error: 'isActive must be true or false' }) });
export const budgetCategoryReorderSchema = z.object({
  orderedIds: z.array(objectId()).min(1, 'orderedIds must be a non-empty array').max(200),
});
