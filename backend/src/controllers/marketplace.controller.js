import mongoose from 'mongoose';
import {
  Material,
  MaterialCategory,
  MaterialPrice,
  Order,
  Review,
  Supplier,
  SupplierMaterial,
  SupplierVerification,
} from '../models/marketplace.js';
import { CalendarEvent } from '../models/personal.js';
import { Project, nextSeq } from '../models/project.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { todayKey } from './personal.controller.js';
import { sendNewOrderToSupplier, sendOrderCancelledToSupplier } from '../services/email.service.js';
import { appUrl } from '../services/partner.service.js';
import { notify, wantsEmail } from '../services/notify.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ci = (s) => new RegExp(`^${escapeRegex(s.trim())}$`, 'i');
const oid = (id) => new mongoose.Types.ObjectId(String(id));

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

/**
 * Shops customers may see and order from: only suppliers who registered,
 * were approved by the Sankalp team and are not disabled. Sample rows from
 * old seed data are never shown.
 */
const VISIBLE_SUPPLIER = {
  source: 'registration',
  verificationStatus: 'verified',
};

/* ================= Shared search ================= */

function toCard(d) {
  const sm = d.sm;
  const m = d.mat;
  const [lng, lat] = d.location?.geo?.coordinates ?? [];
  return {
    supplierMaterialId: sm._id.toString(),
    material: { id: m._id.toString(), name: m.name, unit: m.unit, imageUrl: m.imageUrl ?? null, grade: m.grade ?? null },
    brand: sm.brand ?? null,
    productName: sm.productName,
    specification: sm.specification ?? null,
    grade: sm.grade ?? null,
    minimumOrderQuantity: sm.minimumOrderQuantity,
    supplier: {
      id: d._id.toString(),
      businessName: d.businessName,
      supplierType: d.supplierType ?? null,
      verificationStatus: d.verificationStatus,
      isSample: d.source === 'sample',
      rating: d.rating ?? null,
      reviewCount: d.reviewCount ?? 0,
      deliveryAvailable: d.deliveryAvailable,
      deliveryRadiusKm: d.deliveryRadiusKm ?? null,
      phone: d.phone ?? null,
      whatsapp: d.whatsapp ?? null,
    },
    location: {
      city: d.location?.city ?? null,
      state: d.location?.state ?? null,
      pincode: d.location?.pincode ?? null,
      address: d.location?.address ?? null,
      latitude: lat ?? null,
      longitude: lng ?? null,
    },
    distanceKm: d.distanceM != null ? Math.round(d.distanceM / 100) / 10 : null,
    inventory: {
      quantity: sm.inventory?.quantity ?? null,
      stockStatus: sm.inventory?.stockStatus ?? 'UNKNOWN',
      lastUpdatedAt: sm.inventory?.lastUpdatedAt ?? null,
      verified: sm.inventory?.verified ?? false,
      source: sm.inventory?.source ?? null,
    },
    price:
      sm.price?.price != null
        ? {
            price: sm.price.price,
            currency: sm.price.currency,
            unit: sm.price.unit ?? sm.unit,
            minimumQuantity: sm.price.minimumQuantity,
            bulkPrice: sm.price.bulkPrice ?? null,
            gstIncluded: sm.price.gstIncluded,
            updatedAt: sm.price.updatedAt,
            verified: sm.price.verified,
            source: sm.price.source,
            isSample: sm.price.source === 'sample',
          }
        : null,
  };
}

/**
 * Supplier listings, optionally near a point (server-side geo distance with
 * a 2dsphere index), filtered by text/category/material/supplier/stock.
 */
export async function searchSupplierMaterials(opts) {
  const { lat, lng, radiusKm, state, district, city, pincode, q, categoryId, materialId, supplierId } = opts;
  const { inStockOnly, deliveryOnly, minRating, sort = 'distance', page = 1, pageSize = 20 } = opts;

  const hasCoords = Number.isFinite(lat) && Number.isFinite(lng);
  const radius = radiusKm === 'all' ? null : Number(radiusKm) || 10;

  const supplierFilter = { ...VISIBLE_SUPPLIER };
  if (supplierId) supplierFilter._id = oid(supplierId);
  if (deliveryOnly) supplierFilter.deliveryAvailable = true;
  if (Number.isFinite(minRating) && minRating > 0) supplierFilter.rating = { $gte: minRating };
  if (!hasCoords) {
    if (state) supplierFilter['location.state'] = ci(state);
    if (district) supplierFilter['location.district'] = ci(district);
    if (city) supplierFilter['location.city'] = ci(city);
    if (pincode) supplierFilter['location.pincode'] = pincode.trim();
  }

  const first = hasCoords
    ? {
        $geoNear: {
          near: { type: 'Point', coordinates: [lng, lat] },
          distanceField: 'distanceM',
          spherical: true,
          key: 'location.geo',
          query: supplierFilter,
          ...(radius ? { maxDistance: radius * 1000 } : {}),
        },
      }
    : { $match: supplierFilter };

  const smMatch = { 'sm.available': true };
  if (materialId) smMatch['sm.material'] = oid(materialId);
  if (inStockOnly) smMatch['sm.inventory.stockStatus'] = 'IN_STOCK';

  const matMatch = { 'mat.active': true };
  if (categoryId) matMatch['mat.category'] = oid(categoryId);
  if (q?.trim()) {
    const rx = new RegExp(escapeRegex(q.trim()), 'i');
    matMatch.$or = [{ 'mat.name': rx }, { 'sm.brand': rx }, { 'sm.productName': rx }, { 'mat.searchKeywords': rx }];
  }

  const SORTS = {
    distance: { distanceSort: 1, ratingSort: -1 },
    price: { priceSort: 1, distanceSort: 1 },
    rating: { ratingSort: -1, distanceSort: 1 },
    stock: { stockRank: 1, distanceSort: 1 },
    delivery: { deliveryAvailable: -1, distanceSort: 1 },
  };
  const limit = Math.min(Math.max(Number(pageSize) || 20, 1), 200);
  const skip = (Math.max(Number(page) || 1, 1) - 1) * limit;

  const docs = await Supplier.aggregate([
    first,
    { $lookup: { from: 'suppliermaterials', localField: '_id', foreignField: 'supplier', as: 'sm' } },
    { $unwind: '$sm' },
    { $match: smMatch },
    { $lookup: { from: 'materials', localField: 'sm.material', foreignField: '_id', as: 'mat' } },
    { $unwind: '$mat' },
    { $match: matMatch },
    {
      $addFields: {
        distanceSort: { $ifNull: ['$distanceM', 1e12] },
        priceSort: { $ifNull: ['$sm.price.price', 1e15] },
        ratingSort: { $ifNull: ['$rating', -1] },
        stockRank: {
          $switch: {
            branches: [
              { case: { $eq: ['$sm.inventory.stockStatus', 'IN_STOCK'] }, then: 0 },
              { case: { $eq: ['$sm.inventory.stockStatus', 'LIMITED'] }, then: 1 },
              { case: { $eq: ['$sm.inventory.stockStatus', 'ON_REQUEST'] }, then: 2 },
              { case: { $eq: ['$sm.inventory.stockStatus', 'UNKNOWN'] }, then: 3 },
            ],
            default: 4,
          },
        },
      },
    },
    { $sort: { ...(SORTS[sort] ?? SORTS.distance), 'sm._id': 1 } },
    { $skip: skip },
    { $limit: limit },
  ]);
  return docs.map(toCard);
}

function searchOptsFromQuery(q) {
  return {
    q: q.q,
    lat: q.lat != null ? Number(q.lat) : NaN,
    lng: q.lng != null ? Number(q.lng) : NaN,
    radiusKm: q.radiusKm,
    state: q.state,
    district: q.district,
    city: q.city,
    pincode: q.pincode,
    categoryId: q.categoryId,
    inStockOnly: q.inStockOnly === 'true',
    deliveryOnly: q.deliveryOnly === 'true',
    minRating: q.minRating ? Number(q.minRating) : undefined,
    sort: q.sort,
    page: q.page,
    pageSize: q.pageSize,
  };
}

/* ================= Materials ================= */

export async function listCategories(req, res) {
  const categories = await MaterialCategory.find({ isActive: true }).sort({ sortOrder: 1, name: 1 });
  sendSuccess(res, {
    data: {
      categories: categories.map((c) => ({
        id: c._id.toString(),
        name: c.name,
        parentCategoryId: c.parentCategory?.toString() ?? null,
        sortOrder: c.sortOrder,
        isActive: c.isActive,
      })),
    },
  });
}

export async function listMaterials(req, res) {
  const filter = { active: true };
  if (req.query.q?.trim()) {
    const rx = new RegExp(escapeRegex(req.query.q.trim()), 'i');
    filter.$or = [{ name: rx }, { searchKeywords: rx }];
  }
  if (req.query.categoryId) filter.category = req.query.categoryId;
  const limit = Math.min(Number(req.query.pageSize) || 50, 200);
  const materials = await Material.find(filter).sort({ name: 1 }).limit(limit).populate('category', 'name');
  sendSuccess(res, {
    data: {
      materials: materials.map((m) => ({
        id: m._id.toString(),
        name: m.name,
        category: m.category?.name ?? null,
        categoryId: m.category?._id?.toString() ?? null,
        brand: m.brand ?? null,
        description: m.description ?? null,
        specification: m.specification ?? null,
        grade: m.grade ?? null,
        unit: m.unit,
        imageUrl: m.imageUrl ?? null,
        imageSource: m.imageSource ?? null,
        active: m.active,
      })),
    },
  });
}

export async function searchMaterials(req, res) {
  const results = await searchSupplierMaterials(searchOptsFromQuery(req.query));
  // When nothing matches, say whether any approved shop exists at all, so the
  // page can say "no shops have registered yet" instead of "search wider".
  const shopsOnSankalp = results.length ? null : await Supplier.countDocuments(VISIBLE_SUPPLIER);
  sendSuccess(res, { data: { results, shopsOnSankalp } });
}

/* ================= Orders ================= */

export async function listOrders(req, res) {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(200);
  sendSuccess(res, { data: { orders: orders.map((o) => o.toPublic()) } });
}

/** GET /api/materials/listings/:id/price-history - real recorded prices, oldest first. */
export async function listingPriceHistory(req, res) {
  const listing = await SupplierMaterial.findById(req.params.id, { supplier: 1, unit: 1 });
  if (!listing) throw ApiError.notFound('Listing not found');
  await findViewableSupplier(req.user, listing.supplier);
  const prices = await MaterialPrice.find({ supplierMaterial: listing._id }).sort({ validFrom: 1 }).limit(24);
  sendSuccess(res, {
    data: {
      unit: listing.unit,
      points: prices.map((p) => ({ price: p.price, validFrom: p.validFrom, source: p.source })),
    },
  });
}

/**
 * Places an order request with one supplier. Prices are read from the server
 * (never the client) and tracked stock is decremented atomically, so two
 * concurrent orders can never oversell. No payment is taken.
 */
export async function createOrder(req, res) {
  const { supplierId, items, delivery: deliveryInput } = req.body;
  // A delivery tied to a project must be one of the buyer's own projects.
  let project = null;
  if (deliveryInput.projectId) {
    project = await Project.findOne({ _id: deliveryInput.projectId, customer: req.user._id }, { name: 1 });
    if (!project) {
      throw ApiError.badRequest('Choose one of your projects', [{ field: 'delivery.projectId', message: 'Choose one of your projects' }]);
    }
  }
  const delivery = {
    project: project?._id ?? null,
    projectName: project?.name,
    address: deliveryInput.address,
    phone: deliveryInput.phone,
    note: deliveryInput.note,
  };
  const merged = new Map();
  for (const it of items) merged.set(it.supplierMaterialId, (merged.get(it.supplierMaterialId) ?? 0) + it.quantity);

  const order = await withTransaction(async (session) => {
    const supplier = await Supplier.findOne({ _id: supplierId, ...VISIBLE_SUPPLIER }).session(session);
    if (!supplier) throw ApiError.badRequest('This supplier is not available for orders');

    const listings = await SupplierMaterial.find({ _id: { $in: [...merged.keys()] }, supplier: supplier._id }).session(session);
    const byId = new Map(listings.map((l) => [l._id.toString(), l]));

    let total = 0;
    const lines = [];
    for (const [id, quantity] of merged) {
      const l = byId.get(id);
      if (!l || !l.available || l.price?.price == null) continue;
      if (l.inventory?.stockStatus === 'OUT_OF_STOCK') throw ApiError.badRequest(`${l.productName} is out of stock`);
      total += l.price.price * quantity;
      lines.push({ supplierMaterial: l._id, productName: l.productName, unit: l.unit, unitPrice: l.price.price, quantity, tracked: l.inventory?.quantity != null });
    }
    if (!lines.length) throw ApiError.badRequest('None of those items can be ordered right now. Please refresh and try again.');

    for (const line of lines.filter((x) => x.tracked)) {
      // Guarded decrement against the live value - fails if stock dropped meanwhile.
      const result = await SupplierMaterial.collection.updateOne(
        { _id: line.supplierMaterial, 'inventory.quantity': { $gte: line.quantity } },
        [
          { $set: { 'inventory.quantity': { $subtract: ['$inventory.quantity', line.quantity] }, 'inventory.lastUpdatedAt': '$$NOW' } },
          {
            $set: {
              'inventory.stockStatus': {
                $switch: {
                  branches: [
                    { case: { $lte: ['$inventory.quantity', 0] }, then: 'OUT_OF_STOCK' },
                    { case: { $lte: ['$inventory.quantity', 3] }, then: 'LIMITED' },
                  ],
                  default: '$inventory.stockStatus',
                },
              },
            },
          },
        ],
        { session },
      );
      if (!result.modifiedCount) throw ApiError.badRequest(`Not enough stock for ${line.productName}`);
    }

    const seq = await nextSeq(`order:${req.user._id}`, session);
    const [created] = await Order.create(
      [
        {
          user: req.user._id,
          seq,
          supplier: supplier._id,
          supplierName: supplier.businessName,
          isSample: supplier.source === 'sample',
          items: lines.map(({ tracked, ...l }) => l),
          totalAmount: Math.round(total * 100) / 100,
          delivery,
        },
      ],
      { session },
    );
    await CalendarEvent.create(
      [
        {
          user: req.user._id,
          title: `Material delivery: ${supplier.businessName}`.slice(0, 160),
          notes: `${lines.length} item(s), ₹${total.toFixed(2)}${supplier.source === 'sample' ? ' (sample supplier - no real order sent)' : ''}\nDeliver to: ${delivery.projectName ? `${delivery.projectName} - ` : ''}${delivery.address}`,
          date: todayKey(),
          type: 'delivery',
          order: created._id,
        },
      ],
      { session },
    );
    return created;
  });

  if (!order.isSample) await notifySupplierOfOrder(order, req.user);
  sendSuccess(res, {
    status: 201,
    message: order.isSample
      ? 'Order recorded. This is a sample supplier, so no request was sent to a real shop.'
      : 'Order request sent to the supplier. Payment is arranged directly with them.',
    data: { order: order.toPublic() },
  });
}

/** Puts the quantities of a cancelled order back into the shop's tracked stock. */
async function restoreStock(items, session) {
  for (const item of items.filter((i) => i.supplierMaterial)) {
    await SupplierMaterial.collection.updateOne(
      { _id: item.supplierMaterial, 'inventory.quantity': { $ne: null } },
      [
        { $set: { 'inventory.quantity': { $add: ['$inventory.quantity', item.quantity] }, 'inventory.lastUpdatedAt': '$$NOW' } },
        {
          $set: {
            'inventory.stockStatus': {
              $switch: {
                branches: [
                  { case: { $lte: ['$inventory.quantity', 0] }, then: 'OUT_OF_STOCK' },
                  { case: { $lte: ['$inventory.quantity', 3] }, then: 'LIMITED' },
                  { case: { $in: ['$inventory.stockStatus', ['OUT_OF_STOCK', 'LIMITED']] }, then: 'IN_STOCK' },
                ],
                default: '$inventory.stockStatus',
              },
            },
          },
        },
      ],
      { session },
    );
  }
}

/**
 * Marks the delivery entry the order added to the buyer's calendar, so it
 * doesn't look like the delivery is still coming. It is kept, not deleted,
 * because the buyer may have edited it. Orders placed before entries were
 * linked have none to mark.
 */
const CANCELLED_PREFIX = 'Cancelled: ';
async function markDeliveryCancelled(order, session) {
  const event = await CalendarEvent.findOne({ user: order.user, order: order._id }).session(session);
  if (!event || event.title.startsWith(CANCELLED_PREFIX)) return;
  event.title = `${CANCELLED_PREFIX}${event.title}`.slice(0, 160);
  await event.save({ session });
}

const NOT_CANCELLABLE = {
  confirmed: 'The shop has already confirmed this order. Please call them to cancel it.',
  delivered: 'This order has already been delivered.',
  cancelled: 'This order is already cancelled.',
};

/**
 * POST /api/materials/orders/:orderId/cancel - the buyer can cancel an order
 * until the shop confirms it. The status check is part of the update, so a
 * shop confirming at the same moment can never be overwritten.
 */
export async function cancelOrder(req, res) {
  const order = await withTransaction(async (session) => {
    const mine = { _id: req.params.orderId, user: req.user._id };
    const doc = await Order.findOneAndUpdate(
      { ...mine, status: 'placed' },
      { $set: { status: 'cancelled', cancelledBy: 'customer' } },
      { returnDocument: 'after', session },
    );
    if (!doc) {
      const current = await Order.findOne(mine, { status: 1 }).session(session);
      if (!current) throw ApiError.notFound('Order not found');
      throw ApiError.conflict(NOT_CANCELLABLE[current.status] ?? 'This order can no longer be cancelled.');
    }
    await restoreStock(doc.items, session);
    await markDeliveryCancelled(doc, session);
    return doc;
  });

  if (!order.isSample) await notifySupplierOfCancel(order, req.user);
  sendSuccess(res, { message: `Order ${order.toPublic().displayId} cancelled`, data: { order: order.toPublic() } });
}

/* ================= Suppliers (public) ================= */

async function findViewableSupplier(user, id) {
  const supplier = await Supplier.findById(id);
  const visible =
    supplier &&
    ((supplier.source === 'registration' && supplier.verificationStatus === 'verified') ||
      supplier.user?.equals(user._id) ||
      user.role === 'admin');
  if (!visible) throw ApiError.notFound('Supplier not found');
  return supplier;
}

export async function getSupplier(req, res) {
  const supplier = await findViewableSupplier(req.user, req.params.id);
  sendSuccess(res, { data: { supplier: supplier.toPublic() } });
}

export async function getSupplierMaterials(req, res) {
  await findViewableSupplier(req.user, req.params.id);
  const results = await searchSupplierMaterials({
    supplierId: req.params.id,
    radiusKm: 'all',
    sort: req.query.sort || 'price',
    page: req.query.page,
    pageSize: req.query.pageSize || 100,
  });
  sendSuccess(res, { data: { results } });
}

export async function listReviews(req, res) {
  await findViewableSupplier(req.user, req.params.id);
  const reviews = await Review.find({ supplier: req.params.id }).sort({ createdAt: -1 }).limit(50).populate('user', 'fullName');
  sendSuccess(res, {
    data: {
      reviews: reviews.map((r) => ({
        id: r._id.toString(),
        rating: r.rating,
        comment: r.comment ?? null,
        authorName: r.user?.fullName ?? 'Sankalp user',
        createdAt: r.createdAt,
      })),
    },
  });
}

/** One review per customer per supplier (re-submitting edits it). Sample listings can't be reviewed. */
export async function addReview(req, res) {
  const supplier = await findViewableSupplier(req.user, req.params.id);
  if (supplier.source === 'sample') throw ApiError.badRequest("Sample listings aren't real businesses, so they can't be reviewed.");
  if (supplier.user?.equals(req.user._id)) throw ApiError.badRequest("You can't review your own business.");

  await withTransaction(async (session) => {
    await Review.updateOne(
      { supplier: supplier._id, user: req.user._id },
      { $set: { rating: req.body.rating, comment: req.body.comment ?? null } },
      { upsert: true, session },
    );
    const [agg] = await Review.aggregate([
      { $match: { supplier: supplier._id } },
      { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]).session(session);
    await Supplier.updateOne(
      { _id: supplier._id },
      { $set: { rating: Math.round(agg.avg * 10) / 10, reviewCount: agg.count } },
      { session },
    );
  });
  sendSuccess(res, { status: 201, message: 'Review saved' });
}

/* ================= Supplier self-service ================= */

/**
 * The stock label for a counted quantity, using the same rule as placing and
 * cancelling orders: 0 = out of stock, 1-3 = limited. A shop that does not
 * count stock (null) keeps the label it chose.
 */
function stockStatusFor(quantity, chosen) {
  if (quantity == null) return chosen;
  if (quantity <= 0) return 'OUT_OF_STOCK';
  if (quantity <= 3) return 'LIMITED';
  return chosen === 'OUT_OF_STOCK' || chosen === 'LIMITED' ? 'IN_STOCK' : chosen;
}

async function mySupplier(userId) {
  const supplier = await Supplier.findOne({ user: userId });
  if (!supplier) throw ApiError.notFound('No supplier account registered for this user');
  return supplier;
}

export async function getMySupplier(req, res) {
  sendSuccess(res, { data: { supplier: (await mySupplier(req.user._id)).toPublic() } });
}

export async function listMySupplierMaterials(req, res) {
  const supplier = await mySupplier(req.user._id);
  const listings = await SupplierMaterial.find({ supplier: supplier._id }).populate('material', 'name unit').sort({ productName: 1 });
  sendSuccess(res, {
    data: {
      materials: listings.map((l) => ({
        id: l._id.toString(),
        materialId: l.material?._id?.toString() ?? null,
        materialName: l.material?.name ?? l.productName,
        brand: l.brand ?? null,
        productName: l.productName,
        specification: l.specification ?? null,
        grade: l.grade ?? null,
        unit: l.unit,
        minimumOrderQuantity: l.minimumOrderQuantity,
        available: l.available,
        quantity: l.inventory?.quantity ?? null,
        stockStatus: l.inventory?.stockStatus ?? 'UNKNOWN',
        inventoryUpdatedAt: l.inventory?.lastUpdatedAt ?? null,
        price: l.price?.price ?? null,
        priceUpdatedAt: l.price?.updatedAt ?? null,
      })),
    },
  });
}

export async function addSupplierMaterial(req, res) {
  const supplier = await mySupplier(req.user._id);
  const { materialId, price, quantity, stockStatus, minimumOrderQuantity, ...fields } = req.body;
  if (!(await Material.exists({ _id: materialId, active: true }))) throw ApiError.badRequest('Choose a material from the catalog');
  if (await SupplierMaterial.exists({ supplier: supplier._id, material: materialId })) {
    throw ApiError.conflict('You already list this material');
  }

  const now = new Date();
  const listing = await withTransaction(async (session) => {
    const [created] = await SupplierMaterial.create(
      [
        {
          ...fields,
          supplier: supplier._id,
          material: materialId,
          minimumOrderQuantity,
          inventory: { quantity: quantity ?? null, stockStatus: stockStatusFor(quantity ?? null, stockStatus), lastUpdatedAt: now, source: 'supplier', verified: true },
          price: { price, unit: fields.unit, minimumQuantity: minimumOrderQuantity, updatedAt: now, source: 'supplier', verified: true },
        },
      ],
      { session },
    );
    await MaterialPrice.create(
      [{ supplierMaterial: created._id, price, unit: fields.unit, minimumQuantity: minimumOrderQuantity, source: 'supplier', verified: true, setBy: req.user._id }],
      { session },
    );
    return created;
  });
  sendSuccess(res, { status: 201, message: 'Material added to your catalog', data: { id: listing._id.toString() } });
}

/** New current price; the previous one is closed so the history stays intact. */
export async function addPrice(req, res) {
  const supplier = await mySupplier(req.user._id);
  const listing = await SupplierMaterial.findOne({ _id: req.params.id, supplier: supplier._id });
  if (!listing) throw ApiError.notFound('Listing not found');
  const { price, bulkPrice, minimumQuantity, gstIncluded, unit } = req.body;
  const now = new Date();

  const entry = await withTransaction(async (session) => {
    await MaterialPrice.updateMany({ supplierMaterial: listing._id, validUntil: null }, { $set: { validUntil: now } }, { session });
    const [created] = await MaterialPrice.create(
      [{ supplierMaterial: listing._id, price, bulkPrice, minimumQuantity, gstIncluded, unit: unit ?? listing.unit, validFrom: now, source: 'supplier', verified: true, setBy: req.user._id }],
      { session },
    );
    listing.price = { price, bulkPrice, minimumQuantity, gstIncluded, unit: unit ?? listing.unit, currency: 'INR', updatedAt: now, source: 'supplier', verified: true };
    await listing.save({ session });
    return created;
  });
  sendSuccess(res, { status: 201, message: 'Price updated', data: { price: { id: entry._id.toString(), price: entry.price, validFrom: entry.validFrom } } });
}

/* ================= Supplier portal (approved material suppliers) ================= */

/**
 * Tells the supplier in the app and by email (unless their account turned
 * email updates off). Best effort: the order stands even if this fails.
 */
async function notifySupplierOfOrder(order, customer) {
  try {
    const supplier = await Supplier.findById(order.supplier, { user: 1, email: 1, businessName: 1 }).populate('user', 'email role preferences');
    if (supplier?.user) {
      await notify([supplier.user], {
        type: 'order_placed',
        data: { actorName: customer.fullName, displayId: order.toPublic().displayId, count: order.items.length, amount: order.totalAmount },
        link: '/supplier/orders',
      });
      if (!wantsEmail(supplier.user)) return;
    }
    const to = supplier?.user?.email ?? supplier?.email;
    if (!to) return;
    await sendNewOrderToSupplier(to, {
      businessName: supplier.businessName,
      customerName: customer.fullName,
      displayId: order.toPublic().displayId,
      itemCount: order.items.length,
      totalAmount: order.totalAmount,
      ordersUrl: appUrl('/supplier/orders'),
    });
  } catch (err) {
    console.error(`[orders] could not email the supplier about order ${order._id}: ${err.message}`);
  }
}

/** Tells the supplier the buyer cancelled, the same way as a new order. Best effort. */
async function notifySupplierOfCancel(order, customer) {
  try {
    const supplier = await Supplier.findById(order.supplier, { user: 1, email: 1, businessName: 1 }).populate('user', 'email role preferences');
    const displayId = order.toPublic().displayId;
    if (supplier?.user) {
      await notify([supplier.user], {
        type: 'order_cancelled',
        data: { actorName: customer.fullName, displayId },
        link: '/supplier/orders',
      });
      if (!wantsEmail(supplier.user)) return;
    }
    const to = supplier?.user?.email ?? supplier?.email;
    if (!to) return;
    await sendOrderCancelledToSupplier(to, {
      businessName: supplier.businessName,
      customerName: customer.fullName,
      displayId,
      ordersUrl: appUrl('/supplier/orders'),
    });
  } catch (err) {
    console.error(`[orders] could not tell the supplier about cancelled order ${order._id}: ${err.message}`);
  }
}

// A supplier moves an order forward or cancels it; delivered and cancelled are final.
const ORDER_FLOW = Object.freeze({ placed: ['confirmed', 'cancelled'], confirmed: ['delivered', 'cancelled'], delivered: [], cancelled: [] });

/** The customer's contact details are shared with the supplier they ordered from, to arrange delivery. */
function supplierOrderView(order) {
  const customer = order.user;
  return {
    ...order.toPublic(),
    updatedAt: order.updatedAt,
    nextStatuses: ORDER_FLOW[order.status] ?? [],
    customer: customer ? { name: customer.fullName, phone: customer.phone ?? null, email: customer.email } : null,
  };
}

/** PATCH /api/suppliers/mine - contact and delivery settings shown on the listing. */
export async function updateMySupplier(req, res) {
  const supplier = await mySupplier(req.user._id);
  supplier.set(req.body);
  await supplier.save();
  sendSuccess(res, { message: 'Business details saved', data: { supplier: supplier.toPublic() } });
}

/** GET /api/suppliers/mine/orders?status */
export async function listMySupplierOrders(req, res) {
  const supplier = await mySupplier(req.user._id);
  const filter = { supplier: supplier._id, ...(req.query.status && { status: req.query.status }) };
  const [orders, counts] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).limit(200).populate('user', 'fullName phone email'),
    Order.aggregate([{ $match: { supplier: supplier._id } }, { $group: { _id: '$status', n: { $sum: 1 } } }]),
  ]);
  sendSuccess(res, {
    data: {
      orders: orders.map(supplierOrderView),
      counts: { placed: 0, confirmed: 0, delivered: 0, cancelled: 0, ...Object.fromEntries(counts.map((c) => [c._id, c.n])) },
    },
  });
}

/** PATCH /api/suppliers/mine/orders/:orderId/status { status } - cancelling gives tracked stock back. */
export async function updateMySupplierOrder(req, res) {
  const supplier = await mySupplier(req.user._id);
  const { status } = req.body;
  const order = await withTransaction(async (session) => {
    const doc = await Order.findOne({ _id: req.params.orderId, supplier: supplier._id }).session(session);
    if (!doc) throw ApiError.notFound('Order not found');
    if (doc.status === 'cancelled' && doc.cancelledBy === 'customer') throw ApiError.conflict('The customer has already cancelled this order.');
    if (!ORDER_FLOW[doc.status]?.includes(status)) throw ApiError.badRequest(`A ${doc.status} order can't be marked ${status}.`);
    doc.status = status;
    if (status === 'cancelled') doc.cancelledBy = 'supplier';
    await doc.save({ session });

    if (status === 'cancelled') {
      await restoreStock(doc.items, session);
      await markDeliveryCancelled(doc, session);
    }
    return doc;
  });
  await order.populate('user', 'fullName phone email');
  if (order.user) {
    await notify([{ _id: order.user._id, role: 'customer' }], {
      type: 'order_status',
      data: { supplierName: supplier.businessName, displayId: order.toPublic().displayId, status },
      link: '/dashboard/materials?view=orders',
    });
  }
  const label = { confirmed: 'confirmed', delivered: 'marked delivered', cancelled: 'cancelled' }[status];
  sendSuccess(res, { message: `Order ${order.toPublic().displayId} ${label}`, data: { order: supplierOrderView(order) } });
}

/** PATCH /api/supplier-materials/:id/stock { available?, stockStatus?, quantity? } */
export async function updateStock(req, res) {
  const supplier = await mySupplier(req.user._id);
  const listing = await SupplierMaterial.findOne({ _id: req.params.id, supplier: supplier._id });
  if (!listing) throw ApiError.notFound('Listing not found');
  const { available, stockStatus, quantity } = req.body;
  if (available !== undefined) listing.available = available;
  if (quantity !== undefined) listing.inventory.quantity = quantity;
  listing.inventory.stockStatus = stockStatusFor(listing.inventory.quantity, stockStatus ?? listing.inventory.stockStatus);
  listing.inventory.lastUpdatedAt = new Date();
  listing.inventory.source = 'supplier';
  listing.inventory.verified = true;
  await listing.save();
  sendSuccess(res, {
    message: 'Stock updated',
    data: { listing: { id: listing._id.toString(), available: listing.available, quantity: listing.inventory.quantity, stockStatus: listing.inventory.stockStatus } },
  });
}

/* ================= Admin verification ================= */

export async function listSuppliersByStatus(req, res) {
  const status = req.query.status ?? 'pending';
  const suppliers = await Supplier.find({ verificationStatus: status, source: 'registration' }).sort({ createdAt: -1 }).limit(200);
  sendSuccess(res, {
    data: { suppliers: suppliers.map((s) => ({ ...s.toPublic(), gstNumber: s.gstNumber ?? null, city: s.location?.city ?? null, state: s.location?.state ?? null })) },
  });
}

export async function verifySupplier(req, res) {
  const { status, notes } = req.body;
  const supplier = await withTransaction(async (session) => {
    const doc = await Supplier.findOneAndUpdate(
      { _id: req.params.id, source: 'registration' },
      { $set: { verificationStatus: status } },
      { returnDocument: 'after', session },
    );
    if (!doc) throw ApiError.notFound('Supplier not found');
    await SupplierVerification.create(
      [{ supplier: doc._id, reviewedBy: req.user._id, status: status === 'verified' ? 'approved' : 'rejected', notes }],
      { session },
    );
    return doc;
  });
  if (supplier.user) {
    await notify([{ _id: supplier.user, role: 'supplier' }], { type: 'supplier_status', data: { status, supplierName: supplier.businessName }, link: '/supplier' });
  }
  sendSuccess(res, { message: status === 'verified' ? 'Supplier verified' : 'Supplier rejected', data: { supplier: supplier.toPublic() } });
}

export async function disableSupplier(req, res) {
  const supplier = await withTransaction(async (session) => {
    const doc = await Supplier.findByIdAndUpdate(req.params.id, { $set: { verificationStatus: 'disabled' } }, { returnDocument: 'after', session });
    if (!doc) throw ApiError.notFound('Supplier not found');
    await SupplierVerification.create([{ supplier: doc._id, reviewedBy: req.user._id, status: 'disabled', notes: req.body?.notes }], { session });
    return doc;
  });
  if (supplier.user) {
    await notify([{ _id: supplier.user, role: 'supplier' }], {
      type: 'supplier_status',
      data: { status: 'disabled', supplierName: supplier.businessName },
      link: '/supplier',
    });
  }
  sendSuccess(res, { message: 'Supplier disabled', data: { supplier: supplier.toPublic() } });
}
