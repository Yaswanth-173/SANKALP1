import { Order, Supplier } from '../models/marketplace.js';
import { Expense, ProgressUpdate, Project, Task } from '../models/project.js';
import { ROLES, User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { getPagination, paginationMeta, sendSuccess } from '../utils/apiResponse.js';

const countBy = async (Model, field, match = {}) =>
  Object.fromEntries((await Model.aggregate([{ $match: match }, { $group: { _id: `$${field}`, n: { $sum: 1 } } }])).map((r) => [r._id, r.n]));

/** GET /api/admin/overview - live platform counts and recent activity. */
export async function overview(req, res) {
  const since = new Date(Date.now() - 30 * 86_400_000);
  const [usersByRole, projectsByStatus, suppliersByStatus, totals, recentUsers, recentProjects, recentUpdates, newUsers30d] =
    await Promise.all([
      countBy(User, 'role'),
      countBy(Project, 'status'),
      countBy(Supplier, 'verificationStatus', { source: 'registration' }),
      Promise.all([User.countDocuments(), Project.countDocuments(), Task.countDocuments(), Order.countDocuments(), Expense.countDocuments(), User.countDocuments({ isActive: false })]),
      User.find().sort({ createdAt: -1 }).limit(6),
      Project.find().sort({ createdAt: -1 }).limit(6).populate('customer', 'fullName'),
      ProgressUpdate.find().sort({ createdAt: -1 }).limit(6).populate('author', 'fullName role').populate('project', 'name'),
      User.countDocuments({ createdAt: { $gte: since } }),
    ]);
  const [users, projects, tasks, orders, expenses, deactivated] = totals;

  const activity = [
    ...recentUsers.map((u) => ({ type: 'signup', at: u.createdAt, text: `${u.fullName} joined as ${u.role}` })),
    ...recentProjects.map((p) => ({ type: 'project', at: p.createdAt, text: `${p.customer?.fullName ?? 'A customer'} created "${p.name}"` })),
    ...recentUpdates.map((u) => ({
      type: 'progress',
      at: u.createdAt,
      text: `${u.author?.fullName ?? 'Someone'} posted "${u.title}" on ${u.project?.name ?? 'a project'}`,
    })),
  ]
    .sort((a, b) => b.at - a.at)
    .slice(0, 10);

  sendSuccess(res, {
    data: {
      totals: { users, projects, tasks, orders, expenses, deactivated, newUsers30d },
      usersByRole: Object.fromEntries(ROLES.map((r) => [r, usersByRole[r] ?? 0])),
      projectsByStatus,
      suppliersByStatus: { pending: 0, verified: 0, rejected: 0, disabled: 0, ...suppliersByStatus },
      activity,
    },
  });
}

/** GET /api/admin/users?page&limit&role&q */
export async function listUsers(req, res) {
  const pg = getPagination(req.query, { defaultLimit: 20, maxLimit: 100 });
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.q) {
    const rx = new RegExp(req.query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ fullName: rx }, { email: rx }, { username: rx }];
  }
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(pg.skip).limit(pg.limit),
    User.countDocuments(filter),
  ]);
  sendSuccess(res, {
    data: { users: users.map((u) => ({ ...u.toPublic(), isActive: u.isActive, lastLoginAt: u.lastLoginAt ?? null })) },
    meta: paginationMeta(pg, total),
  });
}

/** PATCH /api/admin/users/:id/active - deactivating also signs the user out everywhere. */
export async function setUserActive(req, res) {
  if (req.params.id === req.user._id.toString()) throw ApiError.badRequest("You can't deactivate your own account");
  const update = req.body.isActive ? { $set: { isActive: true } } : { $set: { isActive: false }, $inc: { tokenVersion: 1 } };
  const user = await User.findByIdAndUpdate(req.params.id, update, { returnDocument: 'after' });
  if (!user) throw ApiError.notFound('User not found');
  sendSuccess(res, {
    message: user.isActive ? 'Account activated' : 'Account deactivated and signed out',
    data: { user: { ...user.toPublic(), isActive: user.isActive } },
  });
}
