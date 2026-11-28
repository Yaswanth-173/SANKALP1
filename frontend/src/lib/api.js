import axios from 'axios';

/**
 * Shared HTTP client. Always same-origin `/api`: Vite proxies it to Express in
 * development and vercel.json rewrites it to Render in production, so the
 * HTTP-only auth cookie stays first-party on every browser (Safari/iOS block
 * third-party cookies). The token itself is never readable from JavaScript.
 */
export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  // Generous: a free Render instance needs up to ~1 minute to wake from sleep.
  timeout: 75_000,
});

/** Best human-readable message from an API or network error. */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.code === 'ECONNABORTED') return 'The request timed out. Please check your connection.';
  if (error?.request && !error?.response) return 'Cannot reach the Sankalp server. Please check your connection.';
  if (error?.message && !error?.isAxiosError) return error.message;
  return fallback;
}

/** Field-level validation errors as { field: message }. */
export function getFieldErrors(error) {
  const list = error?.response?.data?.errors;
  if (!Array.isArray(list)) return {};
  return Object.fromEntries(list.map((e) => [e.field, e.message]));
}

/** Normalised Error thrown by apiFetch: .message, .status, .errors ({field: msg}). */
function toAppError(error) {
  const err = new Error(getErrorMessage(error));
  err.status = error?.response?.status ?? 0;
  err.errors = getFieldErrors(error);
  err.response = error?.response?.data;
  return err;
}

/**
 * The API wraps payloads as { success, message, data, meta }. Pages work with
 * the inner object directly, so flatten it: { ...data, message, meta }.
 */
function unwrap(body) {
  if (body && typeof body === 'object' && 'success' in body) {
    const inner = body.data && typeof body.data === 'object' && !Array.isArray(body.data) ? body.data : { data: body.data };
    return { ...inner, message: body.message, ...(body.meta ? { meta: body.meta } : {}) };
  }
  return body;
}

/**
 * fetch-style helper used across the pages:
 *   apiFetch('/api/projects', { method: 'POST', body: JSON.stringify(payload) })
 * The `/api` prefix is optional; requests always go through the axios client above.
 */
export async function apiFetch(path, options = {}) {
  const { method = 'GET', body, headers, signal } = options;
  let data = body;
  if (typeof body === 'string') {
    try {
      data = JSON.parse(body);
    } catch {
      data = body;
    }
  }
  try {
    const res = await api.request({
      url: path.replace(/^\/api(?=\/|\?|$)/, ''),
      method,
      data,
      headers,
      signal,
    });
    return unwrap(res.data);
  } catch (error) {
    throw toAppError(error);
  }
}

/** Multipart upload (files go as FormData; axios sets the boundary header). */
export async function apiUpload(path, formData, { onProgress } = {}) {
  try {
    const res = await api.post(path.replace(/^\/api(?=\/|$)/, ''), formData, {
      timeout: 120_000,
      onUploadProgress: onProgress
        ? (e) => onProgress(e.total ? Math.round((e.loaded / e.total) * 100) : 0)
        : undefined,
    });
    return unwrap(res.data);
  } catch (error) {
    throw toAppError(error);
  }
}
