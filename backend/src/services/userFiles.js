import { User } from '../models/User.js';
import { UserFile } from '../models/UserFile.js';
import { removeStoredFile, storeFile } from './storage.service.js';

/*
 * Profile photos and work photos live on Cloudinary, with one UserFile record
 * each. A file is in use while the account points at it (avatarUrl, or a
 * photo in partnerProfile.portfolio). When it doesn't any more, the file is
 * released: marked, deleted from Cloudinary, and its record removed once
 * Cloudinary confirms. A failed delete leaves the record marked, and the
 * sweep below tries again. Same pattern as projectFiles.js.
 */

const DAY = 24 * 60 * 60 * 1000;

/** A contractor's or supervisor's work photos, as the pages show them. */
export const photosOf = (user) =>
  (user?.partnerProfile?.portfolio ?? []).map((p) => ({
    id: p._id.toString(),
    url: p.url,
    caption: p.caption ?? '',
    addedAt: p.addedAt ?? null,
  }));
const unique = (urls) => [...new Set((urls ?? []).filter((u) => typeof u === 'string' && u))];
const logError = (what) => (err) => console.error(`[user-files] ${what}: ${err.message}`);

/** Uploads one image for this account and records it, before anything points at it. */
export async function storeUserImage(userId, file, kind) {
  const stored = await storeFile(file, { folder: kind === 'avatar' ? 'avatars' : 'work-photos' });
  if (stored.resourceType !== 'image') throw new Error('Only images can be stored for an account');
  await UserFile.create({ user: userId, kind, url: stored.url, publicId: stored.publicId, resourceType: 'image' });
  return stored.url;
}

/** The URLs among `urls` that the account still shows. */
async function urlsInUse(userId, urls) {
  const user = await User.findById(userId, { avatarUrl: 1, 'partnerProfile.portfolio.url': 1 }).lean();
  const inUse = new Set();
  if (!user) return inUse;
  if (user.avatarUrl) inUse.add(user.avatarUrl);
  for (const photo of user.partnerProfile?.portfolio ?? []) inUse.add(photo.url);
  return new Set(urls.filter((u) => inUse.has(u)));
}

/** Deletes released files from Cloudinary; records go only once the file is gone. */
async function purge(files) {
  let removed = 0;
  await Promise.all(
    files.map(async (file) => {
      if (await removeStoredFile(file)) {
        await UserFile.deleteOne({ _id: file._id });
        removed++;
      }
    }),
  );
  return removed;
}

/** Releases this account's files among `urls` that it no longer shows. */
export async function releaseUserFiles(userId, urls) {
  const candidates = unique(urls);
  if (!candidates.length) return 0;
  const files = await UserFile.find({ user: userId, url: { $in: candidates }, releasedAt: { $exists: false } });
  if (!files.length) return 0;
  const inUse = await urlsInUse(userId, candidates);
  const unused = files.filter((f) => !inUse.has(f.url));
  if (!unused.length) return 0;
  await UserFile.updateMany({ _id: { $in: unused.map((f) => f._id) } }, { $set: { releasedAt: new Date() } });
  return purge(unused);
}

/** For request handlers: runs after the reply is sent, so nobody waits on Cloudinary. */
export function releaseUserFilesLater(userId, urls) {
  if (!unique(urls).length) return;
  setImmediate(() => releaseUserFiles(userId, urls).catch(logError(`release for user ${userId}`)));
}

/**
 * Retries released files whose delete failed, and releases uploads that were
 * never attached (a save that failed after the upload) once they are a day
 * old. Only the last two weeks are checked, so the sweep stays small.
 */
export async function sweepUserFiles({ now = new Date(), limit = 500 } = {}) {
  const retried = await purge(await UserFile.find({ releasedAt: { $exists: true } }).limit(limit));

  const recent = await UserFile.find(
    { releasedAt: { $exists: false }, createdAt: { $lt: new Date(now - DAY), $gte: new Date(now - 14 * DAY) } },
    { user: 1, url: 1 },
  )
    .sort({ createdAt: 1 })
    .limit(limit);
  const byUser = new Map();
  for (const f of recent) {
    const key = f.user.toString();
    byUser.set(key, [...(byUser.get(key) ?? []), f.url]);
  }
  let released = 0;
  for (const [userId, urls] of byUser) released += await releaseUserFiles(userId, urls);
  return { retried, released };
}
