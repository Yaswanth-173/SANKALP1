import mongoose from 'mongoose';

export const ROLES = Object.freeze(['customer', 'supervisor', 'contractor', 'admin']);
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
  },
  { timestamps: true },
);

userSchema.index({ email: 1 }, { unique: true });
userSchema.index(
  { username: 1 },
  { unique: true, partialFilterExpression: { username: { $type: 'string' } } },
);
userSchema.index({ role: 1, createdAt: -1 });

/** Shape returned to the client - never includes hashes or token versions. */
userSchema.methods.toPublic = function toPublic() {
  return {
    id: this._id.toString(),
    fullName: this.fullName,
    username: this.username ?? null,
    email: this.email,
    phone: this.phone ?? null,
    role: this.role,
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
