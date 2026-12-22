import { apiUpload } from '../lib/api.js'
import { apiFetch } from './api.js'

// Uploaded files are stored on Cloudinary and come back as absolute https
// URLs. Relative `/api/...` URLs (if any) already resolve through the same
// origin as the app, so both pass straight through.
export function resolveFileUrl(url) {
  return url
}

// Uploads are project-scoped (POST /api/projects/:id/files/...) so the
// server checks project membership before accepting a file. If file storage
// isn't configured yet the API answers 503 with a clear message, which is
// surfaced to the user by the calling page.
export async function uploadImages(projectId, files, options) {
  const fileList = Array.from(files || [])
  if (fileList.length === 0) return []

  const form = new FormData()
  for (const file of fileList) form.append('files', file)
  const data = await apiUpload(`/projects/${projectId}/files/images`, form, options)
  return data.files.map((f) => f.url)
}

export async function uploadDocument(projectId, file, options) {
  if (!file) return null

  const form = new FormData()
  form.append('file', file)
  const data = await apiUpload(`/projects/${projectId}/files/document`, form, options)
  return data.file.url
}

/**
 * A smaller copy of an uploaded photo, cut to size by Cloudinary, so lists
 * don't download full-size pictures. Anything that isn't a Cloudinary image
 * link comes back unchanged. `focus`: 'face' for profile photos, else 'auto'.
 */
export function imageThumb(url, width, height = width, focus = 'auto') {
  if (typeof url !== 'string') return url
  const m = url.match(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/)
  if (!m) return url
  return `${m[1]}c_fill,g_${focus},w_${width},h_${height},q_auto,f_auto/${m[2]}`
}

/** A photo scaled down to fit `maxWidth` (never cropped), for full-screen viewing. */
export function imageFit(url, maxWidth = 1600) {
  if (typeof url !== 'string') return url
  const m = url.match(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/)
  if (!m) return url
  return `${m[1]}c_limit,w_${maxWidth},q_auto,f_auto/${m[2]}`
}

/** Profile photo (every account). Both return the updated user. */
export async function uploadAvatar(file, options) {
  const form = new FormData()
  form.append('file', file)
  const data = await apiUpload('/auth/avatar', form, options)
  return data.user
}
export async function removeAvatar() {
  const data = await apiFetch('/api/auth/avatar', { method: 'DELETE' })
  return data.user
}

/** Work photos (approved contractors and supervisors). Each returns { photos, limit }. */
export const listWorkPhotos = () => apiFetch('/api/portfolio')
export async function addWorkPhotos(files, options) {
  const form = new FormData()
  for (const file of files) form.append('files', file)
  return apiUpload('/portfolio', form, options)
}
export const saveWorkPhotoCaption = (id, caption) =>
  apiFetch(`/api/portfolio/${id}`, { method: 'PATCH', body: JSON.stringify({ caption }) })
export const deleteWorkPhoto = (id) => apiFetch(`/api/portfolio/${id}`, { method: 'DELETE' })

/** The same checks the server makes, so a wrong file is caught before uploading. */
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const PHOTO_MAX_BYTES = 8 * 1024 * 1024
export function photoProblem(file) {
  if (!PHOTO_TYPES.includes(file.type)) return 'Choose a JPG, PNG or WebP photo.'
  if (file.size > PHOTO_MAX_BYTES) return 'That photo is larger than 8 MB. Choose a smaller one.'
  return null
}
