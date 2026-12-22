import mongoose from 'mongoose';

/**
 * A photo someone uploaded for their own account rather than for a project:
 * their profile photo, or a work photo on a contractor's or supervisor's
 * profile. The image lives on Cloudinary; this record is how we find it
 * again to delete it there once the account no longer shows it (and to
 * retry if Cloudinary can't be reached at that moment).
 */
export const USER_FILE_KINDS = Object.freeze(['avatar', 'portfolio']);

const userFileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    kind: { type: String, enum: USER_FILE_KINDS, required: true },
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    resourceType: { type: String, enum: ['image'], default: 'image' },
    // Set when the account stopped using the file; the record goes once Cloudinary confirms the delete.
    releasedAt: { type: Date },
  },
  { timestamps: true },
);

userFileSchema.index({ user: 1, url: 1 });
userFileSchema.index({ releasedAt: 1 }, { partialFilterExpression: { releasedAt: { $exists: true } } });
userFileSchema.index({ createdAt: 1 });

export const UserFile = mongoose.model('UserFile', userFileSchema);
