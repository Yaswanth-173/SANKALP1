import { nextSeq, Task } from '../models/project.js';
import { getAccessibleProject } from '../services/projectAccess.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/apiResponse.js';

const POPULATE = { path: 'assignedContractor', select: 'name role company', populate: { path: 'company', select: 'name' } };

/** GET /api/tasks - the signed-in user's own tasks (personal + ones they created on projects). */
export async function listTasks(req, res) {
  const tasks = await Task.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(1000).populate(POPULATE);
  sendSuccess(res, { data: { tasks: tasks.map((t) => t.toPublic()) } });
}

/** POST /api/tasks - optionally scoped to a project the user can access. */
export async function createTask(req, res) {
  const { projectId, ...fields } = req.body;
  let project = null;
  if (projectId) {
    if (req.user.role === 'contractor') throw ApiError.forbidden('Only the owner or supervisor can add project tasks');
    project = await getAccessibleProject(req.user, projectId);
    fields.projectName ??= project.name;
    fields.projectLocation ??= project.location;
  }
  const seq = await nextSeq(`task:${req.user._id}`);
  const task = await Task.create({ ...fields, project: project?._id ?? null, user: req.user._id, seq });
  sendSuccess(res, { status: 201, message: 'Task added', data: { task: task.toPublic() } });
}

/** PATCH /api/tasks/:id/status */
export async function updateTaskStatus(req, res) {
  const { status } = req.body;
  const set = { status };
  if (status === 'in_progress') set.startedAt = new Date();
  if (status === 'completed') {
    set.completedAt = new Date();
    set.progressPercent = 100;
  }
  const task = await Task.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { $set: set }, { returnDocument: 'after' }).populate(POPULATE);
  if (!task) throw ApiError.notFound('Task not found');
  sendSuccess(res, { message: 'Task updated', data: { task: task.toPublic() } });
}

/** DELETE /api/tasks/:id */
export async function deleteTask(req, res) {
  const { deletedCount } = await Task.deleteOne({ _id: req.params.id, user: req.user._id });
  if (!deletedCount) throw ApiError.notFound('Task not found');
  sendSuccess(res, { message: 'Task removed' });
}
