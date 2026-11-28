import { randomBytes, randomInt } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { ProjectMember } from '../models/project.js';
import { ApiError } from '../utils/ApiError.js';
import { sendInviteEmail } from './email.service.js';

/** Random temporary password that always satisfies the password policy. */
function temporaryPassword() {
  const letters = 'abcdefghjkmnpqrstuvwxyz';
  return `${randomBytes(9).toString('base64url')}${letters[randomInt(letters.length)]}${randomInt(10)}`;
}

/**
 * Inside a transaction: find or create the invitee's account (role must
 * match) and add them to the project. Returns { user, tempPassword|null }.
 * Supervisor/contractor accounts only come into existence this way.
 */
export async function upsertProjectInvitee({ project, inviter, fullName, email, phone, role, session }) {
  let user = await User.findOne({ email }).session(session);
  let tempPassword = null;

  if (user && user.role !== role) {
    throw ApiError.conflict(`This email already belongs to an account that is not a ${role} account`, [
      { field: 'email', message: 'Already registered with a different role' },
    ]);
  }

  if (!user) {
    tempPassword = temporaryPassword();
    [user] = await User.create(
      [
        {
          fullName,
          email,
          phone,
          role,
          passwordHash: await bcrypt.hash(tempPassword, 12),
          // The temporary password is only delivered to this inbox, so signing in proves ownership.
          emailVerifiedAt: new Date(),
          invitedBy: inviter._id,
        },
      ],
      { session },
    );
  }

  await ProjectMember.updateOne(
    { project: project._id, user: user._id },
    { $setOnInsert: { roleOnProject: role, addedBy: inviter._id } },
    { upsert: true, session },
  );

  return { user, tempPassword };
}

/** After the transaction commits: email the temporary password to new accounts. */
export async function deliverInvite({ user, tempPassword, project, inviter, role }) {
  if (!tempPassword) return;
  await sendInviteEmail(user.email, {
    inviterName: inviter.fullName,
    projectName: project.name,
    role,
    tempPassword,
    loginUrl: `${env.clientOrigins[0] ?? ''}/login`,
  });
}
