import { apiUpload } from '../lib/api.js'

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
