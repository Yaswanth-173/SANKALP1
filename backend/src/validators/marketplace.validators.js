import { z } from 'zod';
import { STOCK_STATUSES } from '../models/marketplace.js';
import { objectId, optionalObjectId, optionalText, phoneRequired, phoneOptional, requiredText } from './common.js';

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
  // Where the supplier should bring it. projectId (optional) must be one of the buyer's projects.
  delivery: z.object(
    {
      projectId: optionalObjectId,
      address: requiredText('Enter the delivery address', 300),
      phone: phoneRequired,
      note: optionalText(300),
    },
    { error: 'Add a delivery address and phone number' },
  ),
});

export const reviewSchema = z.object({
  rating: z.coerce.number().int('Rating must be a whole number').min(1, 'Rating must be from 1 to 5').max(5, 'Rating must be from 1 to 5'),
  comment: optionalText(1000),
});

/** What an approved supplier can change on their listing (name, GSTIN and location go through the admin). */
export const supplierProfileSchema = z
  .object({
    phone: phoneRequired.optional(),
    whatsapp: phoneOptional,
    description: optionalText(2000),
    supplierType: optionalText(60),
    deliveryAvailable: z.boolean().optional(),
    deliveryRadiusKm: z.preprocess((v) => (v === '' ? null : v), z.coerce.number().int().min(0).max(1000).nullable().optional()),
    minimumOrderValue: z.preprocess((v) => (v === '' ? null : v), z.coerce.number().min(0).max(1e9).nullable().optional()),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'Nothing to update' });

export const supplierOrdersQuery = z.object({
  status: z.preprocess((v) => (v === '' ? undefined : v), z.enum(['placed', 'confirmed', 'delivered', 'cancelled']).optional()),
});

export const supplierOrderStatusSchema = z.object({
  status: z.enum(['confirmed', 'delivered', 'cancelled'], { error: 'Choose confirmed, delivered or cancelled' }),
});

export const stockSchema = z
  .object({
    available: z.boolean().optional(),
    stockStatus: z.enum(STOCK_STATUSES).optional(),
    // null = stop tracking an exact quantity.
    quantity: z.preprocess((v) => (v === '' ? null : v), z.coerce.number().min(0, 'Quantity cannot be negative').max(1e9).nullable().optional()),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'Nothing to update' });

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
