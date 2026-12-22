import { env } from '../config/env.js';
import { Expense, ProgressUpdate, Project, ProjectFile } from '../models/project.js';
import { removeStoredFile } from './storage.service.js';
import { sweepUserFiles } from './userFiles.js';

/*
 * Uploaded files live on Cloudinary, with one ProjectFile record each. A file
 * is in use while a progress update (photoUrls), an expense (receiptUrl) or
 * the project picture (imageUrl) points at it. When nothing in its project
 * does any more, it is released: marked, deleted from Cloudinary, and its
 * record removed once Cloudinary confirms. A failed delete leaves the record
 * marked, and the sweep below tries again. If a new kind of record starts
 * holding uploaded files, add it to urlsInUse.
 */

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const unique = (urls) => [...new Set((urls ?? []).filter((u) => typeof u === 'string' && u))];
const logError = (what) => (err) => console.error(`[files] ${what}: ${err.message}`);

/** The URLs among `urls` that something in the project still points at. */
async function urlsInUse(projectId, urls) {
  const [photos, receipts, pictures] = await Promise.all([
    ProgressUpdate.distinct('photoUrls', { project: projectId, photoUrls: { $in: urls } }),
    Expense.distinct('receiptUrl', { project: projectId, receiptUrl: { $in: urls } }),
    Project.distinct('imageUrl', { _id: projectId, imageUrl: { $in: urls } }),
  ]);
  return new Set([...photos, ...receipts, ...pictures]);
}

/** Deletes released files from Cloudinary; records go only once the file is gone. */
async function purge(files) {
  let removed = 0;
  await Promise.all(
    files.map(async (file) => {
      if (await removeStoredFile(file)) {
        await ProjectFile.deleteOne({ _id: file._id });
        removed++;
      }
    }),
  );
  return removed;
}

/** Releases the files of this project among `urls` that nothing uses now. */
export async function releaseFiles(projectId, urls) {
  const candidates = unique(urls);
  if (!candidates.length) return 0;
  const files = await ProjectFile.find({ project: projectId, url: { $in: candidates }, releasedAt: { $exists: false } });
  if (!files.length) return 0;
  const inUse = await urlsInUse(projectId, candidates);
  const unused = files.filter((f) => !inUse.has(f.url));
  if (!unused.length) return 0;
  await ProjectFile.updateMany({ _id: { $in: unused.map((f) => f._id) } }, { $set: { releasedAt: new Date() } });
  return purge(unused);
}

/**
 * For request handlers: an update, expense or project just stopped pointing
 * at `urls`. Runs after the reply is sent, so nobody waits on Cloudinary.
 */
export function releaseLater(projectId, urls) {
  if (!unique(urls).length) return;
  setImmediate(() => releaseFiles(projectId, urls).catch(logError(`release for project ${projectId}`)));
}

/** After a project is deleted (its file records were marked in the same transaction). */
export function purgeProjectLater(projectId) {
  setImmediate(async () => {
    try {
      await purge(await ProjectFile.find({ project: projectId, releasedAt: { $exists: true } }));
    } catch (err) {
      logError(`purge for deleted project ${projectId}`)(err);
    }
  });
}

/**
 * Two clean-ups, run now and then:
 * - released files whose Cloudinary delete failed earlier are tried again;
 * - uploads that were never attached (a save that failed after the upload)
 *   are released once they are a day old. Only the last two weeks are
 *   looked at, so the check stays small as the number of files grows.
 */
export async function sweepFiles({ now = new Date(), limit = 500 } = {}) {
  const retried = await purge(await ProjectFile.find({ releasedAt: { $exists: true } }).limit(limit));

  const recent = await ProjectFile.find(
    { releasedAt: { $exists: false }, createdAt: { $lt: new Date(now - DAY), $gte: new Date(now - 14 * DAY) } },
    { project: 1, url: 1 },
  )
    .sort({ createdAt: 1 })
    .limit(limit);
  const byProject = new Map();
  for (const f of recent) {
    const key = f.project.toString();
    byProject.set(key, [...(byProject.get(key) ?? []), f.url]);
  }
  let released = 0;
  for (const [projectId, urls] of byProject) released += await releaseFiles(projectId, urls);
  return { retried, released };
}

/** Starts the sweep a minute after the server starts, then every 6 hours. */
export function startFileSweeper() {
  if (!env.features.uploads || env.NODE_ENV === 'test') return;
  const report = (what) => ({ retried, released }) => {
    if (retried || released) console.info(`[files] removed ${retried + released} unused ${what} from storage`);
  };
  const run = () => {
    sweepFiles().then(report('project file(s)')).catch(logError('sweep'));
    sweepUserFiles().then(report('profile/work photo(s)')).catch(logError('photo sweep'));
  };
  setTimeout(run, 60 * 1000).unref();
  setInterval(run, 6 * HOUR).unref();
}
