import { LoginEvent } from '../models/LoginEvent.js';

/** Small, dependency-free User-Agent summary: browser, OS and device class. */
export function parseUserAgent(ua = '') {
  const s = String(ua);
  const browser =
    /Edg(e|A|iOS)?\//.test(s) ? 'Edge'
    : /OPR\/|Opera/.test(s) ? 'Opera'
    : /SamsungBrowser\//.test(s) ? 'Samsung Internet'
    : /Firefox\/|FxiOS\//.test(s) ? 'Firefox'
    : /CriOS\/|Chrome\//.test(s) ? 'Chrome'
    : /Safari\//.test(s) && /Version\//.test(s) ? 'Safari'
    : /curl\/|PostmanRuntime|node|axios|undici|python-requests/i.test(s) ? 'Script / API client'
    : 'Unknown';
  const os =
    /Windows NT/.test(s) ? 'Windows'
    : /Android/.test(s) ? 'Android'
    : /iPhone|iPad|iPod/.test(s) ? 'iOS'
    : /CrOS/.test(s) ? 'ChromeOS'
    : /Mac OS X|Macintosh/.test(s) ? 'macOS'
    : /Linux/.test(s) ? 'Linux'
    : 'Unknown';
  const type =
    /iPad|Tablet/.test(s) || (/Android/.test(s) && !/Mobile/.test(s)) ? 'tablet'
    : /Mobi|iPhone|iPod/.test(s) ? 'mobile'
    : os === 'Unknown' ? 'unknown'
    : 'desktop';
  return { browser, os, type };
}

/** Client IP as Express resolved it (honours `trust proxy`), without the IPv4-mapped prefix. */
export function clientIp(req) {
  const ip = req.ip || req.socket?.remoteAddress || null;
  return ip ? ip.replace(/^::ffff:/, '') : null;
}

/**
 * Records one sign-in attempt. Never throws: tracking must not block or break
 * sign-in, so a failure is logged and the login continues.
 */
export async function recordLoginAttempt(req, { user = null, identifier, result, method = 'password' }) {
  try {
    const userAgent = String(req.get('user-agent') || '').slice(0, 512) || null;
    const xff = req.get('x-forwarded-for');
    await LoginEvent.create({
      user: user?._id ?? null,
      email: user?.email ?? null,
      identifier: String(identifier ?? '').trim().toLowerCase().slice(0, 255) || '(empty)',
      success: result === 'success',
      result,
      method,
      ip: clientIp(req),
      forwardedFor: xff ? String(xff).slice(0, 200) : null,
      userAgent,
      device: parseUserAgent(userAgent ?? ''),
    });
  } catch (err) {
    console.error(`[login-tracking] Could not record ${result} attempt: ${err.message}`);
  }
}
