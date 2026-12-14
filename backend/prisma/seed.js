import 'dotenv/config';
// Development seed: wipes and recreates demo data.
// Admin credentials come from SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD in backend/.env.
// Demo customers use SEED_CUSTOMER_PASSWORD. Nothing is hardcoded.
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import slugifyLib from 'slugify';
import { brands, categories, products, reviewTemplates } from './seed-data.js';

const prisma = new PrismaClient();
const slugify = (s) => slugifyLib(s, { lower: true, strict: true });

if (process.env.NODE_ENV === 'production' && process.env.ALLOW_PRODUCTION_SEED !== 'true') {
  console.error('Refusing to wipe a production database. Set ALLOW_PRODUCTION_SEED=true if you really mean it.');
  process.exit(1);
}

const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@layla.local').toLowerCase();
const adminPassword = process.env.SEED_ADMIN_PASSWORD;
const customerPassword = process.env.SEED_CUSTOMER_PASSWORD;
if (!adminPassword || !customerPassword) {
  console.error('Set SEED_ADMIN_PASSWORD and SEED_CUSTOMER_PASSWORD in backend/.env before seeding.');
  process.exit(1);
}

// Deterministic pseudo-random generator so the demo data is stable between runs
let seed = 42;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const int = (min, max) => Math.floor(rand() * (max - min + 1)) + min;

const customers = [
  { name: 'Amina Hassan', email: 'amina@example.com', city: 'London', country: 'United Kingdom' },
  { name: 'Daniel Okafor', email: 'daniel@example.com', city: 'Manchester', country: 'United Kingdom' },
  { name: 'Sofia Rossi', email: 'sofia@example.com', city: 'New York', country: 'United States' },
  { name: 'Liam Chen', email: 'liam@example.com', city: 'Toronto', country: 'Canada' },
  { name: 'Fatima Ali', email: 'fatima@example.com', city: 'Dubai', country: 'United Arab Emirates' },
  { name: 'Noah Williams', email: 'noah@example.com', city: 'Austin', country: 'United States' },
  { name: 'Hana Yusuf', email: 'hana@example.com', city: 'Nairobi', country: 'Kenya' },
  { name: 'Lucas Martin', email: 'lucas@example.com', city: 'Paris', country: 'France' },
];

async function wipe() {
  // Order matters because of foreign keys
  await prisma.$transaction([
    prisma.webhookEvent.deleteMany(),
    prisma.couponRedemption.deleteMany(),
    prisma.payment.deleteMany(),
    prisma.orderEvent.deleteMany(),
    prisma.orderItem.deleteMany(),
    prisma.order.deleteMany(),
    prisma.cartItem.deleteMany(),
    prisma.cart.deleteMany(),
    prisma.wishlist.deleteMany(),
    prisma.review.deleteMany(),
    prisma.productVariant.deleteMany(),
    prisma.productImage.deleteMany(),
    prisma.product.deleteMany(),
    prisma.category.deleteMany(),
    prisma.brand.deleteMany(),
    prisma.coupon.deleteMany(),
    prisma.shippingAddress.deleteMany(),
    prisma.user.deleteMany(),
    prisma.newsletterSubscriber.deleteMany(),
    prisma.contactMessage.deleteMany(),
    prisma.storeSettings.deleteMany(),
  ]);
}

async function main() {
  console.log('Seeding database...');
  await wipe();

  await prisma.storeSettings.create({
    data: {
      id: 1,
      storeName: 'LAYLA',
      tagline: 'Curated essentials for modern living',
      contactEmail: 'support@layla.example',
      contactPhone: '+1 (555) 010-2030',
      address: '120 Market Street, Suite 400, San Francisco, CA 94105 (sample address)',
      currency: 'USD',
      freeShippingThreshold: 10000,
      standardShippingFee: 799,
      expressShippingFee: 1999,
      taxRate: 0,
      announcement: 'Free standard shipping on orders over $100 · Use code WELCOME10 for 10% off your first order',
      heroBanners: [
        {
          title: 'The New Season Edit',
          subtitle: 'Discover curated fashion, tech and home essentials, designed to elevate every day.',
          imageUrl: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1800&q=80',
          ctaLabel: 'Shop the collection',
          ctaLink: '/shop',
        },
        {
          title: 'Sound, Reimagined',
          subtitle: 'Premium audio with up to 20% off for a limited time.',
          imageUrl: 'https://images.unsplash.com/photo-1484704849700-f032a568e944?auto=format&fit=crop&w=1800&q=80',
          ctaLabel: 'Shop electronics',
          ctaLink: '/shop?category=electronics',
        },
        {
          title: 'Make Home Your Sanctuary',
          subtitle: 'Hand-crafted lighting, linens and decor for calmer spaces.',
          imageUrl: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1800&q=80',
          ctaLabel: 'Explore Home & Living',
          ctaLink: '/shop?category=home-living',
        },
      ],
      socialLinks: { instagram: 'https://instagram.com', facebook: 'https://facebook.com', x: 'https://x.com' },
    },
  });

  // ---------- Users ----------
  const [adminHash, customerHash] = await Promise.all([bcrypt.hash(adminPassword, 12), bcrypt.hash(customerPassword, 12)]);
  await prisma.user.create({ data: { name: 'Store Admin', email: adminEmail, passwordHash: adminHash, role: 'ADMIN' } });
  const users = [];
  for (const [i, c] of customers.entries()) {
    const createdAt = new Date(Date.now() - int(20, 360) * 86400000);
    const user = await prisma.user.create({
      data: {
        name: c.name,
        email: c.email,
        passwordHash: customerHash,
        phone: `+1 555 01${String(i).padStart(2, '0')}`,
        createdAt,
        addresses: {
          create: {
            label: 'Home',
            fullName: c.name,
            phone: `+1 555 01${String(i).padStart(2, '0')}`,
            line1: `${int(10, 400)} ${pick(['High Street', 'Park Avenue', 'Oak Road', 'River Lane', 'Station Road'])}`,
            city: c.city,
            postalCode: `${int(10000, 99999)}`,
            country: c.country,
            isDefault: true,
          },
        },
      },
      include: { addresses: true },
    });
    users.push(user);
  }

  // ---------- Catalogue ----------
  const catMap = {};
  for (const c of categories) {
    catMap[c.name] = await prisma.category.create({ data: { name: c.name, slug: slugify(c.name), description: c.description, imageUrl: c.image } });
  }
  const brandMap = {};
  for (const b of brands) brandMap[b] = await prisma.brand.create({ data: { name: b, slug: slugify(b) } });

  const created = [];
  for (const [i, p] of products.entries()) {
    const slug = slugify(p.name);
    const skuBase = `LY-${slug.split('-').map((w) => w[0]).join('').toUpperCase().slice(0, 5)}-${String(i + 1).padStart(3, '0')}`;
    const variants = (p.variants || []).map((v, j) => ({ ...v, sku: `${skuBase}-${j + 1}` }));
    const stock = variants.length ? variants.reduce((s, v) => s + v.stock, 0) : p.stock;
    const product = await prisma.product.create({
      data: {
        name: p.name,
        slug,
        sku: skuBase,
        description: p.description,
        shortDescription: p.short,
        specifications: p.specs,
        price: p.price,
        compareAtPrice: p.compareAtPrice ?? null,
        stock,
        isFeatured: Boolean(p.featured),
        flashSaleEndsAt: p.flash ?? null,
        categoryId: catMap[p.category].id,
        brandId: brandMap[p.brand]?.id ?? null,
        createdAt: new Date(Date.now() - (products.length - i) * 2 * 86400000),
        images: { create: p.images.map((url, position) => ({ url, alt: p.name, position })) },
        variants: { create: variants },
      },
      include: { variants: true, images: true },
    });
    created.push(product);
  }

  // ---------- Coupons ----------
  await prisma.coupon.createMany({
    data: [
      { code: 'WELCOME10', description: '10% off your order', type: 'PERCENTAGE', value: 10, perUserLimit: 1 },
      { code: 'SAVE20', description: '$20 off orders over $150', type: 'FIXED', value: 2000, minOrderAmount: 15000, perUserLimit: 3 },
      { code: 'FLASH25', description: '25% off (max $50) for a limited time', type: 'PERCENTAGE', value: 25, maxDiscount: 5000, usageLimit: 200, perUserLimit: 1, expiresAt: new Date(Date.now() + 7 * 86400000) },
      { code: 'SUMMER15', description: 'Expired summer promotion', type: 'PERCENTAGE', value: 15, expiresAt: new Date(Date.now() - 30 * 86400000), isActive: false },
    ],
  });

  // ---------- Reviews ----------
  for (const product of created) {
    const n = int(2, 5);
    const reviewers = [...users].sort(() => rand() - 0.5).slice(0, n);
    for (const user of reviewers) {
      const t = pick(reviewTemplates);
      await prisma.review.create({
        data: { userId: user.id, productId: product.id, rating: t.rating, title: t.title, comment: t.comment, isVerifiedPurchase: rand() > 0.3, createdAt: new Date(Date.now() - int(1, 120) * 86400000) },
      });
    }
    const agg = await prisma.review.aggregate({ where: { productId: product.id }, _avg: { rating: true }, _count: true });
    await prisma.product.update({ where: { id: product.id }, data: { ratingAvg: Math.round((agg._avg.rating ?? 0) * 10) / 10, ratingCount: agg._count } });
  }

  // ---------- Historical orders (cash on delivery, spread over the last 12 months) ----------
  const statuses = ['DELIVERED', 'DELIVERED', 'DELIVERED', 'DELIVERED', 'SHIPPED', 'PROCESSING', 'PENDING', 'CANCELLED'];
  const inStock = created.filter((p) => p.stock > 0);
  for (let i = 0; i < 48; i++) {
    const user = pick(users);
    const address = user.addresses[0];
    const createdAt = new Date(Date.now() - int(0, 350) * 86400000 - int(0, 86400000));
    const status = i < 4 ? pick(['PENDING', 'PROCESSING']) : pick(statuses);
    const lines = [...inStock].sort(() => rand() - 0.5).slice(0, int(1, 3)).map((p) => {
      const variant = p.variants.length ? pick(p.variants) : null;
      const quantity = int(1, 2);
      const unitPrice = variant?.price ?? p.price;
      return {
        productId: p.id, variantId: variant?.id ?? null, productName: p.name, productSlug: p.slug, imageUrl: p.images[0]?.url ?? null,
        sku: variant?.sku ?? p.sku, size: variant?.size ?? null, color: variant?.color ?? null, unitPrice, quantity, lineTotal: unitPrice * quantity,
      };
    });
    const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
    const shippingFee = subtotal >= 10000 ? 0 : 799;
    const total = subtotal + shippingFee;
    const snapshot = { fullName: address.fullName, phone: address.phone, line1: address.line1, line2: null, city: address.city, state: null, postalCode: address.postalCode, country: address.country };
    const paid = status === 'DELIVERED';
    const events = [{ status: 'PENDING', note: 'Order placed', createdAt }];
    const flow = { PROCESSING: ['PROCESSING'], SHIPPED: ['PROCESSING', 'SHIPPED'], DELIVERED: ['PROCESSING', 'SHIPPED', 'DELIVERED'], CANCELLED: ['CANCELLED'] }[status] || [];
    flow.forEach((s, k) => events.push({ status: s, note: null, createdAt: new Date(createdAt.getTime() + (k + 1) * 86400000) }));

    await prisma.order.create({
      data: {
        orderNumber: `LY-${createdAt.toISOString().slice(0, 10).replace(/-/g, '')}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
        userId: user.id,
        status,
        paymentStatus: paid ? 'PAID' : status === 'CANCELLED' ? 'CANCELLED' : 'PENDING',
        paymentProvider: 'COD',
        contactEmail: user.email,
        contactPhone: address.phone,
        shippingAddress: snapshot,
        billingAddress: snapshot,
        subtotal, shippingFee, total, discount: 0, tax: 0,
        trackingNumber: ['SHIPPED', 'DELIVERED'].includes(status) ? `TRK${int(100000000, 999999999)}` : null,
        shippedAt: ['SHIPPED', 'DELIVERED'].includes(status) ? new Date(createdAt.getTime() + 2 * 86400000) : null,
        deliveredAt: status === 'DELIVERED' ? new Date(createdAt.getTime() + 3 * 86400000) : null,
        cancelledAt: status === 'CANCELLED' ? new Date(createdAt.getTime() + 86400000) : null,
        stockRestoredAt: status === 'CANCELLED' ? new Date(createdAt.getTime() + 86400000) : null,
        createdAt,
        items: { create: lines },
        events: { create: events },
        payments: { create: { provider: 'COD', amount: total, currency: 'USD', status: paid ? 'PAID' : status === 'CANCELLED' ? 'CANCELLED' : 'PENDING', createdAt } },
      },
    });
    if (status !== 'CANCELLED') {
      for (const l of lines) await prisma.product.update({ where: { id: l.productId }, data: { soldCount: { increment: l.quantity } } });
    }
  }

  // Wishlists
  for (const user of users.slice(0, 4)) {
    for (const p of [...created].sort(() => rand() - 0.5).slice(0, 3)) {
      await prisma.wishlist.create({ data: { userId: user.id, productId: p.id } });
    }
  }

  await prisma.contactMessage.create({
    data: { name: 'Sofia Rossi', email: 'sofia@example.com', subject: 'Gift wrapping', message: 'Hi! Do you offer gift wrapping for orders shipped directly to a friend?' },
  });

  console.log(`Seed complete: ${created.length} products, ${categories.length} categories, ${brands.length} brands, ${users.length} customers, 48 orders.`);
  console.log(`Admin login: ${adminEmail} (password from SEED_ADMIN_PASSWORD in backend/.env)`);
  console.log(`Demo customer login: ${customers[0].email} (password from SEED_CUSTOMER_PASSWORD)`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
