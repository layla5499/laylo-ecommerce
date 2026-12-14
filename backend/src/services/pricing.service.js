// All price, discount, shipping and tax calculations happen here, on the server,
// from database values. Prices sent by the client are never trusted.
import { prisma } from '../config/prisma.js';
import { ApiError } from '../utils/ApiError.js';
import { getSettings } from './settings.service.js';

export const lineKeyOf = (productId, variantId) => `${productId}:${variantId || 'base'}`;

const productInclude = {
  images: { orderBy: { position: 'asc' }, take: 1 },
  variants: true,
};

/**
 * Resolves requested cart lines against the database.
 * @param {{productId:string, variantId?:string|null, quantity:number}[]} items
 * @returns lines with authoritative prices + a list of problems (missing, inactive, out of stock)
 */
export async function resolveLines(items, db = prisma) {
  const ids = [...new Set(items.map((i) => i.productId))];
  const products = await db.product.findMany({ where: { id: { in: ids } }, include: productInclude });
  const byId = new Map(products.map((p) => [p.id, p]));
  const lines = [];
  const issues = [];

  for (const item of items) {
    const product = byId.get(item.productId);
    if (!product || !product.isActive) {
      issues.push({ productId: item.productId, variantId: item.variantId ?? null, message: 'This product is no longer available' });
      continue;
    }
    let variant = null;
    if (product.variants.length > 0) {
      variant = product.variants.find((v) => v.id === item.variantId);
      if (!variant) {
        issues.push({ productId: product.id, variantId: item.variantId ?? null, message: `Please choose an option for ${product.name}` });
        continue;
      }
    } else if (item.variantId) {
      issues.push({ productId: product.id, variantId: item.variantId, message: `Option no longer available for ${product.name}` });
      continue;
    }
    const available = variant ? Math.min(variant.stock, product.stock) : product.stock;
    const unitPrice = variant?.price ?? product.price;
    const quantity = Math.max(1, Math.floor(item.quantity));
    if (available <= 0) {
      issues.push({ productId: product.id, variantId: variant?.id ?? null, message: `${product.name} is out of stock` });
    } else if (quantity > available) {
      issues.push({ productId: product.id, variantId: variant?.id ?? null, message: `Only ${available} left of ${product.name}` });
    }
    lines.push({
      productId: product.id,
      variantId: variant?.id ?? null,
      name: product.name,
      slug: product.slug,
      sku: variant?.sku ?? product.sku,
      size: variant?.size ?? null,
      color: variant?.color ?? null,
      imageUrl: product.images[0]?.url ?? null,
      unitPrice,
      compareAtPrice: product.compareAtPrice,
      quantity,
      available,
      lineTotal: unitPrice * quantity,
    });
  }
  return { lines, issues };
}

/** Validates a coupon for a user and subtotal. Throws ApiError with a helpful message if invalid. */
export async function validateCoupon(code, { userId, subtotal }, db = prisma) {
  if (!code) return null;
  const coupon = await db.coupon.findUnique({ where: { code: code.trim().toUpperCase() } });
  const now = new Date();
  if (!coupon || !coupon.isActive) throw ApiError.badRequest('This coupon code is not valid');
  if (coupon.startsAt && coupon.startsAt > now) throw ApiError.badRequest('This coupon is not active yet');
  if (coupon.expiresAt && coupon.expiresAt < now) throw ApiError.badRequest('This coupon has expired');
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) throw ApiError.badRequest('This coupon has reached its usage limit');
  if (subtotal < coupon.minOrderAmount) {
    throw ApiError.badRequest(`This coupon requires a minimum order of $${(coupon.minOrderAmount / 100).toFixed(2)}`);
  }
  if (userId) {
    const used = await db.couponRedemption.count({ where: { couponId: coupon.id, userId } });
    if (used >= coupon.perUserLimit) throw ApiError.badRequest('You have already used this coupon');
  }
  return coupon;
}

export const couponDiscount = (coupon, subtotal) => {
  if (!coupon) return 0;
  let amount = coupon.type === 'PERCENTAGE' ? Math.round((subtotal * coupon.value) / 100) : coupon.value;
  if (coupon.maxDiscount) amount = Math.min(amount, coupon.maxDiscount);
  return Math.min(amount, subtotal);
};

export const shippingFeeFor = (settings, deliveryMethod, discountedSubtotal) => {
  if (discountedSubtotal <= 0) return 0;
  if (deliveryMethod === 'EXPRESS') return settings.expressShippingFee;
  return discountedSubtotal >= settings.freeShippingThreshold ? 0 : settings.standardShippingFee;
};

/** Full server-side quote for a set of lines. */
export async function quote({ items, couponCode, deliveryMethod = 'STANDARD', userId }, db = prisma) {
  const settings = await getSettings(db);
  const { lines, issues } = await resolveLines(items, db);
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  let coupon = null;
  let couponError = null;
  if (couponCode) {
    try {
      coupon = await validateCoupon(couponCode, { userId, subtotal }, db);
    } catch (e) {
      couponError = e.message;
    }
  }
  const discount = couponDiscount(coupon, subtotal);
  const shippingFee = shippingFeeFor(settings, deliveryMethod, subtotal - discount);
  const tax = Math.round(((subtotal - discount) * settings.taxRate) / 100);
  return {
    lines,
    issues,
    coupon: coupon ? { code: coupon.code, type: coupon.type, value: coupon.value, description: coupon.description } : null,
    couponError,
    currency: settings.currency,
    deliveryMethod,
    subtotal,
    discount,
    shippingFee,
    tax,
    total: subtotal - discount + shippingFee + tax,
    freeShippingThreshold: settings.freeShippingThreshold,
    shippingOptions: {
      STANDARD: shippingFeeFor(settings, 'STANDARD', subtotal - discount),
      EXPRESS: shippingFeeFor(settings, 'EXPRESS', subtotal - discount),
    },
  };
}
