import mongoose from 'mongoose';
import { Project, ProjectMember } from '../models/project.js';
import { ApiError } from '../utils/ApiError.js';

const notFound = () => ApiError.notFound('Project not found');

/**
 * Load a project the user may access, or 404 (never 403, so project ids
 * can't be probed). Owners (the customer) always have access; supervisors and
 * contractors only when they are members of that specific project.
 *   ownerOnly: true -> only the owning customer.
 */
export async function getAccessibleProject(user, projectId, { ownerOnly = false } = {}) {
  if (!mongoose.isValidObjectId(projectId)) throw notFound();
  const project = await Project.findById(projectId).populate('customer', 'fullName');
  if (!project) throw notFound();

  if (project.customer._id.equals(user._id)) return project;
  if (ownerOnly) throw notFound();

  if (user.role === 'supervisor' || user.role === 'contractor') {
    const isMember = await ProjectMember.exists({ project: project._id, user: user._id });
    if (isMember) return project;
  }
  throw notFound();
}

/** Ids of every project the user owns or belongs to. */
export async function accessibleProjectIds(user) {
  if (user.role === 'customer') {
    return (await Project.find({ customer: user._id }, { _id: 1 })).map((p) => p._id);
  }
  return (await ProjectMember.find({ user: user._id }, { project: 1 })).map((m) => m.project);
}
