import { Order, Supplier } from '../models/marketplace.js';
import { Expense, ProgressUpdate, Project, Task } from '../models/project.js';
import { PARTNER_ROLES, ROLES, User } from '../models/User.js';
import { LoginEvent } from '../models/LoginEvent.js';
import { applicationView, approveApplication, rejectApplication } from '../services/partner.service.js';
import { notify } from '../services/notify.js';
import { releaseUserFilesLater } from '../services/userFiles.js';
import { removePortfolioPhoto } from './portfolio.controller.js';
import { ApiError } from '../utils/ApiError.js';
import { getPagination, paginationMeta, sendSuccess } from '../utils/apiResponse.js';

const countBy = async (Model, field, match = {}) =>
  Object.fromEntries((await Model.aggregate([{ $match: match }, { $group: { _id: `$${field}`, n: { $sum: 1 } } }])).map((r) => [r._id, r.n]));

// "Today" follows Indian Standard Time (UTC+5:30, no daylight saving), wherever the server runs.
const STATS_TIMEZONE = 'Asia/Kolkata';
const IST_OFFSET_MS = 330 * 60_000;
const DAY_MS = 86_400_000;
const startOfTodayIST = () => new Date(Math.floor((Date.now() + IST_OFFSET_MS) / DAY_MS) * DAY_MS - IST_OFFSET_MS);

const deviceOf = (e) => ({ browser: e.device?.browser ?? 'Unknown', os: e.device?.os ?? 'Unknown', type: e.device?.type ?? 'unknown' });

/** GET /api/admin/stats - sign-ups and sign-ins, from `users` and `loginEvents`. */
export async function stats(req, res) {
  const today = startOfTodayIST();
  const weekAgo = new Date(Date.now() - 7 * DAY_MS);
  const ok = { success: true };
  const failed = { success: false };

  const [totalUsers, verifiedUsers, deactivatedUsers, byRole, logins, recent, recentFailed, pendingApps] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ emailVerifiedAt: { $ne: null } }),
    User.countDocuments({ isActive: false }),
    countBy(User, 'role'),
    Promise.all([
      LoginEvent.countDocuments(ok),
      LoginEvent.countDocuments({ ...ok, createdAt: { $gte: today } }),
      LoginEvent.countDocuments({ ...ok, createdAt: { $gte: weekAgo } }),
      LoginEvent.countDocuments({ ...failed, createdAt: { $gte: today } }),
      LoginEvent.countDocuments({ ...failed, createdAt: { $gte: weekAgo } }),
    ]),
    LoginEvent.find(ok).sort({ createdAt: -1 }).limit(20).populate('user', 'fullName role').lean(),
    LoginEvent.find(failed).sort({ createdAt: -1 }).limit(10).lean(),
    countBy(User, 'role', { 'approval.status': 'pending', emailVerifiedAt: { $ne: null } }),
  ]);
  const [total, todayCount, last7Days, failedToday, failedLast7Days] = logins;
  const pendingByType = Object.fromEntries(PARTNER_ROLES.map((r) => [r, pendingApps[r] ?? 0]));

  sendSuccess(res, {
    data: {
      timezone: STATS_TIMEZONE,
      generatedAt: new Date(),
      users: {
        total: totalUsers,
        verified: verifiedUsers,
        unverified: totalUsers - verifiedUsers,
        deactivated: deactivatedUsers,
        byRole: Object.fromEntries(ROLES.map((r) => [r, byRole[r] ?? 0])),
      },
      logins: { total, today: todayCount, last7Days, failedToday, failedLast7Days },
      // Applications waiting for a decision (email verified, not yet approved or rejected).
      applications: { pending: Object.values(pendingByType).reduce((a, b) => a + b, 0), pendingByType },
      recentLogins: recent.map((e) => ({
        id: e._id.toString(),
        email: e.email,
        fullName: e.user?.fullName ?? null,
        role: e.user?.role ?? null,
        at: e.createdAt,
        ip: e.ip,
        method: e.method ?? 'password',
        device: deviceOf(e),
      })),
      recentFailedLogins: recentFailed.map((e) => ({
        id: e._id.toString(),
        identifier: e.identifier,
        knownAccount: Boolean(e.user),
        reason: e.result,
        at: e.createdAt,
        ip: e.ip,
        device: deviceOf(e),
      })),
    },
  });
}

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
    filter.$or = [{ fullName: rx }, { email: rx }, { username: rx }, { partnerId: rx }];
  }
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(pg.skip).limit(pg.limit),
    User.countDocuments(filter),
  ]);
  sendSuccess(res, {
    data: {
      users: users.map((u) => ({ ...u.toPublic(), isActive: u.isActive, lastLoginAt: u.lastLoginAt ?? null, loginCount: u.loginCount ?? 0 })),
    },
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

/* ================= Partner applications ================= */

/**
 * GET /api/admin/applications?status&type&q&page&limit
 * Pending ones are listed only once the applicant has verified their email.
 */
export async function listApplications(req, res) {
  const pg = getPagination(req.query, { defaultLimit: 20, maxLimit: 100 });
  const status = req.query.status ?? 'pending';
  const filter = { role: req.query.type ?? { $in: PARTNER_ROLES }, 'approval.status': status };
  if (status === 'pending') filter.emailVerifiedAt = { $ne: null };
  if (req.query.q) {
    const rx = new RegExp(req.query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ fullName: rx }, { email: rx }, { partnerId: rx }, { 'partnerProfile.business.name': rx }, { 'partnerProfile.city': rx }];
  }
  const [users, total] = await Promise.all([
    User.find(filter).sort(status === 'pending' ? { 'approval.submittedAt': 1 } : { 'approval.reviewedAt': -1 }).skip(pg.skip).limit(pg.limit),
    User.countDocuments(filter),
  ]);
  sendSuccess(res, { data: { applications: users.map(applicationView) }, meta: paginationMeta(pg, total) });
}

/** POST /api/admin/applications/:id/approve - issues the Sankalp ID and emails it. */
export async function approve(req, res) {
  const user = await approveApplication(req.params.id, req.user);
  sendSuccess(res, {
    message: `Approved. ${user.fullName}'s Sankalp ID is ${user.partnerId} and it has been emailed to them.`,
    data: { application: applicationView(user) },
  });
}

/** POST /api/admin/applications/:id/reject { reason } */
export async function reject(req, res) {
  const user = await rejectApplication(req.params.id, req.user, req.body.reason);
  sendSuccess(res, { message: `Rejected. ${user.fullName} has been emailed the reason.`, data: { application: applicationView(user) } });
}

/* ---------------- Photo moderation ---------------- */

/** DELETE /api/admin/users/:id/avatar - takes down a profile photo that shouldn't be shown. */
export async function removeUserAvatar(req, res) {
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');
  const previous = user.avatarUrl;
  if (!previous) throw ApiError.notFound('This account has no profile photo');
  user.avatarUrl = undefined;
  await user.save();
  releaseUserFilesLater(user._id, [previous]);
  await notify([user], { type: 'photo_removed', data: { status: 'avatar' }, link: '/dashboard/settings' });
  sendSuccess(res, { message: 'Profile photo removed', data: { application: applicationView(user) } });
}

/** DELETE /api/admin/users/:id/photos/:photoId - takes down one work photo. */
export async function removeUserPhoto(req, res) {
  const photos = await removePortfolioPhoto(req.params.id, req.params.photoId);
  if (!photos) throw ApiError.notFound('That photo was not found');
  const user = await User.findById(req.params.id);
  await notify([user], { type: 'photo_removed', data: { status: 'work' }, link: '/dashboard/settings?section=photos' });
  sendSuccess(res, { message: 'Work photo removed', data: { application: applicationView(user) } });
}
