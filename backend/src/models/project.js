import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;
const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;
const dateKey = { type: String, match: DATE_KEY, default: null };

/* ---------------- Counter (per-scope sequences, e.g. task display ids) ---------------- */
const counterSchema = new mongoose.Schema({ _id: String, seq: { type: Number, default: 0 } }, { versionKey: false });
export const Counter = mongoose.model('Counter', counterSchema);
export async function nextSeq(key, session) {
  const doc = await Counter.findOneAndUpdate(
    { _id: key },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after', session },
  );
  return doc.seq;
}

/* ---------------- Project ---------------- */
export const PROJECT_STATUSES = Object.freeze(['active', 'planning', 'not_started', 'in_progress', 'on_hold', 'completed']);

const projectSchema = new mongoose.Schema(
  {
    customer: { type: ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 160 },
    location: { type: String, trim: true, maxlength: 160 },
    address: { type: String, trim: true, maxlength: 240 },
    description: { type: String, trim: true, maxlength: 3000 },
    projectType: { type: String, trim: true, maxlength: 40 },
    status: { type: String, enum: PROJECT_STATUSES, default: 'active' },
    progressPercent: { type: Number, min: 0, max: 100, default: 0 },
    startDate: dateKey,
    expectedCompletion: dateKey,
    // Estimated budget - a plan, never counted as money spent.
    totalBudget: { type: Number, min: 0, default: null },
    imageUrl: { type: String, trim: true, maxlength: 1000 },
  },
  { timestamps: true },
);
projectSchema.index({ customer: 1, createdAt: -1 });
projectSchema.methods.toPublic = function toPublic(extra = {}) {
  return {
    id: this._id.toString(),
    name: this.name,
    location: this.location ?? null,
    status: this.status,
    customerId: (this.customer?._id ?? this.customer).toString(),
    customerName: this.customer?.fullName ?? undefined,
    progressPercent: this.progressPercent ?? 0,
    startDate: this.startDate ?? null,
    expectedCompletion: this.expectedCompletion ?? null,
    totalBudget: this.totalBudget ?? null,
    projectType: this.projectType ?? null,
    description: this.description ?? null,
    address: this.address ?? null,
    imageUrl: this.imageUrl ?? null,
    createdAt: this.createdAt,
    ...extra,
  };
};
export const Project = mongoose.model('Project', projectSchema);

/* ---------------- Project membership (supervisors / contractors) ---------------- */
const memberSchema = new mongoose.Schema(
  {
    project: { type: ObjectId, ref: 'Project', required: true },
    user: { type: ObjectId, ref: 'User', required: true },
    roleOnProject: { type: String, enum: ['supervisor', 'contractor'], required: true },
    addedBy: { type: ObjectId, ref: 'User' },
  },
  { timestamps: true },
);
memberSchema.index({ project: 1, user: 1 }, { unique: true });
memberSchema.index({ user: 1 });
export const ProjectMember = mongoose.model('ProjectMember', memberSchema);

/* ---------------- Tasks (personal and project-scoped) ---------------- */
export const TASK_TYPES = Object.freeze(['materials', 'work', 'site_visit']);
export const TASK_STATUSES = Object.freeze(['pending', 'in_progress', 'completed']);
export const TASK_PRIORITIES = Object.freeze(['high', 'medium', 'low']);
const ID_PREFIX = { pending: 'PD', in_progress: 'IP', completed: 'CM' };

const taskSchema = new mongoose.Schema(
  {
    user: { type: ObjectId, ref: 'User', required: true },
    seq: { type: Number, required: true },
    type: { type: String, enum: TASK_TYPES, default: 'work' },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, trim: true, maxlength: 500 },
    project: { type: ObjectId, ref: 'Project', default: null },
    projectName: { type: String, trim: true, maxlength: 120 },
    projectLocation: { type: String, trim: true, maxlength: 120 },
    personName: { type: String, trim: true, maxlength: 120 },
    status: { type: String, enum: TASK_STATUSES, default: 'pending' },
    priority: { type: String, enum: TASK_PRIORITIES, default: 'medium' },
    progressPercent: { type: Number, min: 0, max: 100, default: 0 },
    assignedContractor: { type: ObjectId, ref: 'ContractorMember', default: null },
    startDate: dateKey,
    dueDate: dateKey,
    startedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true },
);
taskSchema.index({ user: 1, createdAt: -1 });
taskSchema.index({ project: 1, createdAt: -1 });
taskSchema.index({ assignedContractor: 1 });
taskSchema.methods.toPublic = function toPublic() {
  const c = this.assignedContractor && typeof this.assignedContractor === 'object' && this.assignedContractor.name ? this.assignedContractor : null;
  return {
    id: this._id.toString(),
    displayId: `${ID_PREFIX[this.status]}-${100 + this.seq}`,
    type: this.type,
    title: this.title,
    description: this.description ?? null,
    projectName: this.projectName ?? null,
    projectId: this.project ? (this.project._id ?? this.project).toString() : null,
    projectLocation: this.projectLocation ?? null,
    personName: this.personName ?? null,
    priority: this.priority,
    status: this.status,
    progressPercent: this.progressPercent ?? 0,
    startDate: this.startDate ?? null,
    dueDate: this.dueDate ?? null,
    createdAt: this.createdAt,
    startedAt: this.startedAt,
    completedAt: this.completedAt,
    assignedContractorId: this.assignedContractor ? (this.assignedContractor._id ?? this.assignedContractor).toString() : null,
    assignedContractorName: c?.name ?? null,
    assignedContractorRole: c?.role ?? null,
    assignedContractorCompany: c?.company?.name ?? null,
  };
};
export const Task = mongoose.model('Task', taskSchema);

/* ---------------- Daily progress updates ---------------- */
const progressSchema = new mongoose.Schema(
  {
    project: { type: ObjectId, ref: 'Project', required: true },
    author: { type: ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, minlength: 2, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 3000 },
    progressPercent: { type: Number, min: 0, max: 100, default: null },
    photoUrls: { type: [String], default: [], validate: (v) => v.length <= 6 },
    location: { type: String, trim: true, maxlength: 160 },
    task: { type: ObjectId, ref: 'Task', default: null },
    contractor: { type: ObjectId, ref: 'ContractorMember', default: null },
  },
  { timestamps: true },
);
progressSchema.index({ project: 1, createdAt: -1 });
progressSchema.methods.toPublic = function toPublic() {
  return {
    id: this._id.toString(),
    title: this.title,
    description: this.description ?? null,
    progressPercent: this.progressPercent ?? null,
    photoUrls: this.photoUrls ?? [],
    location: this.location ?? null,
    authorName: this.author?.fullName ?? null,
    authorRole: this.author?.role ?? null,
    authorId: (this.author?._id ?? this.author)?.toString() ?? null,
    taskId: this.task ? (this.task._id ?? this.task).toString() : null,
    taskTitle: this.task?.title ?? null,
    contractorId: this.contractor ? (this.contractor._id ?? this.contractor).toString() : null,
    contractorName: this.contractor?.name ?? null,
    createdAt: this.createdAt,
  };
};
export const ProgressUpdate = mongoose.model('ProgressUpdate', progressSchema);

/* ---------------- Budget ---------------- */
// Admin-managed master list of budget/expense categories.
const budgetCategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    description: { type: String, trim: true, maxlength: 240 },
    parentCategory: { type: ObjectId, ref: 'BudgetCategory', default: null },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
);
budgetCategorySchema.index({ name: 1 }, { unique: true });
budgetCategorySchema.methods.toPublic = function toPublic() {
  return {
    id: this._id.toString(),
    name: this.name,
    description: this.description ?? null,
    parentCategoryId: this.parentCategory?.toString() ?? null,
    isActive: this.isActive,
    sortOrder: this.sortOrder,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};
export const BudgetCategory = mongoose.model('BudgetCategory', budgetCategorySchema);

// Per-project planned allocation for one category (an estimate, not spend).
const projectBudgetSchema = new mongoose.Schema(
  {
    project: { type: ObjectId, ref: 'Project', required: true },
    category: { type: String, required: true, trim: true, maxlength: 60 },
    budgetedAmount: { type: Number, min: 0, default: 0 },
  },
  { timestamps: true },
);
projectBudgetSchema.index({ project: 1, category: 1 }, { unique: true });
export const ProjectBudget = mongoose.model('ProjectBudget', projectBudgetSchema);

export const PAYMENT_MODES = Object.freeze(['cash', 'upi', 'card', 'bank_transfer', 'cheque']);

// Actual money paid (or committed, status 'pending') - recorded by people.
const expenseSchema = new mongoose.Schema(
  {
    project: { type: ObjectId, ref: 'Project', required: true },
    createdBy: { type: ObjectId, ref: 'User', required: true },
    category: { type: String, required: true, trim: true, maxlength: 60 },
    subcategory: { type: String, trim: true, maxlength: 80 },
    material: { type: String, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 200 },
    amount: { type: Number, required: true, min: 0 },
    paymentMode: { type: String, enum: PAYMENT_MODES, default: 'cash' },
    status: { type: String, enum: ['paid', 'pending'], default: 'paid' },
    expenseDate: { type: String, required: true, match: DATE_KEY },
    vendor: { type: String, trim: true, maxlength: 120 },
    invoiceNumber: { type: String, trim: true, maxlength: 60 },
    notes: { type: String, trim: true, maxlength: 500 },
    receiptUrl: { type: String, trim: true, maxlength: 1000 },
  },
  { timestamps: true },
);
expenseSchema.index({ project: 1, expenseDate: -1, createdAt: -1 });
expenseSchema.methods.toPublic = function toPublic() {
  return {
    id: this._id.toString(),
    category: this.category,
    description: this.description,
    amount: this.amount,
    paymentMode: this.paymentMode,
    status: this.status,
    expenseDate: this.expenseDate,
    subcategory: this.subcategory ?? null,
    material: this.material ?? null,
    vendor: this.vendor ?? null,
    invoiceNumber: this.invoiceNumber ?? null,
    notes: this.notes ?? null,
    receiptUrl: this.receiptUrl ?? null,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};
export const Expense = mongoose.model('Expense', expenseSchema);

/* ---------------- Uploaded files (metadata; bytes live on Cloudinary) ---------------- */
const fileSchema = new mongoose.Schema(
  {
    project: { type: ObjectId, ref: 'Project', required: true },
    uploadedBy: { type: ObjectId, ref: 'User', required: true },
    kind: { type: String, enum: ['photo', 'document'], required: true },
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    resourceType: { type: String, required: true },
    originalName: { type: String, maxlength: 255 },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    // Set once nothing uses the file any more. The record is removed after
    // Cloudinary confirms the delete, so a failed delete is retried later.
    releasedAt: { type: Date },
  },
  { timestamps: true },
);
fileSchema.index({ project: 1, createdAt: -1 });
export const ProjectFile = mongoose.model('ProjectFile', fileSchema);
