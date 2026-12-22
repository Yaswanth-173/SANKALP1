import mongoose from 'mongoose';

export const ROLES = Object.freeze(['customer', 'supervisor', 'contractor', 'supplier', 'admin']);

/**
 * Partners: supervisors, contractors and material suppliers. They apply, an
 * admin approves them, and approval issues a Sankalp ID (SV-0001, CT-0001,
 * MS-0001) that they sign in with instead of their email.
 */
export const PARTNER_ROLES = Object.freeze(['supervisor', 'contractor', 'supplier']);
export const PARTNER_PREFIX = Object.freeze({ supervisor: 'SV', contractor: 'CT', supplier: 'MS' });
export const PARTNER_ID_RE = /^(SV|CT|MS)-\d{4,}$/;
export const APPROVAL_STATUSES = Object.freeze(['pending', 'approved', 'rejected']);
export const isPartnerRole = (role) => PARTNER_ROLES.includes(role);

/** Contractors and supervisors can show photos of their past work on their profile. */
export const PORTFOLIO_ROLES = Object.freeze(['contractor', 'supervisor']);
export const PORTFOLIO_LIMIT = 12;
export const PORTFOLIO_CAPTION_MAX = 120;

export const THEMES = Object.freeze(['dark', 'light']);
export const LANGUAGES = Object.freeze(['en', 'hi', 'te']);

const preferencesSchema = new mongoose.Schema(
  {
    theme: { type: String, enum: THEMES, default: 'dark' },
    language: { type: String, enum: LANGUAGES, default: 'en' },
    emailNotifications: { type: Boolean, default: true },
  },
  { _id: false },
);

/** A photo of past work, uploaded by the contractor or supervisor themselves. */
const portfolioPhotoSchema = new mongoose.Schema({
  url: { type: String, required: true },
  caption: { type: String, trim: true, maxlength: PORTFOLIO_CAPTION_MAX, default: '' },
  addedAt: { type: Date, default: Date.now },
});

/** What a partner told us when applying. Shown to the admin and, once approved, to homeowners. */
const partnerProfileSchema = new mongoose.Schema(
  {
    city: { type: String, trim: true, maxlength: 80 },
    state: { type: String, trim: true, maxlength: 80 },
    experienceYears: { type: Number, min: 0, max: 80 },
    qualification: { type: String, trim: true, maxlength: 160 },
    trade: { type: String, trim: true, maxlength: 80 },
    companyName: { type: String, trim: true, maxlength: 160 },
    about: { type: String, trim: true, maxlength: 1000 },
    // Contractors and supervisors only: photos of past work (at most PORTFOLIO_LIMIT).
    portfolio: { type: [portfolioPhotoSchema], default: undefined },
    // Material suppliers only; becomes their Supplier listing on approval.
    business: {
      name: { type: String, trim: true, maxlength: 200 },
      gstNumber: { type: String, trim: true, uppercase: true, maxlength: 20 },
      supplierType: { type: String, trim: true, maxlength: 60 },
      address: { type: String, trim: true, maxlength: 240 },
      district: { type: String, trim: true, maxlength: 80 },
      pincode: { type: String, trim: true, maxlength: 6 },
      latitude: { type: Number, min: -90, max: 90 },
      longitude: { type: Number, min: -180, max: 180 },
      deliveryAvailable: { type: Boolean },
      deliveryRadiusKm: { type: Number, min: 0, max: 1000 },
    },
  },
  { _id: false },
);

const approvalSchema = new mongoose.Schema(
  {
    status: { type: String, enum: APPROVAL_STATUSES, default: 'pending' },
    submittedAt: { type: Date },
    reviewedAt: { type: Date, default: null },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    // Reason given to the applicant when rejected.
    note: { type: String, trim: true, maxlength: 500, default: null },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    username: { type: String, trim: true, lowercase: true, match: /^[a-z0-9_]{3,30}$/ },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 255,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    phone: { type: String, trim: true, maxlength: 20 },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: 'customer' },
    emailVerifiedAt: { type: Date, default: null },
    location: { type: String, trim: true, maxlength: 80 },
    avatarUrl: { type: String, trim: true },
    preferences: { type: preferencesSchema, default: () => ({}) },
    // Bumped on password reset/change; any JWT carrying an older version is rejected.
    tokenVersion: { type: Number, default: 0, select: false },
    isActive: { type: Boolean, default: true },
    invitedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    lastLoginAt: { type: Date },
    // Successful sign-ins; incremented atomically on each login.
    loginCount: { type: Number, default: 0, min: 0 },
    // Partners only. partnerId is issued on approval and is their sign-in name.
    partnerId: { type: String, trim: true, uppercase: true, match: PARTNER_ID_RE },
    approval: { type: approvalSchema, default: undefined },
    partnerProfile: { type: partnerProfileSchema, default: undefined },
  },
  { timestamps: true },
);

userSchema.index({ email: 1 }, { unique: true });
userSchema.index(
  { username: 1 },
  { unique: true, partialFilterExpression: { username: { $type: 'string' } } },
);
userSchema.index({ role: 1, createdAt: -1 });
userSchema.index({ partnerId: 1 }, { unique: true, partialFilterExpression: { partnerId: { $type: 'string' } } });
userSchema.index({ 'approval.status': 1, role: 1, createdAt: -1 });

/** Shape returned to the client - never includes hashes or token versions. */
userSchema.methods.toPublic = function toPublic() {
  return {
    id: this._id.toString(),
    fullName: this.fullName,
    username: this.username ?? null,
    email: this.email,
    phone: this.phone ?? null,
    role: this.role,
    partnerId: this.partnerId ?? null,
    approvalStatus: this.approval?.status ?? null,
    location: this.location ?? null,
    avatarUrl: this.avatarUrl ?? null,
    emailVerified: Boolean(this.emailVerifiedAt),
    preferences: {
      theme: this.preferences?.theme ?? 'dark',
      language: this.preferences?.language ?? 'en',
      emailNotifications: this.preferences?.emailNotifications ?? true,
    },
    createdAt: this.createdAt,
  };
};

export const User = mongoose.model('User', userSchema);
