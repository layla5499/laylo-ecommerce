// Public storefront endpoints: settings, homepage sections, coupons, newsletter, contact.
import { prisma } from '../config/prisma.js';
import { getSettings } from '../services/settings.service.js';
import { validateCoupon, couponDiscount } from '../services/pricing.service.js';
import { productListInclude, serializeProduct } from './product.controller.js';

export async function publicSettings(req, res) {
  const s = await getSettings();
  res.json({ settings: s });
}

/** Everything the homepage needs in one request. */
export async function homepage(req, res) {
  const active = { isActive: true };
  const now = new Date();
  const [featured, bestSellers, newArrivals, flashSale, deals, categories, brands] = await Promise.all([
    prisma.product.findMany({ where: { ...active, isFeatured: true }, include: productListInclude, orderBy: { updatedAt: 'desc' }, take: 8 }),
    prisma.product.findMany({ where: active, include: productListInclude, orderBy: [{ soldCount: 'desc' }], take: 8 }),
    prisma.product.findMany({ where: active, include: productListInclude, orderBy: { createdAt: 'desc' }, take: 8 }),
    prisma.product.findMany({
      where: { ...active, flashSaleEndsAt: { gt: now }, compareAtPrice: { not: null } },
      include: productListInclude,
      orderBy: { flashSaleEndsAt: 'asc' },
      take: 8,
    }),
    prisma.product.findMany({ where: { ...active, compareAtPrice: { not: null } }, include: productListInclude, orderBy: { updatedAt: 'desc' }, take: 4 }),
    prisma.category.findMany({ orderBy: { name: 'asc' }, include: { _count: { select: { products: { where: active } } } } }),
    prisma.brand.findMany({ orderBy: { name: 'asc' } }),
  ]);
  res.json({
    featured: featured.map(serializeProduct),
    bestSellers: bestSellers.map(serializeProduct),
    newArrivals: newArrivals.map(serializeProduct),
    flashSale: flashSale.map(serializeProduct),
    flashSaleEndsAt: flashSale[0]?.flashSaleEndsAt ?? null,
    deals: deals.map(serializeProduct),
    categories: categories.map(({ _count, ...c }) => ({ ...c, productCount: _count.products })),
    brands,
  });
}

export async function validateCouponHandler(req, res) {
  const subtotal = req.body.subtotal ?? 0;
  const coupon = await validateCoupon(req.body.code, { userId: req.user?.id, subtotal });
  res.json({
    coupon: { code: coupon.code, type: coupon.type, value: coupon.value, description: coupon.description, minOrderAmount: coupon.minOrderAmount },
    discount: couponDiscount(coupon, subtotal),
  });
}

export async function subscribeNewsletter(req, res) {
  await prisma.newsletterSubscriber.upsert({ where: { email: req.body.email }, update: {}, create: { email: req.body.email } });
  res.status(201).json({ message: 'Thanks for subscribing!' });
}

export async function submitContact(req, res) {
  await prisma.contactMessage.create({ data: req.body });
  res.status(201).json({ message: 'Thanks for reaching out! We will get back to you within 1-2 business days.' });
}
