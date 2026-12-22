import { Router } from 'express';
import * as m from '../controllers/marketplace.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { createLimiter } from '../middleware/rateLimiter.js';
import { validate, validObjectId } from '../middleware/validate.js';
import * as v from '../validators/marketplace.validators.js';

const orderLimiter = createLimiter({ windowMs: 15 * 60 * 1000, limit: 30, message: 'Too many orders in a short time. Please wait a few minutes.' });

/* /api/materials */
export const materialsRouter = Router().use(requireAuth);
materialsRouter.get('/categories', m.listCategories);
materialsRouter.get('/search', validate({ query: v.searchQuery }), m.searchMaterials);
materialsRouter.get('/listings/:id/price-history', validObjectId('id'), m.listingPriceHistory);
materialsRouter.get('/orders', requireRole('customer'), m.listOrders);
materialsRouter.post('/orders', requireRole('customer'), orderLimiter, validate({ body: v.orderSchema }), m.createOrder);
// Each order can only be cancelled once, and placing orders is rate-limited, so this needs no limiter of its own.
materialsRouter.post('/orders/:orderId/cancel', requireRole('customer'), validObjectId('orderId'), m.cancelOrder);
materialsRouter.get('/', validate({ query: v.materialListQuery }), m.listMaterials);

/* /api/suppliers */
export const suppliersRouter = Router().use(requireAuth);
// The supplier portal: only approved material suppliers (role 'supplier', signed in with their MS- ID).
const SUPPLIER = requireRole('supplier');
suppliersRouter.get('/mine', SUPPLIER, m.getMySupplier);
suppliersRouter.patch('/mine', SUPPLIER, validate({ body: v.supplierProfileSchema }), m.updateMySupplier);
suppliersRouter.get('/mine/materials', SUPPLIER, m.listMySupplierMaterials);
suppliersRouter.get('/mine/orders', SUPPLIER, validate({ query: v.supplierOrdersQuery }), m.listMySupplierOrders);
suppliersRouter.patch('/mine/orders/:orderId/status', SUPPLIER, validObjectId('orderId'), validate({ body: v.supplierOrderStatusSchema }), m.updateMySupplierOrder);
// Admin verification queue (declared before /:id so 'admin' isn't read as an id).
suppliersRouter.get('/admin/pending', requireRole('admin'), validate({ query: v.supplierStatusQuery }), m.listSuppliersByStatus);
suppliersRouter.patch('/:id/verify', requireRole('admin'), validObjectId('id'), validate({ body: v.verifySchema }), m.verifySupplier);
suppliersRouter.patch('/:id/disable', requireRole('admin'), validObjectId('id'), validate({ body: v.disableSchema }), m.disableSupplier);
suppliersRouter.get('/:id', validObjectId('id'), m.getSupplier);
suppliersRouter.get('/:id/materials', validObjectId('id'), m.getSupplierMaterials);
suppliersRouter.get('/:id/reviews', validObjectId('id'), m.listReviews);
suppliersRouter.post('/:id/reviews', requireRole('customer'), validObjectId('id'), validate({ body: v.reviewSchema }), m.addReview);

/* /api/supplier-materials (a supplier managing their own catalog) */
export const supplierMaterialsRouter = Router().use(requireAuth, requireRole('supplier'));
supplierMaterialsRouter.post('/', validate({ body: v.supplierMaterialSchema }), m.addSupplierMaterial);
supplierMaterialsRouter.post('/:id/price', validObjectId('id'), validate({ body: v.priceSchema }), m.addPrice);
supplierMaterialsRouter.patch('/:id/stock', validObjectId('id'), validate({ body: v.stockSchema }), m.updateStock);
