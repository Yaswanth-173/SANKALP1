import { Notification } from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/apiResponse.js';

// Every query is scoped to the signed-in person (`user: req.user._id`);
// a notification id from the client is never trusted on its own.

const unreadCount = (userId) => Notification.countDocuments({ user: userId, readAt: null });

/** GET /api/notifications?limit - newest first, with the unread count. */
export async function listNotifications(req, res) {
  const limit = req.query.limit ?? 30;
  const [items, unread] = await Promise.all([
    Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(limit),
    unreadCount(req.user._id),
  ]);
  sendSuccess(res, { data: { notifications: items.map((n) => n.toPublic()), unreadCount: unread } });
}

/** GET /api/notifications/unread-count - cheap check the top bar repeats now and then. */
export async function getUnreadCount(req, res) {
  sendSuccess(res, { data: { unreadCount: await unreadCount(req.user._id) } });
}

/** PATCH /api/notifications/:id/read */
export async function markRead(req, res) {
  const mine = { _id: req.params.id, user: req.user._id };
  // Only stamp it the first time; reading it again keeps the original time.
  const found =
    (await Notification.findOneAndUpdate(
      { ...mine, readAt: null },
      { $set: { readAt: new Date() } },
      { returnDocument: 'after' },
    )) ?? (await Notification.findOne(mine));
  if (!found) throw ApiError.notFound('Notification not found');
  sendSuccess(res, { data: { notification: found.toPublic(), unreadCount: await unreadCount(req.user._id) } });
}

/** POST /api/notifications/read-all */
export async function markAllRead(req, res) {
  await Notification.updateMany({ user: req.user._id, readAt: null }, { $set: { readAt: new Date() } });
  sendSuccess(res, { message: 'All caught up', data: { unreadCount: 0 } });
}
