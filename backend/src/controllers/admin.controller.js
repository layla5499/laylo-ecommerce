import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { ApiError } from '../utils/ApiError.js';
import { pageMeta, paginate, toPublicUser } from '../utils/helpers.js';
import { getSettings } from '../services/settings.service.js';

// Revenue = captured payments minus refunds (cash-on-delivery counts once collected).
const REVENUE_STATUSES = Prisma.sql`('PAID','PARTIALLY_REFUNDED','REFUNDED')`;

const num = (v) => Number(v ?? 0);

async function revenueTotal(from, to) {
  const rows = await prisma.$queryRaw`
    SELECT COALESCE(SUM(p."amount" - p."amountRefunded"), 0) AS revenue
    FROM "Payment" p JOIN "Order" o ON o."id" = p."orderId"
    WHERE p."status"::text IN ${REVENUE_STATUSES}
      AND o."createdAt" >= (${from}::timestamptz AT TIME ZONE 'UTC') AND o."createdAt" < (${to}::timestamptz AT TIME ZONE 'UTC')`;
  return num(rows[0]?.revenue);
}

async function bestSellers(from, to, take = 5) {
  const rows = await prisma.$queryRaw`
    SELECT oi."productId" AS "productId", MAX(oi."productName") AS name, MAX(oi."imageUrl") AS "imageUrl",
           SUM(oi."quantity")::int AS units, SUM(oi."lineTotal")::bigint AS revenue
    FROM "OrderItem" oi JOIN "Order" o ON o."id" = oi."orderId"
    WHERE o."status" NOT IN ('CANCELLED','REFUNDED') AND o."createdAt" >= (${from}::timestamptz AT TIME ZONE 'UTC') AND o."createdAt" < (${to}::timestamptz AT TIME ZONE 'UTC')
    GROUP BY oi."productId"
    ORDER BY units DESC
    LIMIT ${take}`;
  return rows.map((r) => ({ ...r, revenue: num(r.revenue) }));
}

export async function dashboard(req, res) {
  const epoch = new Date(0);
  const now = new Date(Date.now() + 60_000);
  const yearAgo = new Date();
  yearAgo.setUTCMonth(yearAgo.getUTCMonth() - 11, 1);
  yearAgo.setUTCHours(0, 0, 0, 0);
  const monthStart = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1));

  const [revenue, monthRevenue, totalOrders, totalCustomers, totalProducts, statusCounts, lowStock, recentOrders, monthly, top] =
    await Promise.all([
      revenueTotal(epoch, now),
      revenueTotal(monthStart, now),
      prisma.order.count(),
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
      prisma.product.count(),
      prisma.order.groupBy({ by: ['status'], _count: true }),
      prisma.product.findMany({
        where: { stock: { lte: prisma.product.fields.lowStockThreshold } },
        orderBy: { stock: 'asc' },
        take: 8,
        select: { id: true, name: true, sku: true, stock: true, lowStockThreshold: true, images: { take: 1, select: { url: true } } },
      }),
      prisma.order.findMany({ orderBy: { createdAt: 'desc' }, take: 8, include: { user: { select: { name: true, email: true } } } }),
      prisma.$queryRaw`
        SELECT to_char(date_trunc('month', o."createdAt"), 'YYYY-MM') AS month,
               COALESCE(SUM(p."amount" - p."amountRefunded"), 0)::bigint AS revenue,
               COUNT(DISTINCT o."id")::int AS orders
        FROM "Order" o JOIN "Payment" p ON p."orderId" = o."id"
        WHERE p."status"::text IN ${REVENUE_STATUSES} AND o."createdAt" >= (${yearAgo}::timestamptz AT TIME ZONE 'UTC')
        GROUP BY 1 ORDER BY 1`,
      bestSellers(epoch, now, 5),
    ]);

  // Fill in empty months so the chart always shows 12 points
  const months = [];
  for (let i = 0; i < 12; i++) {
    const d = new Date(yearAgo);
    d.setUTCMonth(yearAgo.getUTCMonth() + i);
    const key = d.toISOString().slice(0, 7);
    const row = monthly.find((m) => m.month === key);
    months.push({ month: key, revenue: num(row?.revenue), orders: row?.orders ?? 0 });
  }
  const counts = Object.fromEntries(statusCounts.map((s) => [s.status, s._count]));
  res.json({
    stats: {
      revenue,
      monthRevenue,
      totalOrders,
      totalCustomers,
      totalProducts,
      pendingOrders: (counts.PENDING ?? 0) + (counts.PROCESSING ?? 0),
      completedOrders: counts.DELIVERED ?? 0,
      cancelledOrders: (counts.CANCELLED ?? 0) + (counts.REFUNDED ?? 0),
      lowStockCount: await prisma.product.count({ where: { stock: { lte: prisma.product.fields.lowStockThreshold } } }),
    },
    statusCounts: counts,
    monthlyRevenue: months,
    bestSellers: top,
    lowStock,
    recentOrders,
  });
}

export async function analytics(req, res) {
  const to = req.query.to ? new Date(req.query.to) : new Date();
  to.setUTCHours(23, 59, 59, 999);
  const from = req.query.from ? new Date(req.query.from) : new Date(to.getTime() - 29 * 86400000);
  from.setUTCHours(0, 0, 0, 0);
  if (from > to) throw ApiError.badRequest('"From" date must be before "To" date');
  const days = Math.ceil((to - from) / 86400000);
  const bucket = days > 120 ? 'month' : days > 45 ? 'week' : 'day';
  const fmt = bucket === 'month' ? 'YYYY-MM' : 'YYYY-MM-DD';

  const [series, ordersByStatus, byCategory, top, customers, newCustomers, paymentMix, aov] = await Promise.all([
    prisma.$queryRaw`
      SELECT to_char(date_trunc(${bucket}, o."createdAt"), ${fmt}) AS period,
             COUNT(DISTINCT o."id")::int AS orders,
             COALESCE(SUM(CASE WHEN p."status"::text IN ${REVENUE_STATUSES} THEN p."amount" - p."amountRefunded" ELSE 0 END), 0)::bigint AS revenue
      FROM "Order" o LEFT JOIN "Payment" p ON p."orderId" = o."id"
      WHERE o."createdAt" BETWEEN (${from}::timestamptz AT TIME ZONE 'UTC') AND (${to}::timestamptz AT TIME ZONE 'UTC')
      GROUP BY 1 ORDER BY 1`,
    prisma.order.groupBy({ by: ['status'], where: { createdAt: { gte: from, lte: to } }, _count: true }),
    prisma.$queryRaw`
      SELECT c."name" AS category, SUM(oi."lineTotal")::bigint AS revenue, SUM(oi."quantity")::int AS units
      FROM "OrderItem" oi
      JOIN "Order" o ON o."id" = oi."orderId"
      JOIN "Product" pr ON pr."id" = oi."productId"
      JOIN "Category" c ON c."id" = pr."categoryId"
      WHERE o."status" NOT IN ('CANCELLED','REFUNDED') AND o."createdAt" BETWEEN (${from}::timestamptz AT TIME ZONE 'UTC') AND (${to}::timestamptz AT TIME ZONE 'UTC')
      GROUP BY c."name" ORDER BY revenue DESC`,
    bestSellers(from, to, 10),
    prisma.$queryRaw`
      SELECT COUNT(*)::int AS buyers, COUNT(*) FILTER (WHERE n > 1)::int AS repeat
      FROM (SELECT o."userId", COUNT(*) AS n FROM "Order" o
            WHERE o."status" NOT IN ('CANCELLED') AND o."createdAt" BETWEEN (${from}::timestamptz AT TIME ZONE 'UTC') AND (${to}::timestamptz AT TIME ZONE 'UTC')
            GROUP BY o."userId") t`,
    prisma.user.count({ where: { role: 'CUSTOMER', createdAt: { gte: from, lte: to } } }),
    prisma.order.groupBy({ by: ['paymentProvider'], where: { createdAt: { gte: from, lte: to } }, _count: true, _sum: { total: true } }),
    prisma.order.aggregate({ where: { createdAt: { gte: from, lte: to }, status: { notIn: ['CANCELLED', 'REFUNDED'] } }, _avg: { total: true }, _count: true }),
  ]);

  const revenue = series.reduce((s, r) => s + num(r.revenue), 0);
  res.json({
    range: { from, to, bucket },
    summary: {
      revenue,
      orders: series.reduce((s, r) => s + r.orders, 0),
      averageOrderValue: Math.round(aov._avg.total ?? 0),
      newCustomers,
      buyers: customers[0]?.buyers ?? 0,
      repeatBuyers: customers[0]?.repeat ?? 0,
    },
    series: series.map((r) => ({ period: r.period, orders: r.orders, revenue: num(r.revenue) })),
    ordersByStatus: ordersByStatus.map((s) => ({ status: s.status, count: s._count })),
    revenueByCategory: byCategory.map((r) => ({ category: r.category, revenue: num(r.revenue), units: r.units })),
    topProducts: top,
    paymentMix: paymentMix.map((p) => ({ provider: p.paymentProvider, orders: p._count, total: p._sum.total ?? 0 })),
  });
}

/** Lightweight notification feed for the admin top bar. */
export async function notifications(req, res) {
  const since = new Date(Date.now() - 7 * 86400000);
  const [newOrders, lowStock, messages] = await Promise.all([
    prisma.order.findMany({ where: { status: 'PENDING', createdAt: { gte: since } }, orderBy: { createdAt: 'desc' }, take: 5, select: { id: true, orderNumber: true, total: true, createdAt: true } }),
    prisma.product.findMany({ where: { stock: { lte: prisma.product.fields.lowStockThreshold } }, take: 5, orderBy: { stock: 'asc' }, select: { id: true, name: true, stock: true } }),
    prisma.contactMessage.findMany({ where: { isRead: false }, orderBy: { createdAt: 'desc' }, take: 5, select: { id: true, name: true, subject: true, createdAt: true } }),
  ]);
  const items = [
    ...newOrders.map((o) => ({ type: 'order', id: o.id, title: `New order ${o.orderNumber}`, link: `/admin/orders/${o.id}`, createdAt: o.createdAt })),
    ...lowStock.map((p) => ({ type: 'stock', id: p.id, title: `${p.name}: ${p.stock === 0 ? 'out of stock' : `${p.stock} left`}`, link: `/admin/products/${p.id}/edit` })),
    ...messages.map((m) => ({ type: 'message', id: m.id, title: `Message from ${m.name}: ${m.subject}`, link: '/admin/messages', createdAt: m.createdAt })),
  ];
  res.json({ notifications: items, count: items.length });
}

// ---------- Customers ----------
export async function listCustomers(req, res) {
  const { page, limit, skip } = paginate(req.query, { defaultLimit: 20 });
  const search = req.query.search ? String(req.query.search).slice(0, 100) : '';
  const role = ['CUSTOMER', 'ADMIN'].includes(req.query.role) ? req.query.role : undefined;
  const where = {
    ...(role ? { role } : {}),
    ...(search ? { OR: [{ name: { contains: search, mode: 'insensitive' } }, { email: { contains: search, mode: 'insensitive' } }] } : {}),
  };
  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take: limit, include: { _count: { select: { orders: true } } } }),
  ]);
  const spent = await prisma.order.groupBy({
    by: ['userId'],
    where: { userId: { in: users.map((u) => u.id) }, paymentStatus: 'PAID' },
    _sum: { total: true },
  });
  res.json({
    customers: users.map((u) => ({
      ...toPublicUser(u),
      isActive: u.isActive,
      lastLoginAt: u.lastLoginAt,
      orderCount: u._count.orders,
      totalSpent: spent.find((s) => s.userId === u.id)?._sum.total ?? 0,
    })),
    pagination: pageMeta(total, page, limit),
  });
}

export async function getCustomer(req, res) {
  const user = await prisma.user.findUnique({
    where: { id: req.params.id },
    include: {
      addresses: true,
      orders: { orderBy: { createdAt: 'desc' }, take: 50, include: { _count: { select: { items: true } } } },
      _count: { select: { reviews: true, wishlist: true } },
    },
  });
  if (!user) throw ApiError.notFound('Customer not found');
  const spent = await prisma.order.aggregate({ where: { userId: user.id, paymentStatus: 'PAID' }, _sum: { total: true } });
  res.json({
    customer: {
      ...toPublicUser(user),
      isActive: user.isActive,
      lastLoginAt: user.lastLoginAt,
      addresses: user.addresses,
      orders: user.orders,
      reviewCount: user._count.reviews,
      wishlistCount: user._count.wishlist,
      totalSpent: spent._sum.total ?? 0,
    },
  });
}

export async function updateCustomer(req, res) {
  if (req.params.id === req.user.id && (req.body.role === 'CUSTOMER' || req.body.isActive === false)) {
    throw ApiError.badRequest('You cannot remove your own admin access or disable your own account');
  }
  const data = { ...req.body };
  // Disabling an account or changing its role signs it out everywhere
  const user = await prisma.user.update({ where: { id: req.params.id }, data: { ...data, tokenVersion: { increment: 1 } } });
  res.json({ customer: { ...toPublicUser(user), isActive: user.isActive } });
}

// ---------- Coupons ----------
export async function listCoupons(req, res) {
  const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: 'desc' }, include: { _count: { select: { redemptions: true } } } });
  res.json({ coupons });
}

export async function createCoupon(req, res) {
  const coupon = await prisma.coupon.create({ data: req.body });
  res.status(201).json({ coupon });
}

export async function updateCoupon(req, res) {
  const coupon = await prisma.coupon.update({ where: { id: req.params.id }, data: req.body });
  res.json({ coupon });
}

export async function toggleCoupon(req, res) {
  const existing = await prisma.coupon.findUnique({ where: { id: req.params.id } });
  if (!existing) throw ApiError.notFound('Coupon not found');
  const coupon = await prisma.coupon.update({ where: { id: existing.id }, data: { isActive: !existing.isActive } });
  res.json({ coupon });
}

export async function deleteCoupon(req, res) {
  await prisma.coupon.delete({ where: { id: req.params.id } });
  res.json({ message: 'Coupon deleted' });
}

// ---------- Settings ----------
export async function getAdminSettings(req, res) {
  res.json({ settings: await getSettings() });
}

export async function updateSettings(req, res) {
  await getSettings();
  const settings = await prisma.storeSettings.update({ where: { id: 1 }, data: req.body });
  res.json({ settings });
}

// ---------- Messages & newsletter ----------
export async function listMessages(req, res) {
  const messages = await prisma.contactMessage.findMany({ orderBy: { createdAt: 'desc' }, take: 200 });
  const subscribers = await prisma.newsletterSubscriber.count();
  res.json({ messages, subscribers });
}

export async function markMessageRead(req, res) {
  const message = await prisma.contactMessage.update({ where: { id: req.params.id }, data: { isRead: true } });
  res.json({ message });
}

export async function deleteMessage(req, res) {
  await prisma.contactMessage.delete({ where: { id: req.params.id } });
  res.json({ message: 'Message deleted' });
}
