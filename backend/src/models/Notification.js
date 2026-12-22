import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

/**
 * In-app notifications: one row per person per event, created after a real
 * action by someone else (never sample or invented events). The app builds the
 * sentence from `type` + `data`, so wording and translations live in one place.
 * Rows are removed automatically 180 days after they were created.
 */
export const NOTIFICATION_TYPES = Object.freeze([
  'project_added', // you were added to a project
  'project_removed', // you were removed from a project
  'progress_posted', // someone posted a progress update on your project
  'task_assigned', // a task was assigned to you
  'task_completed', // a task on your project was marked complete
  'expense_added', // an expense was recorded on your project
  'order_placed', // (supplier) a homeowner placed an order with you
  'order_status', // (homeowner) the supplier confirmed / delivered / cancelled your order
  'order_cancelled', // (supplier) the homeowner cancelled an order before you confirmed it
  'application_received', // (admin) a new partner application is waiting
  'supplier_status', // (supplier) your listing was verified / rejected / disabled
  'photo_removed', // (partner) the Sankalp team took down your profile photo or a work photo
]);

export const NOTIFICATION_TTL_DAYS = 180;

const dataSchema = new mongoose.Schema(
  {
    actorName: { type: String, trim: true, maxlength: 120 },
    projectName: { type: String, trim: true, maxlength: 160 },
    role: { type: String, trim: true, maxlength: 20 },
    title: { type: String, trim: true, maxlength: 200 },
    status: { type: String, trim: true, maxlength: 20 },
    displayId: { type: String, trim: true, maxlength: 40 },
    supplierName: { type: String, trim: true, maxlength: 160 },
    amount: { type: Number, min: 0 },
    count: { type: Number, min: 0 },
    percent: { type: Number, min: 0, max: 100 },
  },
  { _id: false },
);

const notificationSchema = new mongoose.Schema(
  {
    user: { type: ObjectId, ref: 'User', required: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    data: { type: dataSchema, default: () => ({}) },
    // Path inside the app to open when tapped, e.g. /supervisor/projects/<id>.
    link: { type: String, trim: true, maxlength: 300, default: null },
    readAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: NOTIFICATION_TTL_DAYS * 24 * 60 * 60 });

notificationSchema.methods.toPublic = function toPublic() {
  const data = this.data?.toObject ? this.data.toObject() : this.data || {};
  return {
    id: this._id.toString(),
    type: this.type,
    data,
    link: this.link ?? null,
    read: Boolean(this.readAt),
    createdAt: this.createdAt,
  };
};

export const Notification = mongoose.model('Notification', notificationSchema);
