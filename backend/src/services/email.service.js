import nodemailer from 'nodemailer';
import MailComposer from 'nodemailer/lib/mail-composer';
import { Resend } from 'resend';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const resend = env.emailProvider === 'resend' ? new Resend(env.RESEND_API_KEY) : null;
const gmail =
  env.emailProvider === 'gmail'
    ? nodemailer.createTransport({
        // Port 587 + STARTTLS rather than nodemailer's `service: 'gmail'` (port 465):
        // some networks silently drop 465 while 587 works everywhere Gmail does.
        host: 'smtp.gmail.com',
        port: 587,
        secure: false,
        requireTLS: true,
        auth: { user: env.GMAIL_USER, pass: env.GMAIL_APP_PASSWORD },
        connectionTimeout: 15_000,
        greetingTimeout: 15_000,
        socketTimeout: 30_000,
      })
    : null;
// Gmail always sends as the signed-in account; EMAIL_FROM can only change the display name.
const gmailFrom = () => `"Sankalp" <${env.GMAIL_USER}>`;

/* ---------- Gmail API (HTTPS, port 443) ---------- */
const GMAIL_SEND_SCOPE = 'https://www.googleapis.com/auth/gmail.send';
let gmailToken = { value: null, expiresAt: 0 };

/** Short-lived access token from the stored refresh token, cached until 1 minute before expiry. */
async function gmailAccessToken({ force = false } = {}) {
  if (!force && gmailToken.value && Date.now() < gmailToken.expiresAt - 60_000) return gmailToken;
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env.GMAIL_CLIENT_ID,
      client_secret: env.GMAIL_CLIENT_SECRET,
      refresh_token: env.GMAIL_REFRESH_TOKEN,
      grant_type: 'refresh_token',
    }),
    signal: AbortSignal.timeout(15_000),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      body.error === 'invalid_grant'
        ? 'Google rejected GMAIL_REFRESH_TOKEN (revoked, expired because the OAuth app is still in "Testing", or issued for another client) - run `npm run gmail:token` again'
        : body.error === 'invalid_client'
          ? 'Google rejected GMAIL_CLIENT_ID / GMAIL_CLIENT_SECRET - copy them again from the OAuth client'
          : `Google token endpoint: ${body.error_description || body.error || `HTTP ${res.status}`}`,
    );
  }
  gmailToken = { value: body.access_token, expiresAt: Date.now() + body.expires_in * 1000, scope: body.scope ?? '' };
  return gmailToken;
}

async function sendViaGmailApi({ to, subject, html, text }) {
  const mime = await new MailComposer({ from: gmailFrom(), to, subject, html, text }).compile().build();
  const post = async (token) =>
    fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ raw: mime.toString('base64url') }),
      signal: AbortSignal.timeout(20_000),
    });
  let res = await post((await gmailAccessToken()).value);
  if (res.status === 401) res = await post((await gmailAccessToken({ force: true })).value);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Gmail API ${res.status}: ${body.error?.message || 'send failed'}`);
  return body.id;
}

/** Startup check: confirms the provider accepts our credentials (never throws). */
export async function verifyEmailTransport() {
  if (!env.emailProvider) return { ok: false, provider: null, reason: 'not configured' };
  if (env.emailProvider === 'resend') return { ok: true, provider: 'resend' };
  if (env.emailProvider === 'gmail-api') {
    try {
      const { scope } = await gmailAccessToken({ force: true });
      if (scope && !scope.split(' ').includes(GMAIL_SEND_SCOPE)) {
        return { ok: false, provider: 'gmail-api', reason: 'the refresh token lacks the gmail.send permission - run `npm run gmail:token` again' };
      }
      return { ok: true, provider: 'gmail-api' };
    } catch (err) {
      return { ok: false, provider: 'gmail-api', reason: err.message };
    }
  }
  try {
    await gmail.verify();
    return { ok: true, provider: 'gmail' };
  } catch (err) {
    const reason = /Invalid login|BadCredentials|535/i.test(err.message)
      ? 'Gmail rejected the login - check GMAIL_USER and that GMAIL_APP_PASSWORD is an App Password (2-Step Verification must be on)'
      : err.message;
    return { ok: false, provider: 'gmail', reason };
  }
}

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Branded, table-based HTML that renders in Gmail/Outlook/Apple Mail. */
function layout({ preheader, heading, body, code, footnote }) {
  return `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(heading)}</title></head>
<body style="margin:0;padding:0;background:#f4f2ee;font-family:Inter,Segoe UI,Arial,sans-serif;color:#14182a;">
<span style="display:none;max-height:0;overflow:hidden;">${escapeHtml(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f2ee;padding:32px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e4ddcf;">
<tr><td style="background:#0a0e1a;padding:22px 28px;">
<span style="font-family:Poppins,Segoe UI,Arial,sans-serif;font-size:20px;font-weight:700;color:#f6c453;letter-spacing:.5px;">SANKALP</span>
<span style="display:block;font-size:12px;color:#c9cbd6;margin-top:2px;">Build Smarter, Live Better.</span>
</td></tr>
<tr><td style="padding:30px 28px 8px;">
<h1 style="margin:0 0 12px;font-size:20px;font-family:Poppins,Segoe UI,Arial,sans-serif;">${escapeHtml(heading)}</h1>
<p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#3a3f55;">${body}</p>
${code ? `<div style="margin:0 0 20px;padding:16px;border-radius:12px;background:#fbf3df;border:1px solid #f8d179;text-align:center;">
<span style="font-family:Consolas,Menlo,monospace;font-size:32px;font-weight:700;letter-spacing:10px;color:#14182a;">${escapeHtml(code)}</span></div>` : ''}
<p style="margin:0 0 24px;font-size:13px;line-height:1.6;color:#6b7086;">${footnote}</p>
</td></tr>
<tr><td style="padding:16px 28px;background:#faf8f4;border-top:1px solid #efe9dd;font-size:12px;color:#8a8ea3;">
You received this email because of activity on your Sankalp account. If this wasn't you, you can safely ignore it.
</td></tr>
</table></td></tr></table></body></html>`;
}

async function sendViaProvider({ to, subject, html, text }) {
  if (env.emailProvider === 'resend') {
    const { data, error } = await resend.emails.send({ from: env.EMAIL_FROM, to, subject, html, text });
    if (error) throw new Error(error.message ?? String(error));
    return data?.id;
  }
  if (env.emailProvider === 'gmail-api') return sendViaGmailApi({ to, subject, html, text });
  const info = await gmail.sendMail({ from: gmailFrom(), to, subject, html, text });
  return info.messageId;
}

async function deliver({ to, subject, html, text, devLog }) {
  if (!env.emailProvider) {
    if (env.isProd) {
      throw new ApiError(503, 'Email delivery is not configured. Please contact support.');
    }
    // Development only: no provider configured, so surface the message locally.
    console.info(`\n[email:dev] To: ${to}\n[email:dev] Subject: ${subject}\n[email:dev] ${devLog}\n`);
    return { delivered: false, dev: true };
  }

  try {
    const id = await sendViaProvider({ to, subject, html, text });
    console.info(`[email] Sent "${subject.replace(/\d{6}/g, '******')}" to ${to} via ${env.emailProvider}`);
    return { delivered: true, id };
  } catch (err) {
    console.error(`[email] ${env.emailProvider} could not send to ${to}: ${err.message}`);
    if (!env.isProd) {
      // Keep local development unblocked, but say so loudly.
      console.info(`[email:dev] Delivery failed - ${devLog}`);
      return { delivered: false, dev: true };
    }
    throw new ApiError(502, 'We could not send the email right now. Please try again shortly.');
  }
}

/** Used by `npm run email:test`. */
export function sendTestEmail(to) {
  return deliver({
    to,
    subject: 'Sankalp email test',
    text: 'If you can read this, Sankalp can send email (verification codes, password resets and application updates).',
    html: layout({
      preheader: 'Sankalp can send email',
      heading: 'Email is working',
      body: 'If you can read this, Sankalp can deliver verification codes, password-reset codes and application updates.',
      footnote: `Sent via ${env.emailProvider ?? 'no provider'} at ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST.`,
    }),
    devLog: `Test email for ${to} (no provider configured)`,
  });
}

export function sendVerificationOtp(to, code, minutes) {
  return deliver({
    to,
    subject: `${code} is your Sankalp verification code`,
    text: `Your Sankalp verification code is ${code}. It expires in ${minutes} minutes.`,
    html: layout({
      preheader: `Your verification code is ${code}`,
      heading: 'Verify your email',
      body: 'Welcome to Sankalp! Enter this code to verify your email address and activate your account.',
      code,
      footnote: `This code expires in ${minutes} minutes. Never share it with anyone - Sankalp staff will never ask for it.`,
    }),
    devLog: `Verification OTP for ${to}: ${code}`,
  });
}

export function sendPasswordResetOtp(to, code, minutes) {
  return deliver({
    to,
    subject: `${code} is your Sankalp password reset code`,
    text: `Your Sankalp password reset code is ${code}. It expires in ${minutes} minutes.`,
    html: layout({
      preheader: `Your password reset code is ${code}`,
      heading: 'Reset your password',
      body: 'We received a request to reset your Sankalp password. Enter this code to choose a new one.',
      code,
      footnote: `This code expires in ${minutes} minutes. If you didn't request a reset, your password is unchanged and you can ignore this email.`,
    }),
    devLog: `Password reset OTP for ${to}: ${code}`,
  });
}

/* ---------------- Partner applications ---------------- */

const PARTNER_LABEL = { supervisor: 'supervisor', contractor: 'contractor', supplier: 'material supplier' };
const PARTNER_TAB = { supervisor: 'Supervisor', contractor: 'Contractor', supplier: 'Material supplier' };
const link = (url) => `<a href="${escapeHtml(url)}" style="color:#c8941a;">${escapeHtml(url)}</a>`;

/** To the admins, once an applicant has verified their email. */
export function sendApplicationAlert(to, { applicantName, role, reviewUrl }) {
  const label = PARTNER_LABEL[role];
  return deliver({
    to,
    subject: `New ${label} application: ${applicantName}`,
    text: `${applicantName} applied to join Sankalp as a ${label}. Review it at ${reviewUrl}`,
    html: layout({
      preheader: `${applicantName} applied as a ${label}`,
      heading: 'New application to review',
      body: `<strong>${escapeHtml(applicantName)}</strong> applied to join Sankalp as a <strong>${label}</strong> and verified their email. Approve or reject it at ${link(reviewUrl)}.`,
      footnote: 'You are receiving this because you are a Sankalp admin.',
    }),
    devLog: `Application alert: ${applicantName} (${label}) -> ${reviewUrl}`,
  });
}

export function sendApplicationApproved(to, { fullName, role, partnerId, loginUrl }) {
  const label = PARTNER_LABEL[role];
  return deliver({
    to,
    subject: `You're approved - your Sankalp ID is ${partnerId}`,
    text: `Hi ${fullName}, your application to join Sankalp as a ${label} was approved. Your Sankalp ID is ${partnerId}. Sign in at ${loginUrl}: choose the "${PARTNER_TAB[role]}" tab and use this ID with the password you chose.`,
    html: layout({
      preheader: `Your Sankalp ID is ${partnerId}`,
      heading: 'Your application is approved',
      body: `Hi ${escapeHtml(fullName)}, welcome to Sankalp! You're approved as a <strong>${label}</strong>. Sign in at ${link(loginUrl)}: choose the <strong>${PARTNER_TAB[role]}</strong> tab and enter the Sankalp ID below with the password you chose when applying.`,
      code: partnerId,
      footnote: 'Keep this ID: it is your sign-in name. Forgot your password? Use "Forgot password" on the same tab and we will email you a code.',
    }),
    devLog: `Approved ${to} as ${label}: Sankalp ID ${partnerId}`,
  });
}

export function sendApplicationRejected(to, { fullName, role, reason, applyUrl }) {
  const label = PARTNER_LABEL[role];
  return deliver({
    to,
    subject: 'Update on your Sankalp application',
    text: `Hi ${fullName}, your application to join Sankalp as a ${label} was not approved. Reason: ${reason}. You can apply again at ${applyUrl}.`,
    html: layout({
      preheader: 'Your application was not approved',
      heading: 'Your application was not approved',
      body: `Hi ${escapeHtml(fullName)}, thank you for applying to join Sankalp as a ${label}. The admin did not approve it this time.<br><br><strong>Reason:</strong> ${escapeHtml(reason)}`,
      footnote: `If you can fix this, you're welcome to apply again at ${link(applyUrl)}.`,
    }),
    devLog: `Rejected ${to} (${label}): ${reason}`,
  });
}

/** To a material supplier when a homeowner places an order request with them. */
export function sendNewOrderToSupplier(to, { businessName, customerName, displayId, itemCount, totalAmount, ordersUrl }) {
  const total = `₹${Number(totalAmount).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
  return deliver({
    to,
    subject: `New order ${displayId} from ${customerName}`,
    text: `${customerName} placed order ${displayId} with ${businessName}: ${itemCount} item(s), ${total}. Confirm it at ${ordersUrl}`,
    html: layout({
      preheader: `${customerName} placed an order (${total})`,
      heading: `New order ${escapeHtml(displayId)}`,
      body: `<strong>${escapeHtml(customerName)}</strong> placed an order with <strong>${escapeHtml(businessName)}</strong>: ${itemCount} item(s), ${total}. The delivery address and their phone number are in your portal. Confirm or cancel it at ${link(ordersUrl)}.`,
      footnote: 'No payment is taken through Sankalp: arrange payment and delivery directly with the customer.',
    }),
    devLog: `New order ${displayId} for ${businessName} from ${customerName} (${total})`,
  });
}

/** To a material supplier when the homeowner cancels an order before it was confirmed. */
export function sendOrderCancelledToSupplier(to, { businessName, customerName, displayId, ordersUrl }) {
  return deliver({
    to,
    subject: `Order ${displayId} was cancelled by ${customerName}`,
    text: `${customerName} cancelled order ${displayId} with ${businessName} before it was confirmed. Please don't send it. Any stock you track was put back. See your orders at ${ordersUrl}`,
    html: layout({
      preheader: `${customerName} cancelled order ${displayId}`,
      heading: `Order ${escapeHtml(displayId)} cancelled`,
      body: `<strong>${escapeHtml(customerName)}</strong> cancelled order ${escapeHtml(displayId)} with <strong>${escapeHtml(businessName)}</strong> before it was confirmed, so please don't send it. Any stock you track in Sankalp was put back. Your orders: ${link(ordersUrl)}.`,
      footnote: 'You can turn these emails off in Sankalp under Settings → Notifications → Email updates.',
    }),
    devLog: `Order ${displayId} for ${businessName} cancelled by ${customerName}`,
  });
}

/** To a supervisor/contractor a homeowner has just added to a project. */
export function sendAddedToProject(to, { fullName, role, partnerId, ownerName, projectName, loginUrl }) {
  return deliver({
    to,
    subject: `You've been added to "${projectName}" on Sankalp`,
    text: `Hi ${fullName}, ${ownerName} added you as the ${role} on "${projectName}". Sign in at ${loginUrl} with your Sankalp ID ${partnerId} to see it.`,
    html: layout({
      preheader: `${ownerName} added you to ${projectName}`,
      heading: `You're on ${escapeHtml(projectName)}`,
      body: `Hi ${escapeHtml(fullName)}, <strong>${escapeHtml(ownerName)}</strong> added you as the <strong>${role}</strong> on this project. Sign in at ${link(loginUrl)} with your Sankalp ID <strong>${escapeHtml(partnerId)}</strong> to see it.`,
      footnote: 'If you think this was a mistake, reply to this email.',
    }),
    devLog: `Added ${partnerId} to "${projectName}" by ${ownerName}`,
  });
}
