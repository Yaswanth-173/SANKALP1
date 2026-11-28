/**
 * Send one real test email through the configured provider.
 *   npm run email:test -- you@example.com
 */
import { env } from '../src/config/env.js';
import { sendTestEmail, verifyEmailTransport } from '../src/services/email.service.js';

const to = String(process.argv[2] || '').trim();

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
  console.error('Usage: npm run email:test -- <recipient email>');
  process.exit(1);
}

const check = await verifyEmailTransport();
if (!check.provider) {
  console.error('No email provider configured. In backend/.env set GMAIL_USER plus either the Gmail API values');
  console.error('(GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN) or GMAIL_APP_PASSWORD - or RESEND_API_KEY + EMAIL_FROM.');
  process.exit(1);
}
if (!check.ok) {
  console.error(`Email provider "${check.provider}" failed its login check: ${check.reason}`);
  process.exit(1);
}

console.log(`Provider ${env.emailProvider} accepted the credentials. Sending a test email to ${to} ...`);
const result = await sendTestEmail(to);
if (result.delivered) {
  console.log('Sent. Check the inbox (and the Spam folder the first time).');
} else {
  console.error('The provider did not accept the message - see the error above.');
  process.exitCode = 1;
}
