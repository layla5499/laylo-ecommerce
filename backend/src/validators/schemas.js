import { z } from 'zod';

const trimmed = (min = 1, max = 200) => z.string().trim().min(min).max(max);
const optionalText = (max = 2000) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v === '' ? null : v));
const email = z.string().trim().toLowerCase().email('Please enter a valid email address').max(254);
const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128)
  .regex(/[A-Za-z]/, 'Password must contain a letter')
  .regex(/[0-9]/, 'Password must contain a number');
const cents = z.coerce.number().int().min(0).max(100_000_000);
const id = z.string().trim().min(1).max(64);
const bool = z.union([z.boolean(), z.enum(['true', 'false']).transform((v) => v === 'true')]);

export const idParam = z.object({ id });

// ---------- Auth & profile ----------
export const registerSchema = z.object({ name: trimmed(2, 80), email, password });
export const loginSchema = z.object({ email, password: z.string().min(1, 'Password is required').max(128) });
export const forgotSchema = z.object({ email });
export const resetSchema = z.object({ token: z.string().trim().min(20).max(200), password });
export const changePasswordSchema = z.object({ currentPassword: z.string().min(1).max(128), newPassword: password });
export const updateProfileSchema = z.object({
  name: trimmed(2, 80).optional(),
  email: email.optional(),
  phone: optionalText(30),
  avatarUrl: z.string().url().max(500).optional().nullable(),
});

// ---------- Addresses ----------
export const addressSchema = z.object({
  label: optionalText(40),
  fullName: trimmed(2, 100),
  phone: trimmed(5, 30),
  line1: trimmed(3, 200),
  line2: optionalText(200),
  city: trimmed(2, 100),
  state: optionalText(100),
  postalCode: trimmed(2, 20),
  country: trimmed(2, 100),
  isDefault: z.boolean().optional(),
});

// ---------- Catalog ----------
export const productQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  search: z.string().trim().max(100).optional(),
  category: z.string().trim().max(100).optional(),
  brand: z.string().trim().max(500).optional(), // comma-separated slugs
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  inStock: bool.optional(),
  featured: bool.optional(),
  onSale: bool.optional(),
  flashSale: bool.optional(),
  sort: z.enum(['newest', 'price-asc', 'price-desc', 'popular', 'rating', 'name']).optional(),
  ids: z.string().max(2000).optional(),
  includeInactive: bool.optional(),
  lowStock: bool.optional(),
  status: z.enum(['active', 'inactive']).optional(),
});

const variantSchema = z.object({
  id: id.optional(),
  sku: trimmed(1, 64),
  size: optionalText(40),
  color: optionalText(40),
  colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional().nullable().or(z.literal('').transform(() => null)),
  price: cents.optional().nullable(),
  stock: z.coerce.number().int().min(0).max(1_000_000),
});

const imageSchema = z.object({
  url: z.string().trim().min(1).max(1000),
  publicId: z.string().max(300).optional().nullable(),
  alt: optionalText(200),
});

export const productSchema = z
  .object({
    name: trimmed(2, 160),
    slug: z.string().trim().max(180).optional(),
    description: trimmed(10, 10000),
    shortDescription: optionalText(300),
    specifications: z.record(z.string().max(80), z.string().max(500)).optional().default({}),
    sku: trimmed(1, 64),
    price: cents.refine((v) => v > 0, 'Price must be greater than zero'),
    compareAtPrice: cents.optional().nullable(),
    stock: z.coerce.number().int().min(0).max(1_000_000).default(0),
    lowStockThreshold: z.coerce.number().int().min(0).max(10000).default(5),
    isActive: z.boolean().default(true),
    isFeatured: z.boolean().default(false),
    flashSaleEndsAt: z.coerce.date().optional().nullable(),
    categoryId: id,
    brandId: id.optional().nullable().or(z.literal('').transform(() => null)),
    images: z.array(imageSchema).max(12).optional(),
    variants: z.array(variantSchema).max(100).optional(),
  })
  .refine((p) => !p.compareAtPrice || p.compareAtPrice > p.price, {
    message: 'Original price must be higher than the selling price',
    path: ['compareAtPrice'],
  });

export const productUpdateSchema = productSchema;

export const stockSchema = z.object({ stock: z.coerce.number().int().min(0).max(1_000_000) });

export const categorySchema = z.object({
  name: trimmed(2, 80),
  description: optionalText(500),
  imageUrl: z.string().trim().max(1000).optional().nullable(),
});

export const brandSchema = z.object({
  name: trimmed(1, 80),
  logoUrl: z.string().trim().max(1000).optional().nullable(),
});

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  title: optionalText(120),
  comment: trimmed(3, 2000),
});

// ---------- Cart & checkout ----------
const quantity = z.coerce.number().int().min(1, 'Quantity must be at least 1').max(99, 'Maximum 99 per item');

export const cartAddSchema = z.object({
  productId: id,
  variantId: id.optional().nullable(),
  quantity: quantity.default(1),
});
export const cartUpdateSchema = z.object({ quantity });
export const cartMergeSchema = z.object({
  items: z.array(z.object({ productId: id, variantId: id.optional().nullable(), quantity })).max(100),
});
export const quoteSchema = z.object({
  items: z.array(z.object({ productId: id, variantId: id.optional().nullable(), quantity })).max(100).optional(),
  couponCode: z.string().trim().max(40).optional().nullable(),
  deliveryMethod: z.enum(['STANDARD', 'EXPRESS']).default('STANDARD'),
});
export const couponValidateSchema = z.object({
  code: z.string().trim().min(1).max(40),
  subtotal: z.coerce.number().int().min(0).optional(),
});

const orderAddress = addressSchema.omit({ label: true, isDefault: true });
export const createOrderSchema = z
  .object({
    contactEmail: email.optional(),
    contactPhone: z.string().trim().max(30).optional(),
    shippingAddressId: id.optional(),
    shippingAddress: orderAddress.optional(),
    saveAddress: z.boolean().optional(),
    billingSameAsShipping: z.boolean().default(true),
    billingAddress: orderAddress.optional(),
    deliveryMethod: z.enum(['STANDARD', 'EXPRESS']).default('STANDARD'),
    paymentMethod: z.enum(['STRIPE', 'COD']),
    couponCode: z.string().trim().max(40).optional().nullable(),
    notes: optionalText(500),
  })
  .refine((o) => o.shippingAddressId || o.shippingAddress, { message: 'Shipping address is required', path: ['shippingAddress'] })
  .refine((o) => o.billingSameAsShipping || o.billingAddress, { message: 'Billing address is required', path: ['billingAddress'] });

// ---------- Admin ----------
export const orderStatusSchema = z.object({
  status: z.enum(['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']),
  note: optionalText(300),
  trackingNumber: z.string().trim().max(100).optional(),
});
export const refundSchema = z.object({ amount: cents.optional(), note: optionalText(300) });

export const couponSchema = z
  .object({
    code: z.string().trim().toUpperCase().min(3).max(40).regex(/^[A-Z0-9_-]+$/, 'Use letters, numbers, dashes or underscores'),
    description: optionalText(200),
    type: z.enum(['PERCENTAGE', 'FIXED']),
    value: z.coerce.number().int().min(1),
    minOrderAmount: cents.default(0),
    maxDiscount: cents.optional().nullable(),
    usageLimit: z.coerce.number().int().min(1).optional().nullable(),
    perUserLimit: z.coerce.number().int().min(1).max(100).default(1),
    startsAt: z.coerce.date().optional().nullable(),
    expiresAt: z.coerce.date().optional().nullable(),
    isActive: z.boolean().default(true),
  })
  .refine((c) => c.type !== 'PERCENTAGE' || c.value <= 100, { message: 'Percentage must be between 1 and 100', path: ['value'] })
  .refine((c) => !c.startsAt || !c.expiresAt || c.expiresAt > c.startsAt, { message: 'Expiry must be after the start date', path: ['expiresAt'] });

export const userAdminUpdateSchema = z.object({
  role: z.enum(['CUSTOMER', 'ADMIN']).optional(),
  isActive: z.boolean().optional(),
});

export const settingsSchema = z.object({
  storeName: trimmed(1, 80).optional(),
  tagline: optionalText(160),
  logoUrl: z.string().trim().max(1000).optional().nullable(),
  contactEmail: z.string().trim().email().max(254).optional().nullable().or(z.literal('').transform(() => null)),
  contactPhone: optionalText(40),
  address: optionalText(300),
  currency: z.string().trim().length(3).toUpperCase().optional(),
  freeShippingThreshold: cents.optional(),
  standardShippingFee: cents.optional(),
  expressShippingFee: cents.optional(),
  taxRate: z.coerce.number().min(0).max(50).optional(),
  announcement: optionalText(200),
  heroBanners: z
    .array(
      z.object({
        title: trimmed(1, 120),
        subtitle: optionalText(300),
        imageUrl: z.string().trim().min(1).max(1000),
        ctaLabel: optionalText(40),
        ctaLink: optionalText(300),
      }),
    )
    .max(6)
    .optional(),
  socialLinks: z.record(z.string().max(30), z.string().max(300)).optional(),
});

export const analyticsQuerySchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

export const newsletterSchema = z.object({ email });
export const contactSchema = z.object({
  name: trimmed(2, 100),
  email,
  subject: trimmed(2, 150),
  message: trimmed(10, 5000),
});
