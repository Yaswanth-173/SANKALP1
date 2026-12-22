import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;
const owner = { type: ObjectId, ref: 'User', required: true, index: true };

/* ---------------- Notes ---------------- */
export const NOTE_COLORS = Object.freeze(['gold', 'blue', 'teal', 'rose', 'violet']);

const noteSchema = new mongoose.Schema(
  {
    user: owner,
    title: { type: String, trim: true, maxlength: 160 },
    content: { type: String, required: true, trim: true, maxlength: 5000 },
    color: { type: String, enum: NOTE_COLORS, default: 'gold' },
  },
  { timestamps: true },
);
noteSchema.index({ user: 1, updatedAt: -1 });
noteSchema.methods.toPublic = function toPublic() {
  return {
    id: this._id.toString(),
    title: this.title ?? null,
    content: this.content,
    color: this.color,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};
export const Note = mongoose.model('Note', noteSchema);

/* ---------------- Calendar ---------------- */
export const EVENT_TYPES = Object.freeze(['site_visit', 'delivery', 'milestone', 'other']);

const calendarEventSchema = new mongoose.Schema(
  {
    user: owner,
    title: { type: String, required: true, trim: true, maxlength: 160 },
    notes: { type: String, trim: true, maxlength: 1000 },
    // Calendar day as 'YYYY-MM-DD' - a date, not an instant, so no timezone drift.
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    type: { type: String, enum: EVENT_TYPES, default: 'other' },
    // Set on the delivery entry a material order adds, so cancelling the
    // order can mark it. Entries people add themselves have none.
    order: { type: ObjectId, ref: 'Order', default: undefined },
  },
  { timestamps: true },
);
calendarEventSchema.index({ user: 1, date: 1 });
calendarEventSchema.methods.toPublic = function toPublic() {
  return {
    id: this._id.toString(),
    title: this.title,
    notes: this.notes ?? null,
    date: this.date,
    type: this.type,
    createdAt: this.createdAt,
  };
};
export const CalendarEvent = mongoose.model('CalendarEvent', calendarEventSchema);

/* ---------------- Deals / contacts and their message log ---------------- */
export const CONTACT_ROLES = Object.freeze(['contractor', 'supervisor', 'worker', 'material_shop']);

const contactSchema = new mongoose.Schema(
  {
    user: owner,
    name: { type: String, required: true, trim: true, maxlength: 120 },
    role: { type: String, enum: CONTACT_ROLES, required: true },
    phone: { type: String, trim: true, maxlength: 20 },
    dealNote: { type: String, trim: true, maxlength: 300 },
    lastMessageAt: { type: Date },
    lastMessagePreview: { type: String, maxlength: 120 },
  },
  { timestamps: true },
);
contactSchema.index({ user: 1, createdAt: -1 });
contactSchema.methods.toPublic = function toPublic() {
  return {
    id: this._id.toString(),
    name: this.name,
    role: this.role,
    phone: this.phone ?? null,
    dealNote: this.dealNote ?? null,
    createdAt: this.createdAt,
    lastMessageAt: this.lastMessageAt ?? null,
    lastMessagePreview: this.lastMessagePreview ?? null,
  };
};
export const Contact = mongoose.model('Contact', contactSchema);

const messageSchema = new mongoose.Schema(
  {
    contact: { type: ObjectId, ref: 'Contact', required: true },
    user: owner,
    sender: { type: String, enum: ['customer', 'contact'], default: 'customer' },
    content: { type: String, required: true, trim: true, maxlength: 2000 },
  },
  { timestamps: true },
);
messageSchema.index({ contact: 1, createdAt: 1 });
messageSchema.methods.toPublic = function toPublic() {
  return {
    id: this._id.toString(),
    contactId: this.contact.toString(),
    sender: this.sender,
    content: this.content,
    createdAt: this.createdAt,
  };
};
export const Message = mongoose.model('Message', messageSchema);
