import { Notification } from '../models/Notification.js';
import { ProjectMember } from '../models/project.js';
import { User } from '../models/User.js';

/** Where a project opens in the app for someone with this role. */
export function projectLink(role, projectId) {
  const id = projectId.toString();
  if (role === 'supervisor') return `/supervisor/projects/${id}`;
  if (role === 'contractor') return `/contractor/projects/${id}`;
  return `/dashboard/projects/${id}`;
}

/** Home page of each portal, for events whose project is no longer reachable. */
export function homeLink(role) {
  return { supervisor: '/supervisor', contractor: '/contractor', supplier: '/supplier', admin: '/admin' }[role] ?? '/dashboard';
}

/** Whether optional emails (project and order news) may be sent to this person. */
export const wantsEmail = (user) => user?.preferences?.emailNotifications !== false;

const idOf = (u) => (u?._id ?? u).toString();

/**
 * Creates one notification per recipient. Best effort: a failure is logged and
 * never undoes or fails the action that caused it.
 *   recipients: users ({ _id, role }) or ids; `link` may be a string or (role) => string.
 *   except: the person who did the action, so nobody is told about their own change.
 */
export async function notify(recipients, { type, data = {}, link = null }, { except } = {}) {
  try {
    const skip = except ? idOf(except) : null;
    const seen = new Set();
    const docs = [];
    for (const r of recipients) {
      if (!r) continue;
      const id = idOf(r);
      if (id === skip || seen.has(id)) continue;
      seen.add(id);
      docs.push({ user: id, type, data, link: typeof link === 'function' ? link(r.role) : link });
    }
    if (docs.length) await Notification.insertMany(docs, { ordered: false });
  } catch (err) {
    console.error(`[notify] could not save "${type}" notifications: ${err.message}`);
  }
}

/**
 * Everyone on a project who should hear about it: the owner and the active
 * supervisors/contractors on it, as { _id, role }. `roles` narrows the list.
 */
export async function projectAudience(project, { roles = ['customer', 'supervisor', 'contractor'] } = {}) {
  const people = [];
  if (roles.includes('customer')) people.push({ _id: project.customer?._id ?? project.customer, role: 'customer' });
  const memberRoles = roles.filter((r) => r !== 'customer');
  if (memberRoles.length) {
    const members = await ProjectMember.find({ project: project._id, roleOnProject: { $in: memberRoles } }, { user: 1 });
    const users = await User.find({ _id: { $in: members.map((m) => m.user) }, isActive: true }, { role: 1 });
    people.push(...users.map((u) => ({ _id: u._id, role: u.role })));
  }
  return people;
}
