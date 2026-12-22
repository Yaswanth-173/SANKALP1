import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

if (env.features.uploads) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export const MAX_FILE_BYTES = 8 * 1024 * 1024; // 8 MB
export const MAX_FILES = 6;
const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const DOCUMENT_TYPES = new Set([...IMAGE_TYPES, 'application/pdf']);

/** Refuse cleanly before reading any bytes when storage isn't configured. */
export function requireStorage(req, res, next) {
  if (!env.features.uploads) {
    return next(
      new ApiError(
        503,
        'File uploads are not available yet - cloud storage (Cloudinary) has not been configured. You can still save everything else.',
      ),
    );
  }
  next();
}

// Magic-byte check so a renamed executable can't pass as an image/PDF.
function sniff(buffer) {
  const b = buffer.subarray(0, 12);
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  if (b.toString('ascii', 0, 4) === 'GIF8') return 'image/gif';
  if (b.toString('ascii', 0, 5) === '%PDF-') return 'application/pdf';
  return null;
}

function uploader(allowed) {
  return multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_FILE_BYTES, files: MAX_FILES },
    fileFilter: (req, file, cb) => {
      if (!allowed.has(file.mimetype)) {
        return cb(ApiError.badRequest(`Unsupported file type. Allowed: ${[...allowed].map((t) => t.split('/')[1]).join(', ')}`));
      }
      cb(null, true);
    },
  });
}

/** Wrap multer so its errors become clean API errors. */
function handle(mw) {
  return (req, res, next) =>
    mw(req, res, (err) => {
      if (!err) return next();
      if (err instanceof ApiError) return next(err);
      if (err.code === 'LIMIT_FILE_SIZE') return next(ApiError.badRequest('Each file must be 8 MB or smaller'));
      if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
        return next(ApiError.badRequest(`Upload up to ${MAX_FILES} files at a time`));
      }
      return next(ApiError.badRequest('Upload failed - please try again'));
    });
}

export const imagesUpload = handle(uploader(IMAGE_TYPES).array('files', MAX_FILES));
export const imageUpload = handle(uploader(IMAGE_TYPES).single('file'));
export const documentUpload = handle(uploader(DOCUMENT_TYPES).single('file'));

/** Verify real content type, then stream to Cloudinary. */
export async function storeFile(file, { folder }) {
  const actual = sniff(file.buffer);
  if (!actual || actual !== file.mimetype) {
    throw ApiError.badRequest(`"${file.originalname}" doesn't look like a valid ${file.mimetype.split('/')[1]} file`);
  }
  const resourceType = actual === 'application/pdf' ? 'raw' : 'image';
  const result = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: `sankalp/${folder}`, resource_type: resourceType, use_filename: false, unique_filename: true },
      (err, res) => (err ? reject(err) : resolve(res)),
    );
    stream.end(file.buffer);
  }).catch((err) => {
    console.error('[storage] Cloudinary upload failed:', err.message);
    throw new ApiError(502, 'Could not store the file right now. Please try again.');
  });
  return { url: result.secure_url, publicId: result.public_id, resourceType, mimeType: actual };
}

/**
 * Deletes one stored file from Cloudinary and asks its CDN to drop cached
 * copies, so the link stops working. True when the file is gone (including
 * "already gone"); false when Cloudinary couldn't be reached or refused, so
 * the caller keeps its record and tries again later.
 */
export async function removeStoredFile({ publicId, resourceType }) {
  if (!env.features.uploads) return false;
  try {
    const res = await cloudinary.uploader.destroy(publicId, { resource_type: resourceType, invalidate: true });
    if (res?.result === 'ok' || res?.result === 'not found') return true;
    console.error(`[storage] Cloudinary did not delete ${publicId}: ${JSON.stringify(res)}`);
    return false;
  } catch (err) {
    console.error(`[storage] Cloudinary delete failed for ${publicId}: ${err.message ?? err.error?.message ?? err}`);
    return false;
  }
}
