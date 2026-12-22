import mongoose from 'mongoose';
import { PORTFOLIO_LIMIT, User } from '../models/User.js';
import { photosOf, releaseUserFilesLater, storeUserImage } from '../services/userFiles.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/apiResponse.js';

/*
 * Work photos: an approved contractor or supervisor shows photos of their own
 * past work on their profile, where homeowners see them. They are the
 * partner's own pictures - Sankalp does not check or "verify" them, and the
 * pages say so.
 */

const tooMany = (have) =>
  ApiError.badRequest(
    have >= PORTFOLIO_LIMIT
      ? `You already show ${PORTFOLIO_LIMIT} work photos. Remove one to add another.`
      : `You can show up to ${PORTFOLIO_LIMIT} work photos - you have room for ${PORTFOLIO_LIMIT - have} more.`,
  );

/** GET /api/portfolio - your own work photos. */
export async function listMine(req, res) {
  sendSuccess(res, { data: { photos: photosOf(req.user), limit: PORTFOLIO_LIMIT } });
}

/** POST /api/portfolio - add up to 6 photos at a time, 12 in all. */
export async function addPhotos(req, res) {
  const files = req.files ?? [];
  if (!files.length) throw ApiError.badRequest('Choose at least one photo');
  const have = req.user.partnerProfile?.portfolio?.length ?? 0;
  if (have + files.length > PORTFOLIO_LIMIT) throw tooMany(have);

  // One at a time, so a bad file stops the rest. Anything already stored is
  // released straight away if the upload fails part-way (and the sweep
  // catches whatever a crash leaves behind).
  const urls = [];
  try {
    for (const file of files) urls.push(await storeUserImage(req.user._id, file, 'portfolio'));
  } catch (err) {
    releaseUserFilesLater(req.user._id, urls);
    throw err;
  }

  // The size check runs inside the update, so two uploads at once can't pass the limit.
  const updated = await User.findOneAndUpdate(
    {
      _id: req.user._id,
      $expr: { $lte: [{ $add: [{ $size: { $ifNull: ['$partnerProfile.portfolio', []] } }, urls.length] }, PORTFOLIO_LIMIT] },
    },
    { $push: { 'partnerProfile.portfolio': { $each: urls.map((url) => ({ url, caption: '', addedAt: new Date() })) } } },
    { returnDocument: 'after' },
  );
  if (!updated) {
    releaseUserFilesLater(req.user._id, urls);
    const now = await User.findById(req.user._id, { 'partnerProfile.portfolio': 1 });
    throw tooMany(now?.partnerProfile?.portfolio?.length ?? PORTFOLIO_LIMIT);
  }
  sendSuccess(res, {
    status: 201,
    message: urls.length === 1 ? 'Photo added' : `${urls.length} photos added`,
    data: { photos: photosOf(updated), limit: PORTFOLIO_LIMIT },
  });
}

/** PATCH /api/portfolio/:photoId - change a photo's caption. */
export async function updateCaption(req, res) {
  const updated = await User.findOneAndUpdate(
    { _id: req.user._id, 'partnerProfile.portfolio._id': req.params.photoId },
    { $set: { 'partnerProfile.portfolio.$.caption': req.body.caption } },
    { returnDocument: 'after', runValidators: true },
  );
  if (!updated) throw ApiError.notFound('That photo was not found');
  sendSuccess(res, { message: 'Caption saved', data: { photos: photosOf(updated), limit: PORTFOLIO_LIMIT } });
}

/** Takes one photo off a partner's profile and deletes it from storage. Returns the photos left, or null. */
export async function removePortfolioPhoto(userId, photoId) {
  const id = new mongoose.Types.ObjectId(photoId);
  const before = await User.findOneAndUpdate(
    { _id: userId, 'partnerProfile.portfolio._id': id },
    { $pull: { 'partnerProfile.portfolio': { _id: id } } },
    { returnDocument: 'before' },
  );
  if (!before) return null;
  const all = photosOf(before);
  const removed = all.find((p) => p.id === id.toString());
  if (removed) releaseUserFilesLater(userId, [removed.url]);
  return all.filter((p) => p !== removed);
}

/** DELETE /api/portfolio/:photoId */
export async function removePhoto(req, res) {
  const photos = await removePortfolioPhoto(req.user._id, req.params.photoId);
  if (!photos) throw ApiError.notFound('That photo was not found');
  sendSuccess(res, { message: 'Photo removed', data: { photos, limit: PORTFOLIO_LIMIT } });
}
