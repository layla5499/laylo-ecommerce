import { prisma } from '../config/prisma.js';
import { ApiError } from '../utils/ApiError.js';
import { pageMeta, paginate } from '../utils/helpers.js';
import { cancelOrder, createOrder, orderInclude, refundOrder, updateOrderStatus } from '../services/order.service.js';
import { getProvider } from '../services/payments/index.js';

export async function placeOrder(req, res) {
  const { order, clientSecret } = await createOrder(req.user, req.body);
  res.status(201).json({ order, clientSecret });
}

export async function myOrders(req, res) {
  const { page, limit, skip } = paginate(req.query, { defaultLimit: 10, maxLimit: 50 });
  const valid = ['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED'];
  const where = { userId: req.user.id, ...(valid.includes(req.query.status) ? { status: req.query.status } : {}) };
  const [total, orders] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take: limit, include: { items: true } }),
  ]);
  res.json({ orders, pagination: pageMeta(total, page, limit) });
}

async function findOwnOrder(req) {
  const order = await prisma.order.findFirst({
    where: { OR: [{ id: req.params.id }, { orderNumber: req.params.id }], userId: req.user.id },
    include: orderInclude,
  });
  if (!order) throw ApiError.notFound('Order not found');
  return order;
}

export async function myOrder(req, res) {
  const order = await findOwnOrder(req);
  // Never expose provider internals to the customer
  const payments = order.payments.map(({ providerPaymentId: _p, ...p }) => p);
  res.json({ order: { ...order, payments } });
}

export async function cancelMyOrder(req, res) {
  const order = await findOwnOrder(req);
  if (!['PENDING', 'PROCESSING'].includes(order.status)) throw ApiError.badRequest('This order can no longer be cancelled');
  const updated = await cancelOrder(order.id, { note: 'Cancelled by customer' });
  res.json({ order: updated });
}

/** Returns the Stripe client secret so an unpaid card order can be paid (or retried). */
export async function paymentIntentForOrder(req, res) {
  const order = await findOwnOrder(req);
  if (order.paymentProvider !== 'STRIPE') throw ApiError.badRequest('This order is not paid by card');
  if (order.status === 'CANCELLED') throw ApiError.badRequest('This order was cancelled');
  if (order.paymentStatus === 'PAID') throw ApiError.badRequest('This order is already paid');
  const payment = order.payments.find((p) => p.providerPaymentId);
  if (!payment) throw ApiError.badRequest('No payment found for this order');
  const clientSecret = await getProvider('STRIPE').getClientSecret(payment.providerPaymentId);
  res.json({ clientSecret, amount: order.total, currency: order.currency });
}

// ---------- Admin ----------
export async function adminListOrders(req, res) {
  const { page, limit, skip } = paginate(req.query, { defaultLimit: 20, maxLimit: 100 });
  const { status, paymentStatus, search, from, to } = req.query;
  const where = {};
  const STATUSES = ['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED'];
  const PAY = ['PENDING', 'PAID', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED', 'CANCELLED'];
  if (STATUSES.includes(status)) where.status = status;
  if (PAY.includes(paymentStatus)) where.paymentStatus = paymentStatus;
  if (search) {
    const s = String(search).slice(0, 100);
    where.OR = [
      { orderNumber: { contains: s, mode: 'insensitive' } },
      { contactEmail: { contains: s, mode: 'insensitive' } },
      { user: { name: { contains: s, mode: 'insensitive' } } },
    ];
  }
  if (from || to) {
    where.createdAt = {};
    if (from && !isNaN(Date.parse(from))) where.createdAt.gte = new Date(from);
    if (to && !isNaN(Date.parse(to))) where.createdAt.lte = new Date(to);
  }
  const [total, orders, counts] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: { user: { select: { id: true, name: true, email: true } }, _count: { select: { items: true } } },
    }),
    prisma.order.groupBy({ by: ['status'], _count: true }),
  ]);
  res.json({
    orders,
    statusCounts: Object.fromEntries(counts.map((c) => [c.status, c._count])),
    pagination: pageMeta(total, page, limit),
  });
}

export async function adminGetOrder(req, res) {
  const order = await prisma.order.findUnique({
    where: { id: req.params.id },
    include: { ...orderInclude, user: { select: { id: true, name: true, email: true, phone: true } }, redemption: true },
  });
  if (!order) throw ApiError.notFound('Order not found');
  res.json({ order });
}

export async function adminUpdateStatus(req, res) {
  const order = await updateOrderStatus(req.params.id, req.body);
  res.json({ order });
}

export async function adminRefund(req, res) {
  const order = await refundOrder(req.params.id, req.body);
  res.json({ order });
}
