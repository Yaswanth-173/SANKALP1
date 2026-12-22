import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { ContractorCompany, ContractorMember } from '../models/contractor.js';
import { Supplier, SupplierVerification } from '../models/marketplace.js';
import { nextSeq } from '../models/project.js';
import { PARTNER_PREFIX, PARTNER_ROLES, User } from '../models/User.js';
import { photosOf } from './userFiles.js';
import { ApiError } from '../utils/ApiError.js';
import {
  sendApplicationAlert,
  sendApplicationApproved,
  sendApplicationRejected,
} from './email.service.js';
import { notify, wantsEmail } from './notify.js';

/** Absolute link into the frontend (the first CLIENT_URL origin). */
export const appUrl = (path) => `${env.clientOrigins[0] ?? ''}${path}`;
export const loginUrlFor = (role) => appUrl(`/login?as=${role}`);

/** SV-0001, CT-0001, MS-0001 ... one running number per partner type. */
async function issuePartnerId(role, session) {
  const prefix = PARTNER_PREFIX[role];
  const seq = await nextSeq(`partner:${prefix}`, session);
  return `${prefix}-${String(seq).padStart(4, '0')}`;
}

async function withTransaction(fn) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

/** Email delivery must never undo an approval or block a request; log and carry on. */
async function bestEffort(label, send) {
  try {
    await send();
  } catch (err) {
    console.error(`[partners] ${label} email failed: ${err.message}`);
  }
}

/**
 * Tell every active admin that an application is waiting (after the applicant
 * verified their email): in the app, and by email unless they turned it off.
 */
export async function notifyAdminsOfApplication(user) {
  const admins = await User.find({ role: 'admin', isActive: true }, { email: 1, role: 1, preferences: 1, emailVerifiedAt: 1 }).lean();
  await notify(admins, { type: 'application_received', data: { actorName: user.fullName, role: user.role }, link: '/admin/applications' });
  for (const admin of admins) {
    if (!admin.emailVerifiedAt || !wantsEmail(admin)) continue;
    await bestEffort('admin alert', () =>
      sendApplicationAlert(admin.email, { applicantName: user.fullName, role: user.role, reviewUrl: appUrl('/admin/applications') }),
    );
  }
}

/**
 * Approve a pending, email-verified application: issue the Sankalp ID and
 * create what the partner needs to work - a contractor directory entry (so
 * homeowners can assign them tasks) or a supplier listing. One transaction.
 */
export async function approveApplication(userId, admin) {
  const user = await withTransaction(async (session) => {
    const applicant = await User.findOne({
      _id: userId,
      role: { $in: PARTNER_ROLES },
      'approval.status': 'pending',
      emailVerifiedAt: { $ne: null },
    }).session(session);
    if (!applicant) throw ApiError.notFound('No pending application with a verified email was found');

    const partnerId = await issuePartnerId(applicant.role, session);
    const profile = applicant.partnerProfile ?? {};
    applicant.partnerId = partnerId;
    applicant.approval.status = 'approved';
    applicant.approval.reviewedAt = new Date();
    applicant.approval.reviewedBy = admin._id;
    applicant.approval.note = null;
    await applicant.save({ session });

    if (applicant.role === 'contractor') {
      const [company] = await ContractorCompany.create(
        [{ code: partnerId, name: profile.companyName || applicant.fullName, category: profile.trade || 'Other', teamSize: 1 }],
        { session },
      );
      await ContractorMember.create(
        [
          {
            code: partnerId,
            company: company._id,
            name: applicant.fullName,
            role: profile.trade || 'Contractor',
            experienceYears: profile.experienceYears ?? 0,
            email: applicant.email,
            phone: applicant.phone,
            user: applicant._id,
          },
        ],
        { session },
      );
    }

    if (applicant.role === 'supplier') {
      const b = profile.business ?? {};
      const [supplier] = await Supplier.create(
        [
          {
            user: applicant._id,
            businessName: b.name,
            ownerName: applicant.fullName,
            phone: applicant.phone,
            whatsapp: applicant.phone,
            email: applicant.email,
            gstNumber: b.gstNumber,
            description: profile.about,
            supplierType: b.supplierType,
            deliveryAvailable: Boolean(b.deliveryAvailable),
            deliveryRadiusKm: b.deliveryRadiusKm ?? null,
            source: 'registration',
            // Same meaning as before: an admin reviewed and approved this business.
            verificationStatus: 'verified',
            location: {
              address: b.address,
              state: profile.state,
              district: b.district,
              city: profile.city,
              pincode: b.pincode,
              geo: { type: 'Point', coordinates: [b.longitude, b.latitude] },
            },
          },
        ],
        { session },
      );
      await SupplierVerification.create(
        [{ supplier: supplier._id, reviewedBy: admin._id, status: 'approved', notes: `Application approved as ${partnerId}` }],
        { session },
      );
    }
    return applicant;
  });

  await bestEffort('approval', () =>
    sendApplicationApproved(user.email, {
      fullName: user.fullName,
      role: user.role,
      partnerId: user.partnerId,
      loginUrl: loginUrlFor(user.role),
    }),
  );
  return user;
}

export async function rejectApplication(userId, admin, reason) {
  const user = await User.findOneAndUpdate(
    { _id: userId, role: { $in: PARTNER_ROLES }, 'approval.status': 'pending' },
    { $set: { 'approval.status': 'rejected', 'approval.reviewedAt': new Date(), 'approval.reviewedBy': admin._id, 'approval.note': reason } },
    { returnDocument: 'after' },
  );
  if (!user) throw ApiError.notFound('No pending application was found');

  await bestEffort('rejection', () =>
    sendApplicationRejected(user.email, { fullName: user.fullName, role: user.role, reason, applyUrl: appUrl('/apply') }),
  );
  return user;
}

/** What the admin sees for one application. */
export function applicationView(user) {
  const p = user.partnerProfile ?? {};
  return {
    id: user._id.toString(),
    type: user.role,
    status: user.approval?.status ?? null,
    partnerId: user.partnerId ?? null,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone ?? null,
    emailVerified: Boolean(user.emailVerifiedAt),
    isActive: user.isActive,
    submittedAt: user.approval?.submittedAt ?? user.createdAt,
    reviewedAt: user.approval?.reviewedAt ?? null,
    note: user.approval?.note ?? null,
    avatarUrl: user.avatarUrl ?? null,
    photos: photosOf(user),
    profile: {
      city: p.city ?? null,
      state: p.state ?? null,
      experienceYears: p.experienceYears ?? null,
      qualification: p.qualification ?? null,
      trade: p.trade ?? null,
      companyName: p.companyName ?? null,
      about: p.about ?? null,
      business: p.business?.name
        ? {
            name: p.business.name,
            gstNumber: p.business.gstNumber ?? null,
            supplierType: p.business.supplierType ?? null,
            address: p.business.address ?? null,
            district: p.business.district ?? null,
            pincode: p.business.pincode ?? null,
            latitude: p.business.latitude ?? null,
            longitude: p.business.longitude ?? null,
            deliveryAvailable: Boolean(p.business.deliveryAvailable),
            deliveryRadiusKm: p.business.deliveryRadiusKm ?? null,
          }
        : null,
    },
  };
}

/** What homeowners see in the directory of approved partners (no email or phone). */
export function partnerCard(user, extra = {}) {
  const p = user.partnerProfile ?? {};
  return {
    id: user._id.toString(),
    partnerId: user.partnerId,
    type: user.role,
    fullName: user.fullName,
    city: p.city ?? null,
    state: p.state ?? null,
    experienceYears: p.experienceYears ?? null,
    qualification: p.qualification ?? null,
    trade: p.trade ?? null,
    companyName: p.companyName ?? null,
    about: p.about ?? null,
    avatarUrl: user.avatarUrl ?? null,
    // Photos of past work the partner uploaded themselves (not checked by Sankalp).
    photos: photosOf(user),
    approvedAt: user.approval?.reviewedAt ?? null,
    ...extra,
  };
}
