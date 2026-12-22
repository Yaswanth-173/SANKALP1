import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

/**
 * Contractor directory. A company and member are created when the Sankalp
 * team approves a contractor's application (partner.service.js). isSample
 * marks rows from an old demonstration import; they are never shown.
 */
const companySchema = new mongoose.Schema(
  {
    code: { type: String, required: true, trim: true, maxlength: 20 },
    name: { type: String, required: true, trim: true, maxlength: 160 },
    category: { type: String, required: true, trim: true, maxlength: 80 },
    teamSize: { type: Number, min: 0, default: 0 },
    isSample: { type: Boolean, default: false },
  },
  { timestamps: true },
);
companySchema.index({ code: 1 }, { unique: true });
companySchema.index({ name: 1 });
export const ContractorCompany = mongoose.model('ContractorCompany', companySchema);

export const AVAILABILITY = Object.freeze(['Available', 'Busy', 'Unavailable']);

const memberSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, trim: true, maxlength: 20 },
    company: { type: ObjectId, ref: 'ContractorCompany', required: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    role: { type: String, required: true, trim: true, maxlength: 80 },
    experienceYears: { type: Number, min: 0, max: 80, default: 0 },
    // Only ever set from real reviews; sample rows stay null ("No ratings yet").
    rating: { type: Number, min: 1, max: 5, default: null },
    availability: { type: String, enum: AVAILABILITY, default: 'Available' },
    email: { type: String, trim: true, lowercase: true, maxlength: 255 },
    phone: { type: String, trim: true, maxlength: 20 },
    // Set once a customer invites this person and a contractor login exists.
    user: { type: ObjectId, ref: 'User', default: null },
    isSample: { type: Boolean, default: false },
  },
  { timestamps: true },
);
memberSchema.index({ code: 1 }, { unique: true });
memberSchema.index({ company: 1, name: 1 });
memberSchema.index({ user: 1 }, { sparse: true });
memberSchema.methods.toPublic = function toPublic() {
  return {
    id: this._id.toString(),
    name: this.name,
    role: this.role,
    experienceYears: this.experienceYears,
    rating: this.rating ?? null,
    availability: this.availability,
  };
};
export const ContractorMember = mongoose.model('ContractorMember', memberSchema);
