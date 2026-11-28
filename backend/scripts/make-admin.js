/**
 * Promote an existing, email-verified account to the admin role.
 *   npm run make-admin -- someone@example.com
 *
 * There is deliberately no API or sign-up path that creates admins.
 */
import { connectDB, disconnectDB } from '../src/config/db.js';
import { User } from '../src/models/User.js';

const email = String(process.argv[2] || '').trim().toLowerCase();

async function main() {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.error('Usage: npm run make-admin -- <email of an existing verified account>');
    process.exitCode = 1;
    return;
  }
  await connectDB();
  const user = await User.findOne({ email }).select('+tokenVersion');
  if (!user) throw new Error(`No account found for ${email}. Sign up first, verify the email, then re-run.`);
  if (!user.emailVerifiedAt) throw new Error(`${email} hasn't verified their email yet.`);
  if (user.role === 'admin') {
    console.log(`${email} is already an admin.`);
    return;
  }
  const previous = user.role;
  user.role = 'admin';
  // Sign out existing sessions so the new role takes effect on next sign-in.
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  await user.save();
  console.log(`${email}: ${previous} -> admin. Sign in again to open the admin console at /admin.`);
}

main()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => disconnectDB());
