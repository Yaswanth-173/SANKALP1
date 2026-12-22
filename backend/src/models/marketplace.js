import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

/* ---------------- Catalog ---------------- */
const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    parentCategory: { type: ObjectId, ref: 'MaterialCategory', default: null },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);
categorySchema.index({ name: 1, parentCategory: 1 }, { unique: true });
export const MaterialCategory = mongoose.model('MaterialCategory', categorySchema);

const materialSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 200 },
    category: { type: ObjectId, ref: 'MaterialCategory', default: null },
    brand: { type: String, trim: true, maxlength: 120, default: null },
    description: { type: String, trim: true, maxlength: 2000 },
    specification: { type: String, trim: true, maxlength: 2000 },
    grade: { type: String, trim: true, maxlength: 80, default: null },
    unit: { type: String, required: true, trim: true, maxlength: 40 },
    imageUrl: { type: String, trim: true, default: null },
    imageSource: { type: String, trim: true, default: null },
    searchKeywords: { type: String, trim: true, maxlength: 500 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);
materialSchema.index({ name: 1 }, { unique: true });
materialSchema.index({ category: 1, name: 1 });
export const Material = mongoose.model('Material', materialSchema);

/* ---------------- Suppliers ---------------- */
export const VERIFICATION_STATUSES = Object.freeze(['pending', 'verified', 'rejected', 'disabled']);
export const SUPPLIER_SOURCES = Object.freeze(['registration', 'sample']);

const supplierSchema = new mongoose.Schema(
  {
    // Owner login - set for self-registered suppliers, null for sample listings.
    user: { type: ObjectId, ref: 'User', default: null },
    businessName: { type: String, required: true, trim: true, maxlength: 200 },
    ownerName: { type: String, trim: true, maxlength: 160 },
    phone: { type: String, trim: true, maxlength: 20 },
    whatsapp: { type: String, trim: true, maxlength: 20 },
    email: { type: String, trim: true, lowercase: true, maxlength: 160 },
    gstNumber: { type: String, trim: true, uppercase: true, maxlength: 20 },
    description: { type: String, trim: true, maxlength: 2000 },
    supplierType: { type: String, trim: true, maxlength: 60 },
    // Only an admin action (recorded in SupplierVerification) can set 'verified'.
    verificationStatus: { type: String, enum: VERIFICATION_STATUSES, default: 'pending' },
    // Derived solely from real customer reviews.
    rating: { type: Number, min: 1, max: 5, default: null },
    reviewCount: { type: Number, min: 0, default: 0 },
    deliveryAvailable: { type: Boolean, default: false },
    deliveryRadiusKm: { type: Number, min: 0, max: 1000, default: null },
    minimumOrderValue: { type: Number, min: 0, default: null },
    source: { type: String, enum: SUPPLIER_SOURCES, default: 'registration' },
    location: {
      address: { type: String, trim: true, maxlength: 240 },
      state: { type: String, trim: true, maxlength: 80 },
      district: { type: String, trim: true, maxlength: 80 },
      city: { type: String, trim: true, maxlength: 80 },
      pincode: { type: String, trim: true, maxlength: 10 },
      geo: {
        type: { type: String, enum: ['Point'], default: 'Point' },
        coordinates: { type: [Number], required: true }, // [lng, lat]
      },
    },
  },
  { timestamps: true },
);
supplierSchema.index({ 'location.geo': '2dsphere' });
supplierSchema.index({ user: 1 }, { unique: true, partialFilterExpression: { user: { $type: 'objectId' } } });
supplierSchema.index({ verificationStatus: 1, createdAt: -1 });
supplierSchema.index({ businessName: 1, source: 1 });

supplierSchema.methods.toPublic = function toPublic() {
  const [lng, lat] = this.location?.geo?.coordinates ?? [];
  return {
    id: this._id.toString(),
    businessName: this.businessName,
    ownerName: this.ownerName ?? null,
    phone: this.phone ?? null,
    whatsapp: this.whatsapp ?? null,
    email: this.email ?? null,
    description: this.description ?? null,
    supplierType: this.supplierType ?? null,
    verificationStatus: this.verificationStatus,
    rating: this.rating ?? null,
    reviewCount: this.reviewCount ?? 0,
    deliveryAvailable: this.deliveryAvailable,
    deliveryRadiusKm: this.deliveryRadiusKm ?? null,
    minimumOrderValue: this.minimumOrderValue ?? null,
    source: this.source,
    isSample: this.source === 'sample',
    createdAt: this.createdAt,
    location: this.location
      ? {
          address: this.location.address ?? null,
          state: this.location.state ?? null,
          district: this.location.district ?? null,
          city: this.location.city ?? null,
          pincode: this.location.pincode ?? null,
          latitude: lat ?? null,
          longitude: lng ?? null,
        }
      : null,
    hours: [],
  };
};
export const Supplier = mongoose.model('Supplier', supplierSchema);

/* ---------------- A supplier's listing of one catalog material ---------------- */
export const STOCK_STATUSES = Object.freeze(['IN_STOCK', 'LIMITED', 'OUT_OF_STOCK', 'ON_REQUEST', 'UNKNOWN']);

const supplierMaterialSchema = new mongoose.Schema(
  {
    supplier: { type: ObjectId, ref: 'Supplier', required: true },
    material: { type: ObjectId, ref: 'Material', required: true },
    brand: { type: String, trim: true, maxlength: 120, default: null },
    productName: { type: String, required: true, trim: true, maxlength: 200 },
    specification: { type: String, trim: true, maxlength: 2000 },
    grade: { type: String, trim: true, maxlength: 80, default: null },
    unit: { type: String, required: true, trim: true, maxlength: 40 },
    minimumOrderQuantity: { type: Number, min: 1, default: 1 },
    available: { type: Boolean, default: true },
    // Current stock snapshot. Unset = UNKNOWN, never assumed in stock.
    inventory: {
      quantity: { type: Number, min: 0, default: null }, // null = not tracked
      stockStatus: { type: String, enum: STOCK_STATUSES, default: 'UNKNOWN' },
      lastUpdatedAt: { type: Date, default: null },
      source: { type: String, enum: ['supplier', 'sample'], default: 'supplier' },
      verified: { type: Boolean, default: false },
    },
    // Current price (history kept in MaterialPrice).
    price: {
      price: { type: Number, min: 0, default: null },
      currency: { type: String, default: 'INR' },
      unit: { type: String, trim: true, maxlength: 40 },
      minimumQuantity: { type: Number, min: 1, default: 1 },
      bulkPrice: { type: Number, min: 0, default: null },
      gstIncluded: { type: Boolean, default: true },
      updatedAt: { type: Date, default: null },
      source: { type: String, enum: ['supplier', 'sample'], default: 'supplier' },
      verified: { type: Boolean, default: false },
    },
  },
  { timestamps: true },
);
supplierMaterialSchema.index({ supplier: 1, material: 1 }, { unique: true });
supplierMaterialSchema.index({ material: 1 });
export const SupplierMaterial = mongoose.model('SupplierMaterial', supplierMaterialSchema);

/* ---------------- Append-only price history ---------------- */
const priceSchema = new mongoose.Schema(
  {
    supplierMaterial: { type: ObjectId, ref: 'SupplierMaterial', required: true },
    price: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR' },
    unit: { type: String, required: true, trim: true, maxlength: 40 },
    minimumQuantity: { type: Number, min: 1, default: 1 },
    bulkPrice: { type: Number, min: 0, default: null },
    gstIncluded: { type: Boolean, default: true },
    validFrom: { type: Date, default: Date.now },
    validUntil: { type: Date, default: null },
    source: { type: String, enum: ['supplier', 'sample'], default: 'supplier' },
    verified: { type: Boolean, default: false },
    setBy: { type: ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);
priceSchema.index({ supplierMaterial: 1, validFrom: -1 });
export const MaterialPrice = mongoose.model('MaterialPrice', priceSchema);

/* ---------------- Reviews & verification audit ---------------- */
const reviewSchema = new mongoose.Schema(
  {
    supplier: { type: ObjectId, ref: 'Supplier', required: true },
    user: { type: ObjectId, ref: 'User', required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true, maxlength: 1000 },
  },
  { timestamps: true },
);
reviewSchema.index({ supplier: 1, user: 1 }, { unique: true });
reviewSchema.index({ supplier: 1, createdAt: -1 });
export const Review = mongoose.model('Review', reviewSchema);

const verificationSchema = new mongoose.Schema(
  {
    supplier: { type: ObjectId, ref: 'Supplier', required: true },
    reviewedBy: { type: ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['approved', 'rejected', 'disabled'], required: true },
    notes: { type: String, trim: true, maxlength: 1000 },
  },
  { timestamps: true },
);
verificationSchema.index({ supplier: 1, createdAt: -1 });
export const SupplierVerification = mongoose.model('SupplierVerification', verificationSchema);

/* ---------------- Orders ---------------- */
const orderSchema = new mongoose.Schema(
  {
    user: { type: ObjectId, ref: 'User', required: true },
    seq: { type: Number, required: true },
    supplier: { type: ObjectId, ref: 'Supplier', required: true },
    supplierName: { type: String, required: true },
    isSample: { type: Boolean, default: false },
    items: [
      {
        _id: false,
        supplierMaterial: { type: ObjectId, ref: 'SupplierMaterial' },
        productName: { type: String, required: true },
        unit: { type: String, required: true },
        unitPrice: { type: Number, required: true, min: 0 },
        quantity: { type: Number, required: true, min: 1 },
      },
    ],
    totalAmount: { type: Number, required: true, min: 0 },
    // Where and whom the supplier delivers to. Every new order has it;
    // orders placed before it existed don't, so it isn't required here.
    delivery: {
      type: new mongoose.Schema(
        {
          project: { type: ObjectId, ref: 'Project', default: null },
          projectName: { type: String, trim: true, maxlength: 160 },
          address: { type: String, required: true, trim: true, maxlength: 300 },
          phone: { type: String, required: true, trim: true, maxlength: 20 },
          note: { type: String, trim: true, maxlength: 300 },
        },
        { _id: false },
      ),
      default: undefined,
    },
    status: { type: String, enum: ['placed', 'confirmed', 'delivered', 'cancelled'], default: 'placed' },
    // Who cancelled it. Orders cancelled before this was recorded have none.
    cancelledBy: { type: String, enum: ['customer', 'supplier'], default: undefined },
    // No payment provider is integrated; orders are requests, never charged.
    paymentStatus: { type: String, enum: ['pending', 'paid'], default: 'pending' },
  },
  { timestamps: true },
);
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ supplier: 1, createdAt: -1 });
orderSchema.methods.toPublic = function toPublic() {
  return {
    id: this._id.toString(),
    displayId: `MO-${100 + this.seq}`,
    supplierId: this.supplier.toString(),
    supplierName: this.supplierName,
    isSample: this.isSample,
    totalAmount: this.totalAmount,
    status: this.status,
    cancelledBy: this.status === 'cancelled' ? (this.cancelledBy ?? null) : null,
    paymentStatus: this.paymentStatus,
    createdAt: this.createdAt,
    items: this.items.map((i) => ({ productName: i.productName, unit: i.unit, unitPrice: i.unitPrice, quantity: i.quantity })),
    delivery: this.delivery?.address
      ? {
          projectId: this.delivery.project?.toString() ?? null,
          projectName: this.delivery.projectName ?? null,
          address: this.delivery.address,
          phone: this.delivery.phone,
          note: this.delivery.note ?? null,
        }
      : null,
  };
};
export const Order = mongoose.model('Order', orderSchema);
