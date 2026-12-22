import mongoose from 'mongoose';
import { ContractorMember } from '../models/contractor.js';
import {
  BudgetCategory,
  Expense,
  ProgressUpdate,
  Project,
  ProjectBudget,
  ProjectFile,
  ProjectMember,
  Task,
} from '../models/project.js';
import { User } from '../models/User.js';
import { sendAddedToProject } from '../services/email.service.js';
import { loginUrlFor } from '../services/partner.service.js';
import { homeLink, notify, projectAudience, projectLink, wantsEmail } from '../services/notify.js';
import { getAccessibleProject } from '../services/projectAccess.js';
import { purgeProjectLater, releaseLater } from '../services/projectFiles.js';
import { storeFile } from '../services/storage.service.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/apiResponse.js';

const TASK_POPULATE = { path: 'assignedContractor', select: 'name role company', populate: { path: 'company', select: 'name' } };
const UPDATE_POPULATE = [
  { path: 'author', select: 'fullName role' },
  { path: 'contractor', select: 'name' },
  { path: 'task', select: 'title' },
];

async function withTransaction(fn) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

/* ================= Projects ================= */

export async function createProject(req, res) {
  const project = await Project.create({ ...req.body, customer: req.user._id });
  await project.populate('customer', 'fullName');
  sendSuccess(res, { status: 201, message: 'Project created', data: { project: project.toPublic() } });
}

export async function updateProject(req, res) {
  const project = await getAccessibleProject(req.user, req.params.id, { ownerOnly: true });
  const oldPicture = project.imageUrl;
  project.set(req.body);
  await project.save();
  if (oldPicture && oldPicture !== project.imageUrl) releaseLater(project._id, [oldPicture]);
  sendSuccess(res, { message: 'Project updated', data: { project: project.toPublic() } });
}

export async function deleteProject(req, res) {
  const project = await getAccessibleProject(req.user, req.params.id, { ownerOnly: true });
  // Remove everything that belongs to the project in one transaction so nothing is orphaned.
  await withTransaction(async (session) => {
    const pid = project._id;
    // One after another: MongoDB refuses operations sent in parallel inside one
    // transaction ("can start a new transaction at the active transaction number").
    for (const Model of [ProjectMember, ProgressUpdate, Task, ProjectBudget, Expense]) {
      await Model.deleteMany({ project: pid }, { session });
    }
    // Marked, not deleted: each record goes once its file is gone from Cloudinary.
    await ProjectFile.updateMany({ project: pid }, { $set: { releasedAt: new Date() } }, { session });
    await Project.deleteOne({ _id: pid }, { session });
  });
  purgeProjectLater(project._id);
  sendSuccess(res, { message: 'Project deleted' });
}

export async function listMyProjects(req, res) {
  let projects;
  if (req.user.role === 'customer') {
    projects = await Project.find({ customer: req.user._id }).sort({ createdAt: -1 }).populate('customer', 'fullName');
  } else {
    const ids = (await ProjectMember.find({ user: req.user._id }, { project: 1 })).map((m) => m.project);
    projects = await Project.find({ _id: { $in: ids } }).sort({ createdAt: -1 }).populate('customer', 'fullName');
  }
  sendSuccess(res, { data: { projects: projects.map((p) => p.toPublic()) } });
}

export async function getProject(req, res) {
  const project = await getAccessibleProject(req.user, req.params.id);
  const memberships = await ProjectMember.find({ project: project._id }).populate('user', 'fullName email partnerId');
  const members = memberships
    .filter((m) => m.user)
    .map((m) => ({
      id: m.user._id.toString(),
      fullName: m.user.fullName,
      email: m.user.email,
      partnerId: m.user.partnerId ?? null,
      roleOnProject: m.roleOnProject,
    }));
  sendSuccess(res, { data: { project: project.toPublic({ members }) } });
}

/** Approved, active partner of a role that can join projects, or 404. */
async function findApprovedPartner(partnerId) {
  const user = await User.findOne({ partnerId, 'approval.status': 'approved', isActive: true });
  if (!user) throw ApiError.notFound(`No approved supervisor or contractor has the Sankalp ID ${partnerId}`);
  if (user.role !== 'supervisor' && user.role !== 'contractor') {
    throw ApiError.badRequest(`${partnerId} is a material supplier. Order from them in Materials instead.`);
  }
  return user;
}

/**
 * Add, then tell the partner in the app and by email (unless they turned
 * email updates off). Best effort: the add stands even if telling them fails.
 * Returns { added, emailed }.
 */
async function addPartnerToProject(project, owner, partner) {
  const { upsertedCount } = await ProjectMember.updateOne(
    { project: project._id, user: partner._id },
    { $setOnInsert: { roleOnProject: partner.role, addedBy: owner._id } },
    { upsert: true },
  );
  if (!upsertedCount) return { added: false, emailed: false };
  await notify([partner], {
    type: 'project_added',
    data: { actorName: owner.fullName, projectName: project.name, role: partner.role },
    link: projectLink(partner.role, project._id),
  });
  if (!wantsEmail(partner)) return { added: true, emailed: false };
  try {
    await sendAddedToProject(partner.email, {
      fullName: partner.fullName,
      role: partner.role,
      partnerId: partner.partnerId,
      ownerName: owner.fullName,
      projectName: project.name,
      loginUrl: loginUrlFor(partner.role),
    });
    return { added: true, emailed: true };
  } catch (err) {
    console.error(`[projects] could not email ${partner.partnerId} about "${project.name}": ${err.message}`);
    return { added: true, emailed: false };
  }
}

/**
 * POST /api/projects/:id/members { partnerId } - the owner adds an
 * admin-approved supervisor or contractor (found in /api/partners).
 */
export async function addMember(req, res) {
  const project = await getAccessibleProject(req.user, req.params.id, { ownerOnly: true });
  const partner = await findApprovedPartner(req.body.partnerId);
  const { added, emailed } = await addPartnerToProject(project, req.user, partner);
  const who = `${partner.fullName} (${partner.partnerId}) was added as the ${partner.role}`;
  sendSuccess(res, {
    status: added ? 201 : 200,
    message: !added
      ? `${partner.fullName} is already on this project.`
      : emailed
        ? `${who} and has been emailed.`
        : `${who}. They'll see it in Sankalp.`,
    data: { member: { id: partner._id.toString(), fullName: partner.fullName, partnerId: partner.partnerId, roleOnProject: partner.role } },
  });
}

export async function removeMember(req, res) {
  const project = await getAccessibleProject(req.user, req.params.id, { ownerOnly: true });
  const membership = await ProjectMember.findOneAndDelete({ project: project._id, user: req.params.userId });
  if (!membership) throw ApiError.notFound('Member not found');
  await notify([{ _id: membership.user, role: membership.roleOnProject }], {
    type: 'project_removed',
    data: { actorName: req.user.fullName, projectName: project.name },
    link: homeLink(membership.roleOnProject),
  });
  sendSuccess(res, { message: 'Removed from the project' });
}

/* ================= Project contractors ================= */

export async function listProjectContractors(req, res) {
  const project = await getAccessibleProject(req.user, req.params.id);
  const memberships = await ProjectMember.find({ project: project._id, roleOnProject: 'contractor' }).populate('user', 'email');
  const userIds = memberships.filter((m) => m.user).map((m) => m.user._id);
  const emailByUser = new Map(memberships.filter((m) => m.user).map((m) => [m.user._id.toString(), m.user.email]));

  const people = await ContractorMember.find({ user: { $in: userIds } }).populate('company', 'name category').sort({ name: 1 });
  const contractors = people.map((p) => ({
    ...p.toPublic(),
    companyName: p.company?.name ?? null,
    category: p.company?.category ?? null,
    userId: p.user.toString(),
    email: emailByUser.get(p.user.toString()) ?? null,
  }));
  sendSuccess(res, { data: { contractors } });
}

/**
 * Attach a contractor from the directory to the project. Only admin-approved
 * contractors (directory entries linked to a CT- account) can be added;
 * sample entries have no login.
 */
export async function assignContractorToProject(req, res) {
  const project = await getAccessibleProject(req.user, req.params.id, { ownerOnly: true });
  const member = await ContractorMember.findById(req.body.teamMemberId);
  if (!member) throw ApiError.notFound('Contractor not found');
  const linked = member.user ? await User.findById(member.user) : null;
  if (!linked?.partnerId || linked.role !== 'contractor' || linked.approval?.status !== 'approved' || !linked.isActive) {
    throw ApiError.badRequest(
      'Only Sankalp-approved contractors (with a CT- ID) can be added to a project. This directory entry has no approved account.',
    );
  }
  const { added } = await addPartnerToProject(project, req.user, linked);
  sendSuccess(res, { status: added ? 201 : 200, message: added ? 'Contractor assigned to the project' : 'This contractor is already on the project' });
}

/* ================= Progress ================= */

// Fixed construction phases; status derives from the project's progress %.
const MILESTONES = [
  { key: 'foundation', label: 'Foundation Work', threshold: 15 },
  { key: 'plinth', label: 'Plinth & Columns', threshold: 30 },
  { key: 'walls', label: 'Wall Construction', threshold: 55 },
  { key: 'electrical', label: 'Electrical Work', threshold: 75 },
  { key: 'plumbing', label: 'Plumbing Work', threshold: 90 },
  { key: 'finishing', label: 'Finishing', threshold: 100 },
];

const addDays = (dateKey, days) => {
  const d = new Date(`${dateKey}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

function buildMilestones(project) {
  const progress = project.progressPercent ?? 0;
  let ranges = null;
  if (project.startDate && project.expectedCompletion) {
    const totalDays = Math.max(1, Math.round((Date.parse(project.expectedCompletion) - Date.parse(project.startDate)) / 86_400_000));
    const per = totalDays / MILESTONES.length;
    ranges = MILESTONES.map((_, i) => ({
      start: addDays(project.startDate, Math.round(i * per)),
      end: addDays(project.startDate, Math.round((i + 1) * per)),
    }));
  }
  let prev = 0;
  return MILESTONES.map((m, i) => {
    const status = progress >= m.threshold ? 'completed' : progress >= prev ? 'in_progress' : 'pending';
    prev = m.threshold;
    return { key: m.key, label: m.label, status, startDate: ranges?.[i].start ?? null, endDate: ranges?.[i].end ?? null };
  });
}

export async function getProjectProgress(req, res) {
  const project = await getAccessibleProject(req.user, req.params.id);
  const [updates, counts] = await Promise.all([
    ProgressUpdate.find({ project: project._id }).sort({ createdAt: -1 }).limit(50).populate(UPDATE_POPULATE),
    Task.aggregate([{ $match: { project: project._id } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);
  const taskCounts = { pending: 0, in_progress: 0, completed: 0 };
  for (const c of counts) taskCounts[c._id] = c.count;

  sendSuccess(res, {
    data: {
      project: project.toPublic(),
      milestones: buildMilestones(project),
      updates: updates.map((u) => u.toPublic()),
      taskCounts,
    },
  });
}

/** Most recent update that set a percentage drives the project's live progress. */
async function syncProjectProgress(projectId, session) {
  const latest = await ProgressUpdate.findOne({ project: projectId, progressPercent: { $ne: null } })
    .sort({ createdAt: -1 })
    .session(session);
  if (latest) await Project.updateOne({ _id: projectId }, { $set: { progressPercent: latest.progressPercent } }, { session });
}

export async function addProgressUpdate(req, res) {
  const project = await getAccessibleProject(req.user, req.params.id);
  const { title, description, progressPercent, photoUrls, location, taskId } = req.body;

  let contractor = null;
  if (req.user.role === 'contractor') {
    contractor = (await ContractorMember.findOne({ user: req.user._id }, { _id: 1 }))?._id ?? null;
  }
  let task = null;
  if (taskId) task = (await Task.findOne({ _id: taskId, project: project._id }, { _id: 1 }))?._id ?? null;

  const update = await withTransaction(async (session) => {
    const [created] = await ProgressUpdate.create(
      [{ project: project._id, author: req.user._id, title, description, progressPercent, photoUrls, location, task, contractor }],
      { session },
    );
    if (progressPercent != null) await syncProjectProgress(project._id, session);
    return created;
  });
  await update.populate(UPDATE_POPULATE);
  await notify(await projectAudience(project), {
    type: 'progress_posted',
    data: { actorName: req.user.fullName, projectName: project.name, title, ...(progressPercent != null && { percent: progressPercent }) },
    link: (role) => projectLink(role, project._id),
  }, { except: req.user });
  sendSuccess(res, { status: 201, message: 'Update posted', data: { update: update.toPublic() } });
}

export async function editProgressUpdate(req, res) {
  const project = await getAccessibleProject(req.user, req.params.id);
  let droppedPhotos = [];
  const update = await withTransaction(async (session) => {
    const doc = await ProgressUpdate.findOne({ _id: req.params.updateId, project: project._id }).session(session);
    if (!doc) throw ApiError.notFound('Update not found');
    const { title, description, progressPercent, photoUrls, location } = req.body;
    droppedPhotos = (doc.photoUrls ?? []).filter((url) => !photoUrls.includes(url));
    doc.set({ title, description: description ?? null, progressPercent: progressPercent ?? null, photoUrls, location: location ?? null });
    await doc.save({ session });
    await syncProjectProgress(project._id, session);
    return doc;
  });
  releaseLater(project._id, droppedPhotos);
  await update.populate(UPDATE_POPULATE);
  sendSuccess(res, { message: 'Update saved', data: { update: update.toPublic() } });
}

export async function deleteProgressUpdate(req, res) {
  const project = await getAccessibleProject(req.user, req.params.id);
  const removed = await withTransaction(async (session) => {
    const doc = await ProgressUpdate.findOneAndDelete({ _id: req.params.updateId, project: project._id }, { session });
    if (!doc) throw ApiError.notFound('Update not found');
    await syncProjectProgress(project._id, session);
    return doc;
  });
  releaseLater(project._id, removed.photoUrls);
  sendSuccess(res, { message: 'Update deleted' });
}

/* ================= Project tasks ================= */

export async function listProjectTasks(req, res) {
  const project = await getAccessibleProject(req.user, req.params.id);
  const tasks = await Task.find({ project: project._id }).sort({ createdAt: -1 }).populate(TASK_POPULATE);
  sendSuccess(res, { data: { tasks: tasks.map((t) => t.toPublic()) } });
}

export async function assignTask(req, res) {
  const project = await getAccessibleProject(req.user, req.params.id);
  const { contractorMemberId, startDate, dueDate } = req.body;

  let person = null;
  if (contractorMemberId) {
    person = await ContractorMember.findById(contractorMemberId, { user: 1 });
    const onProject =
      person?.user && (await ProjectMember.exists({ project: project._id, user: person.user, roleOnProject: 'contractor' }));
    if (!onProject) throw ApiError.badRequest('Assign this contractor to the project before assigning them a task');
  }

  // The value before the change, so only a new assignee is told (not every date edit).
  const before = await Task.findOneAndUpdate(
    { _id: req.params.taskId, project: project._id },
    { $set: { assignedContractor: contractorMemberId ?? null, startDate: startDate ?? null, dueDate: dueDate ?? null } },
    { returnDocument: 'before', runValidators: true },
  );
  if (!before) throw ApiError.notFound('Task not found');
  const task = await Task.findById(before._id).populate(TASK_POPULATE);
  if (person?.user && String(before.assignedContractor) !== String(person._id)) {
    await notify([{ _id: person.user, role: 'contractor' }], {
      type: 'task_assigned',
      data: { actorName: req.user.fullName, projectName: project.name, title: task.title },
      link: projectLink('contractor', project._id),
    }, { except: req.user });
  }
  sendSuccess(res, { message: 'Task assignment saved', data: { task: task.toPublic() } });
}

const statusTimestamps = (status) =>
  status === 'in_progress' ? { startedAt: new Date() } : status === 'completed' ? { completedAt: new Date() } : {};

export async function updateProjectTaskProgress(req, res) {
  const filter = { _id: req.params.taskId, project: req.params.id };
  const project = await getAccessibleProject(req.user, req.params.id);
  if (req.user.role === 'contractor') {
    // Contractors may only update tasks assigned to them, on projects they belong to.
    const me = await ContractorMember.find({ user: req.user._id }, { _id: 1 });
    filter.assignedContractor = { $in: me.map((m) => m._id) };
  }

  const { status, progressPercent } = req.body;
  const set = { ...statusTimestamps(status) };
  if (status) set.status = status;
  if (progressPercent != null) set.progressPercent = progressPercent;

  const before = await Task.findOneAndUpdate(filter, { $set: set }, { returnDocument: 'before', runValidators: true });
  if (!before) throw ApiError.notFound('Task not found');
  const task = await Task.findById(before._id).populate(TASK_POPULATE);
  if (task.status === 'completed' && before.status !== 'completed') {
    await notify(await projectAudience(project, { roles: ['customer', 'supervisor'] }), {
      type: 'task_completed',
      data: { actorName: req.user.fullName, projectName: project.name, title: task.title },
      link: (role) => projectLink(role, project._id),
    }, { except: req.user });
  }
  sendSuccess(res, { message: 'Task updated', data: { task: task.toPublic() } });
}

export async function deleteProjectTask(req, res) {
  const project = await getAccessibleProject(req.user, req.params.id);
  const { deletedCount } = await Task.deleteOne({ _id: req.params.taskId, project: project._id });
  if (!deletedCount) throw ApiError.notFound('Task not found');
  sendSuccess(res, { message: 'Task removed' });
}

/* ================= Budget & expenses ================= */

async function activeCategoryNames() {
  return (await BudgetCategory.find({ isActive: true }).sort({ sortOrder: 1, name: 1 })).map((c) => c.name);
}

export async function getBudgetOverview(req, res) {
  const project = await getAccessibleProject(req.user, req.params.id);
  const totalBudget = project.totalBudget ?? 0;

  const [defs, budgets, spentRows, recent] = await Promise.all([
    BudgetCategory.find().sort({ sortOrder: 1, name: 1 }),
    ProjectBudget.find({ project: project._id }),
    Expense.aggregate([
      { $match: { project: project._id } },
      {
        $group: {
          _id: '$category',
          spent: { $sum: '$amount' },
          pending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, '$amount', 0] } },
          count: { $sum: 1 },
        },
      },
    ]),
    Expense.find({ project: project._id }).sort({ expenseDate: -1, createdAt: -1 }).limit(10),
  ]);

  const budgetBy = new Map(budgets.map((b) => [b.category, b.budgetedAmount]));
  const spentBy = new Map(spentRows.map((r) => [r._id, r.spent]));
  // Active categories first (admin order); categories disabled after they already
  // had money against them stay visible so real spend never disappears.
  const defined = defs.map((d) => d.name);
  const names = new Set(defs.filter((d) => d.isActive).map((d) => d.name));
  for (const n of budgetBy.keys()) names.add(n);
  for (const n of spentBy.keys()) names.add(n);
  const ordered = [...defined.filter((n) => names.has(n)), ...[...names].filter((n) => !defined.includes(n)).sort()];

  const totalSpent = spentRows.reduce((s, r) => s + r.spent, 0);
  sendSuccess(res, {
    data: {
      totalBudget,
      totalSpent,
      totalPending: spentRows.reduce((s, r) => s + r.pending, 0),
      remaining: totalBudget - totalSpent,
      totalExpenseCount: spentRows.reduce((s, r) => s + r.count, 0),
      categories: ordered.map((category) => ({
        category,
        budgetedAmount: budgetBy.get(category) || 0,
        spentAmount: spentBy.get(category) || 0,
      })),
      recentExpenses: recent.map((e) => e.toPublic()),
    },
  });
}

export async function setBudgetCategories(req, res) {
  const project = await getAccessibleProject(req.user, req.params.id, { ownerOnly: true });
  const { categories, totalBudget } = req.body;
  const valid = new Set(await activeCategoryNames());
  const unknown = categories.find((c) => !valid.has(c.category));
  if (unknown) throw ApiError.badRequest(`Unknown category: ${unknown.category}`);

  await withTransaction(async (session) => {
    for (const c of categories) {
      await ProjectBudget.updateOne(
        { project: project._id, category: c.category },
        { $set: { budgetedAmount: c.budgetedAmount } },
        { upsert: true, session },
      );
    }
    if (totalBudget != null) await Project.updateOne({ _id: project._id }, { $set: { totalBudget } }, { session });
  });
  sendSuccess(res, { message: 'Budget updated' });
}

export async function listExpenses(req, res) {
  const project = await getAccessibleProject(req.user, req.params.id);
  const expenses = await Expense.find({ project: project._id }).sort({ expenseDate: -1, createdAt: -1 }).limit(2000);
  sendSuccess(res, { data: { expenses: expenses.map((e) => e.toPublic()) } });
}

async function assertCategory(category) {
  if (!(await activeCategoryNames()).includes(category)) {
    throw ApiError.badRequest('Please fix the highlighted fields', [{ field: 'category', message: 'Choose a valid category' }]);
  }
}

export async function createExpense(req, res) {
  const project = await getAccessibleProject(req.user, req.params.id);
  await assertCategory(req.body.category);
  const expense = await Expense.create({ ...req.body, project: project._id, createdBy: req.user._id });
  // Owner and supervisors both see the budget, so each hears about the other's entries.
  await notify(await projectAudience(project, { roles: ['customer', 'supervisor'] }), {
    type: 'expense_added',
    data: { actorName: req.user.fullName, projectName: project.name, title: expense.description, amount: expense.amount },
    link: (role) => projectLink(role, project._id),
  }, { except: req.user });
  sendSuccess(res, { status: 201, message: 'Expense recorded', data: { expense: expense.toPublic() } });
}

export async function updateExpense(req, res) {
  const project = await getAccessibleProject(req.user, req.params.id);
  await assertCategory(req.body.category);
  const expense = await Expense.findOne({ _id: req.params.expenseId, project: project._id });
  if (!expense) throw ApiError.notFound('Expense not found');
  const { receiptUrl, ...rest } = req.body;
  const oldReceipt = expense.receiptUrl;
  expense.set(rest);
  if (receiptUrl) expense.receiptUrl = receiptUrl;
  await expense.save();
  if (oldReceipt && oldReceipt !== expense.receiptUrl) releaseLater(project._id, [oldReceipt]);
  sendSuccess(res, { message: 'Expense updated', data: { expense: expense.toPublic() } });
}

export async function deleteExpense(req, res) {
  const project = await getAccessibleProject(req.user, req.params.id, { ownerOnly: true });
  const removed = await Expense.findOneAndDelete({ _id: req.params.expenseId, project: project._id });
  if (!removed) throw ApiError.notFound('Expense not found');
  releaseLater(project._id, [removed.receiptUrl]);
  sendSuccess(res, { message: 'Expense deleted' });
}

/* ================= File uploads ================= */

async function saveUploads(req, files, kind) {
  const project = await getAccessibleProject(req.user, req.params.id);
  const saved = [];
  for (const file of files) {
    const stored = await storeFile(file, { folder: `projects/${project._id}` });
    const doc = await ProjectFile.create({
      project: project._id,
      uploadedBy: req.user._id,
      kind,
      url: stored.url,
      publicId: stored.publicId,
      resourceType: stored.resourceType,
      originalName: file.originalname?.slice(0, 255),
      mimeType: stored.mimeType,
      sizeBytes: file.size,
    });
    saved.push({ id: doc._id.toString(), url: doc.url, name: doc.originalName, mimeType: doc.mimeType });
  }
  return saved;
}

export async function uploadProjectImages(req, res) {
  if (!req.files?.length) throw ApiError.badRequest('Choose at least one image to upload');
  const files = await saveUploads(req, req.files, 'photo');
  sendSuccess(res, { status: 201, message: 'Uploaded', data: { files } });
}

export async function uploadProjectDocument(req, res) {
  if (!req.file) throw ApiError.badRequest('Choose a file to upload');
  const [file] = await saveUploads(req, [req.file], 'document');
  sendSuccess(res, { status: 201, message: 'Uploaded', data: { file } });
}
