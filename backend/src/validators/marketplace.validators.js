import { z } from 'zod';
import { STOCK_STATUSES } from '../models/marketplace.js';
import { email, objectId, optionalObjectId, optionalText, phoneRequired, phoneOptional, requiredText } from './common.js';

const isBlank = (v) => v === '' || v === null || v === undefined;
const optional = (schema) => z.preprocess((v) => (isBlank(v) ? undefined : v), schema.optional());
const money = z.coerce.number({ error: 'Enter a valid price' }).min(0, 'Price cannot be negative').max(1e9);

export const searchQuery = z.object({
  q: optional(z.string().trim().max(120)),
  lat: optional(z.coerce.number().min(-90).max(90)),
  lng: optional(z.coerce.number().min(-180).max(180)),
  radiusKm: optional(z.union([z.literal('all'), z.coerce.number().int().min(1).max(2000)])),
  state: optional(z.string().trim().max(80)),
  district: optional(z.string().trim().max(80)),
  city: optional(z.string().trim().max(80)),
  pincode: optional(z.string().trim().regex(/^\d{6}$/, 'Enter a 6-digit pincode')),
  categoryId: optionalObjectId,
  inStockOnly: optional(z.enum(['true', 'false'])),
  deliveryOnly: optional(z.enum(['true', 'false'])),
  minRating: optional(z.coerce.number().min(0).max(5)),
  sort: optional(z.enum(['distance', 'price', 'rating', 'stock', 'delivery'])),
  page: optional(z.coerce.number().int().min(1).max(1000)),
  pageSize: optional(z.coerce.number().int().min(1).max(200)),
});

export const materialListQuery = z.object({
  q: optional(z.string().trim().max(120)),
  categoryId: optionalObjectId,
  pageSize: optional(z.coerce.number().int().min(1).max(200)),
});

export const orderSchema = z.object({
  supplierId: objectId('Choose a supplier'),
  items: z
    .array(
      z.object({
        supplierMaterialId: objectId('Invalid item'),
        quantity: z.coerce.number().int('Quantity must be a whole number').min(1, 'Quantity must be at least 1').max(100000),
      }),
    )
    .min(1, 'Add at least one item')
    .max(50, 'Too many items in one order'),
});

export const reviewSchema = z.object({
  rating: z.coerce.number().int('Rating must be a whole number').min(1, 'Rating must be from 1 to 5').max(5, 'Rating must be from 1 to 5'),
  comment: optionalText(1000),
});

export const supplierRegisterSchema = z.object({
  businessName: requiredText('Enter a business name', 200),
  ownerName: optionalText(160),
  phone: phoneRequired,
  whatsapp: phoneOptional,
  email: optional(email),
  gstNumber: optional(
    z.string().trim().toUpperCase().regex(/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/, 'Enter a valid 15-character GSTIN'),
  ),
  description: optionalText(2000),
  supplierType: optionalText(60),
  deliveryAvailable: z.preprocess((v) => v === true || v === 'true', z.boolean()).optional().default(false),
  deliveryRadiusKm: optional(z.coerce.number().int().min(0).max(1000)),
  address: optionalText(240),
  state: optionalText(80),
  district: optionalText(80),
  city: optionalText(80),
  pincode: optional(z.string().trim().regex(/^\d{6}$/, 'Enter a 6-digit pincode')),
  latitude: z.coerce.number({ error: 'Set your business location' }).min(-90).max(90),
  longitude: z.coerce.number({ error: 'Set your business location' }).min(-180).max(180),
});

export const supplierMaterialSchema = z.object({
  materialId: objectId('Choose a material'),
  brand: optionalText(120),
  productName: requiredText('Enter a product name', 200),
  specification: optionalText(2000),
  grade: optionalText(80),
  unit: requiredText('Enter a unit', 40),
  minimumOrderQuantity: z.coerce.number().int().min(1).max(100000).optional().default(1),
  price: money,
  quantity: optional(z.coerce.number().min(0, 'Quantity cannot be negative').max(1e9)),
  stockStatus: z.enum(STOCK_STATUSES).optional().default('UNKNOWN'),
});

export const priceSchema = z.object({
  price: money,
  bulkPrice: optional(money),
  minimumQuantity: z.coerce.number().int().min(1).optional().default(1),
  gstIncluded: z.boolean().optional().default(true),
  unit: optionalText(40),
});

export const supplierStatusQuery = z.object({
  status: z.enum(['pending', 'verified', 'rejected', 'disabled']).optional().default('pending'),
});
export const verifySchema = z.object({
  status: z.enum(['verified', 'rejected'], { error: 'status must be verified or rejected' }),
  notes: optionalText(1000),
});
export const disableSchema = z.object({ notes: optionalText(1000) });
