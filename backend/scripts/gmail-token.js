/**
 * One-time setup: let Sankalp send email from your Gmail account through the
 * Gmail API (HTTPS), which works on hosts that block SMTP such as Render free.
 *
 *   1. backend/.env needs GMAIL_CLIENT_ID and GMAIL_CLIENT_SECRET from an OAuth
 *      client of type "Desktop app" (Google Cloud > Google Auth Platform > Clients).
 *   2. npm run gmail:token
 *      A browser opens: sign in with the sender Gmail and allow
 *      "Send email on your behalf".
 *
 * Saves GMAIL_REFRESH_TOKEN (and GMAIL_USER) into backend/.env; never prints it.
 * Copy the same values into the Render environment.
 */
import 'dotenv/config';
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ENV_PATH = fileURLToPath(new URL('../.env', import.meta.url));
const SEND_SCOPE = 'https://www.googleapis.com/auth/gmail.send';
const clientId = process.env.GMAIL_CLIENT_ID?.trim();
const clientSecret = process.env.GMAIL_CLIENT_SECRET?.trim();

if (!clientId || !clientSecret) {
  console.error('Set GMAIL_CLIENT_ID and GMAIL_CLIENT_SECRET in backend/.env first');
  console.error('(Google Cloud Console > Google Auth Platform > Clients > Create client > Desktop app).');
  process.exit(1);
}

function openBrowser(url) {
  const [cmd, args] =
    process.platform === 'win32'
      ? ['rundll32', ['url.dll,FileProtocolHandler', url]]
      : process.platform === 'darwin'
        ? ['open', [url]]
        : ['xdg-open', [url]];
  try {
    spawn(cmd, args, { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
  } catch {
    /* the URL is printed as a fallback */
  }
}

function setEnvVar(text, key, value) {
  const line = `${key}=${value}`;
  const re = new RegExp(`^${key}=.*$`, 'm');
  return re.test(text) ? text.replace(re, line) : `${text.replace(/\s*$/, '')}\n${line}\n`;
}

const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// PKCE + state protect the one-time code on the loopback redirect.
const verifier = crypto.randomBytes(48).toString('base64url');
const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
const state = crypto.randomBytes(16).toString('hex');

const server = http.createServer();
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const redirectUri = `http://127.0.0.1:${server.address().port}`;

const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
  client_id: clientId,
  redirect_uri: redirectUri,
  response_type: 'code',
  scope: `${SEND_SCOPE} openid email`,
  access_type: 'offline',
  prompt: 'consent',
  code_challenge: challenge,
  code_challenge_method: 'S256',
  state,
  ...(process.env.GMAIL_USER ? { login_hint: process.env.GMAIL_USER } : {}),
})}`;

console.log('Opening Google sign-in in your browser. If nothing opens, paste this URL into a browser:\n');
console.log(`${authUrl}\n`);
console.log('Waiting for you to allow access (10 minutes max)...');
openBrowser(authUrl);

const timer = setTimeout(() => {
  console.error('Timed out waiting for Google. Run `npm run gmail:token` again.');
  process.exit(1);
}, 10 * 60_000);

let code;
try {
  code = await new Promise((resolve, reject) => {
    server.on('request', (req, res) => {
      const url = new URL(req.url, redirectUri);
      if (url.pathname !== '/') {
        res.writeHead(404).end();
        return;
      }
      const page = (title, message) => {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', Connection: 'close' });
        res.end(`<!doctype html><meta charset="utf-8"><title>${title}</title>
<body style="margin:0;height:100vh;display:grid;place-items:center;background:#0a0e1a;color:#e8e9ef;font-family:system-ui,Segoe UI,sans-serif">
<div style="max-width:460px;padding:24px;text-align:center"><h2 style="color:#f6c453">${title}</h2><p>${message}</p></div></body>`);
      };
      if (url.searchParams.get('state') !== state) {
        page('Something went wrong', 'This answer does not match the request. Run <code>npm run gmail:token</code> again.');
        reject(new Error('State mismatch - run the script again.'));
      } else if (url.searchParams.get('error')) {
        const why = url.searchParams.get('error');
        page('Access was not granted', `Google said: ${escapeHtml(why)}. Run <code>npm run gmail:token</code> again.`);
        reject(new Error(`Google returned "${why}".`));
      } else {
        page('Sankalp can now send email', 'You can close this tab and return to the terminal.');
        resolve(url.searchParams.get('code'));
      }
    });
  });
} catch (err) {
  console.error(`\n${err.message}`);
  process.exit(1);
} finally {
  clearTimeout(timer);
  server.closeAllConnections?.();
  server.close();
}

const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: redirectUri,
    grant_type: 'authorization_code',
    code_verifier: verifier,
  }),
});
const tokens = await tokenRes.json().catch(() => ({}));

if (!tokenRes.ok) {
  console.error(`\nGoogle refused the code exchange: ${tokens.error_description || tokens.error || tokenRes.status}`);
  process.exit(1);
}
if (!String(tokens.scope || '').split(' ').includes(SEND_SCOPE)) {
  console.error('\nThe "Send email on your behalf" permission was not granted (its checkbox must be ticked). Run the script again.');
  process.exit(1);
}
if (!tokens.refresh_token) {
  console.error('\nGoogle returned no refresh token. Remove "Sankalp" at https://myaccount.google.com/connections and run the script again.');
  process.exit(1);
}

let account = null;
try {
  account = JSON.parse(Buffer.from(tokens.id_token.split('.')[1], 'base64url').toString()).email ?? null;
} catch {
  /* email is informational only */
}

let text = readFileSync(ENV_PATH, 'utf8');
text = setEnvVar(text, 'GMAIL_REFRESH_TOKEN', tokens.refresh_token);
const currentUser = process.env.GMAIL_USER?.trim().toLowerCase();
if (account && account.toLowerCase() !== currentUser) {
  text = setEnvVar(text, 'GMAIL_USER', account);
  console.log(`\nGMAIL_USER set to ${account} (the account you just authorised - mail is sent from it).`);
}
writeFileSync(ENV_PATH, text);

console.log(`\nDone. Saved GMAIL_REFRESH_TOKEN for ${account ?? 'your account'} in backend/.env (not shown here).`);
console.log('Next: npm run email:test -- you@example.com');
process.exit(0);
