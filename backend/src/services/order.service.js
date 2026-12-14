import { prisma } from '../config/prisma.js';
import { ApiError } from '../utils/ApiError.js';
import { generateOrderNumber } from '../utils/helpers.js';
import { quote, validateCoupon } from './pricing.service.js';
import { getProvider } from './payments/index.js';
import { sendOrderConfirmationEmail, sendOrderStatusEmail } from './email.service.js';

export const orderInclude = {
  items: true,
  payments: { orderBy: { createdAt: 'desc' } },
  events: { orderBy: { createdAt: 'asc' } },
};

/** Allowed admin status transitions. */
export const STATUS_TRANSITIONS = {
  PENDING: ['PROCESSING', 'CANCELLED'],
  PROCESSING: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
  REFUNDED: [],
};

/** Reserves stock atomically; throws if any line can no longer be fulfilled. */
async function reserveStock(tx, lines) {
  for (const l of lines) {
    const p = await tx.product.updateMany({
      where: { id: l.productId, isActive: true, stock: { gte: l.quantity } },
      data: { stock: { decrement: l.quantity }, soldCount: { increment: l.quantity } },
    });
    if (p.count !== 1) throw ApiError.conflict(`Sorry, ${l.name} just sold out or has fewer items left than requested`);
    if (l.variantId) {
      const v = await tx.productVariant.updateMany({
        where: { id: l.variantId, stock: { gte: l.quantity } },
        data: { stock: { decrement: l.quantity } },
      });
      if (v.count !== 1) throw ApiError.conflict(`Sorry, the selected option of ${l.name} just sold out`);
    }
  }
}

/** Returns reserved stock to inventory exactly once per order. */
async function restoreStock(tx, orderId) {
  const claimed = await tx.order.updateMany({ where: { id: orderId, stockRestoredAt: null }, data: { stockRestoredAt: new Date() } });
  if (claimed.count !== 1) return;
  const items = await tx.orderItem.findMany({ where: { orderId } });
  for (const it of items) {
    if (it.productId) {
      await tx.product.updateMany({
        where: { id: it.productId },
        data: { stock: { increment: it.quantity }, soldCount: { decrement: it.quantity } },
      });
    }
    if (it.variantId) {
      await tx.productVariant.updateMany({ where: { id: it.variantId }, data: { stock: { increment: it.quantity } } });
    }
  }
  // Release the coupon so the customer may use it again
  const redemption = await tx.couponRedemption.findUnique({ where: { orderId } });
  if (redemption) {
    await tx.couponRedemption.delete({ where: { id: redemption.id } });
    await tx.coupon.update({ where: { id: redemption.couponId }, data: { usedCount: { decrement: 1 } } });
  }
}

/**
 * Creates an order from the user's server-side cart.
 * Prices, discounts, shipping and stock are all validated and computed server-side
 * inside a single transaction.
 */
export async function createOrder(user, input) {
  const provider = getProvider(input.paymentMethod);
  if (!provider || !provider.isEnabled()) throw ApiError.badRequest('This payment method is not available');

  const cart = await prisma.cart.findUnique({ where: { userId: user.id }, include: { items: true } });
  if (!cart || cart.items.length === 0) throw ApiError.badRequest('Your cart is empty');

  // Resolve shipping address: a saved one (must belong to the user) or a new one
  let shipping = input.shippingAddress;
  if (input.shippingAddressId) {
    const saved = await prisma.shippingAddress.findFirst({ where: { id: input.shippingAddressId, userId: user.id } });
    if (!saved) throw ApiError.badRequest('Shipping address not found');
    shipping = saved;
  }
  if (!shipping) throw ApiError.badRequest('Shipping address is required');
  const pick = (a) => ({
    fullName: a.fullName, phone: a.phone, line1: a.line1, line2: a.line2 || null,
    city: a.city, state: a.state || null, postalCode: a.postalCode, country: a.country,
  });
  const shippingAddress = pick(shipping);
  const billingAddress = input.billingSameAsShipping || !input.billingAddress ? shippingAddress : pick(input.billingAddress);

  const order = await prisma.$transaction(
    async (tx) => {
      const q = await quote(
        {
          items: cart.items.map((i) => ({ productId: i.productId, variantId: i.variantId, quantity: i.quantity })),
          couponCode: input.couponCode,
          deliveryMethod: input.deliveryMethod,
          userId: user.id,
        },
        tx,
      );
      if (q.issues.length) throw new ApiError(409, q.issues[0].message, q.issues);
      if (q.lines.length === 0) throw ApiError.badRequest('Your cart is empty');
      if (input.couponCode && q.couponError) throw ApiError.badRequest(q.couponError);

      await reserveStock(tx, q.lines);

      let coupon = null;
      if (q.coupon) {
        coupon = await validateCoupon(q.coupon.code, { userId: user.id, subtotal: q.subtotal }, tx);
        const claimed = await tx.coupon.updateMany({
          where: { id: coupon.id, ...(coupon.usageLimit !== null ? { usedCount: { lt: coupon.usageLimit } } : {}) },
          data: { usedCount: { increment: 1 } },
        });
        if (claimed.count !== 1) throw ApiError.badRequest('This coupon has reached its usage limit');
      }

      const created = await tx.order.create({
        data: {
          orderNumber: generateOrderNumber(),
          userId: user.id,
          paymentProvider: input.paymentMethod,
          deliveryMethod: input.deliveryMethod,
          contactEmail: input.contactEmail || user.email,
          contactPhone: input.contactPhone || shippingAddress.phone,
          shippingAddress,
          billingAddress,
          subtotal: q.subtotal,
          discount: q.discount,
          shippingFee: q.shippingFee,
          tax: q.tax,
          total: q.total,
          currency: q.currency,
          couponCode: q.coupon?.code ?? null,
          notes: input.notes || null,
          items: {
            create: q.lines.map((l) => ({
              productId: l.productId,
              variantId: l.variantId,
              productName: l.name,
              productSlug: l.slug,
              imageUrl: l.imageUrl,
              sku: l.sku,
              size: l.size,
              color: l.color,
              unitPrice: l.unitPrice,
              quantity: l.quantity,
              lineTotal: l.lineTotal,
            })),
          },
          events: { create: { status: 'PENDING', note: 'Order placed' } },
        },
      });

      if (coupon) {
        await tx.couponRedemption.create({ data: { couponId: coupon.id, userId: user.id, orderId: created.id, amount: q.discount } });
      }
      // Optionally save the new address to the user's address book
      if (!input.shippingAddressId && input.saveAddress) {
        await tx.shippingAddress.create({ data: { ...shippingAddress, userId: user.id } });
      }
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      return created;
    },
    { timeout: 15000 },
  );

  // Start payment outside the DB transaction (network call)
  let payment;
  try {
    payment = await provider.createPayment(order);
  } catch (err) {
    await cancelOrder(order.id, { note: 'Payment could not be started', notify: false });
    if (err instanceof ApiError) throw err;
    console.error('[payment] create failed:', err.message);
    throw new ApiError(502, 'We could not start the payment. Your cart items were released, please try again.');
  }
  await prisma.payment.create({
    data: {
      orderId: order.id,
      provider: input.paymentMethod,
      providerPaymentId: payment.providerPaymentId,
      amount: order.total,
      currency: order.currency,
      status: 'PENDING',
    },
  });

  if (input.paymentMethod === 'COD') sendOrderConfirmationEmail(order).catch(() => {});

  const full = await prisma.order.findUnique({ where: { id: order.id }, include: orderInclude });
  return { order: full, clientSecret: payment.clientSecret };
}

/**
 * Marks a payment as paid after it has been verified with the provider.
 * Idempotent: repeated calls (webhook retries + client confirmation) do nothing extra.
 */
export async function markPaymentSucceeded({ providerPaymentId, amount, currency }) {
  const payment = await prisma.payment.findUnique({ where: { providerPaymentId }, include: { order: true } });
  if (!payment) return { handled: false, reason: 'unknown payment' };
  if (payment.status === 'PAID' || payment.status === 'REFUNDED' || payment.status === 'PARTIALLY_REFUNDED') {
    return { handled: true, alreadyProcessed: true };
  }
  if (amount !== payment.order.total || currency.toUpperCase() !== payment.order.currency.toUpperCase()) {
    console.error(`[payment] amount mismatch for order ${payment.order.orderNumber}`);
    await prisma.payment.update({ where: { id: payment.id }, data: { status: 'FAILED', failureReason: 'Amount mismatch' } });
    return { handled: false, reason: 'amount mismatch' };
  }
  const order = await prisma.$transaction(async (tx) => {
    const updated = await tx.payment.updateMany({ where: { id: payment.id, status: { in: ['PENDING', 'FAILED'] } }, data: { status: 'PAID', failureReason: null } });
    if (updated.count !== 1) return null;
    const isCancelled = payment.order.status === 'CANCELLED';
    const o = await tx.order.update({
      where: { id: payment.orderId },
      data: {
        paymentStatus: 'PAID',
        ...(payment.order.status === 'PENDING' ? { status: 'PROCESSING' } : {}),
        events: { create: { status: isCancelled ? 'CANCELLED' : 'PROCESSING', note: 'Payment received' } },
      },
    });
    return o;
  });
  if (order?.status === 'CANCELLED') {
    // Paid after the order was cancelled (e.g. abandoned-order cleanup): give the money back
    await refundOrder(order.id, { note: 'Automatic refund: payment arrived after cancellation', finalStatus: 'CANCELLED' }).catch((e) =>
      console.error('[payment] auto-refund failed', e.message),
    );
  } else if (order) {
    sendOrderConfirmationEmail(order).catch(() => {});
  }
  return { handled: true };
}

export async function markPaymentFailed({ providerPaymentId, reason }) {
  await prisma.payment.updateMany({
    where: { providerPaymentId, status: 'PENDING' },
    data: { status: 'FAILED', failureReason: reason?.slice(0, 300) || 'Payment failed' },
  });
  const payment = await prisma.payment.findUnique({ where: { providerPaymentId } });
  if (payment) await prisma.order.updateMany({ where: { id: payment.orderId, paymentStatus: 'PENDING' }, data: { paymentStatus: 'FAILED' } });
}

/** Cancels an order, returns stock, cancels/refunds the payment as appropriate. */
export async function cancelOrder(orderId, { note = 'Order cancelled', notify = true } = {}) {
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { payments: true } });
  if (!order) throw ApiError.notFound('Order not found');
  if (['SHIPPED', 'DELIVERED'].includes(order.status)) throw ApiError.badRequest('Shipped orders cannot be cancelled. Please request a return instead.');
  if (order.status === 'CANCELLED' || order.status === 'REFUNDED') return order;

  const payment = order.payments[0];
  if (payment?.provider === 'STRIPE' && payment.providerPaymentId) {
    if (payment.status === 'PAID') {
      await refundOrder(orderId, { note: 'Refund for cancelled order', finalStatus: 'CANCELLED' });
    } else {
      await getProvider('STRIPE').cancel(payment.providerPaymentId);
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    await restoreStock(tx, orderId);
    await tx.payment.updateMany({ where: { orderId, status: { in: ['PENDING', 'FAILED'] } }, data: { status: 'CANCELLED' } });
    const fresh = await tx.order.findUnique({ where: { id: orderId } });
    return tx.order.update({
      where: { id: orderId },
      data: {
        status: 'CANCELLED',
        cancelledAt: new Date(),
        paymentStatus: fresh.paymentStatus === 'PENDING' || fresh.paymentStatus === 'FAILED' ? 'CANCELLED' : fresh.paymentStatus,
        events: { create: { status: 'CANCELLED', note } },
      },
      include: orderInclude,
    });
  });
  if (notify) sendOrderStatusEmail(updated).catch(() => {});
  return updated;
}

/** Refunds a paid order fully or partially through its payment provider. */
export async function refundOrder(orderId, { amount, note, finalStatus } = {}) {
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { payments: true } });
  if (!order) throw ApiError.notFound('Order not found');
  const payment = order.payments.find((p) => ['PAID', 'PARTIALLY_REFUNDED'].includes(p.status));
  if (!payment) throw ApiError.badRequest('This order has no captured payment to refund');
  const refundable = payment.amount - payment.amountRefunded;
  const value = amount ?? refundable;
  if (value <= 0 || value > refundable) throw ApiError.badRequest(`Refund amount must be between 0.01 and ${(refundable / 100).toFixed(2)}`);

  const provider = getProvider(payment.provider);
  try {
    await provider.refund(payment, value);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    console.error('[refund] provider error:', err.message);
    throw new ApiError(502, `The payment provider rejected the refund: ${err.message}`);
  }

  const totalRefunded = payment.amountRefunded + value;
  const full = totalRefunded >= payment.amount;
  return prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: payment.id },
      data: { amountRefunded: totalRefunded, status: full ? 'REFUNDED' : 'PARTIALLY_REFUNDED' },
    });
    // A full refund of an order that never shipped returns its items to stock
    if (full && !['SHIPPED', 'DELIVERED'].includes(order.status)) await restoreStock(tx, orderId);
    return tx.order.update({
      where: { id: orderId },
      data: {
        paymentStatus: full ? 'REFUNDED' : 'PARTIALLY_REFUNDED',
        ...(full ? { status: finalStatus || 'REFUNDED' } : {}),
        events: { create: { status: full ? finalStatus || 'REFUNDED' : order.status, note: note || `Refunded ${(value / 100).toFixed(2)} ${order.currency}` } },
      },
      include: orderInclude,
    });
  });
}

/** Admin status update with transition rules. */
export async function updateOrderStatus(orderId, { status, note, trackingNumber }) {
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { payments: true } });
  if (!order) throw ApiError.notFound('Order not found');
  if (status === order.status && trackingNumber !== undefined) {
    return prisma.order.update({ where: { id: orderId }, data: { trackingNumber }, include: orderInclude });
  }
  if (!STATUS_TRANSITIONS[order.status]?.includes(status)) {
    throw ApiError.badRequest(`Cannot change an order from ${order.status} to ${status}`);
  }
  if (status === 'CANCELLED') return cancelOrder(orderId, { note: note || 'Cancelled by store' });

  const payment = order.payments[0];
  if (status !== 'CANCELLED' && order.paymentProvider === 'STRIPE' && order.paymentStatus !== 'PAID') {
    throw ApiError.badRequest('This card order has not been paid yet and cannot be fulfilled');
  }

  const now = new Date();
  const updated = await prisma.$transaction(async (tx) => {
    // Cash on delivery is collected when the order is delivered
    if (status === 'DELIVERED' && payment?.provider === 'COD' && payment.status === 'PENDING') {
      await tx.payment.update({ where: { id: payment.id }, data: { status: 'PAID' } });
    }
    return tx.order.update({
      where: { id: orderId },
      data: {
        status,
        ...(trackingNumber !== undefined ? { trackingNumber } : {}),
        ...(status === 'SHIPPED' ? { shippedAt: now } : {}),
        ...(status === 'DELIVERED' ? { deliveredAt: now } : {}),
        ...(status === 'DELIVERED' && payment?.provider === 'COD' && payment.status === 'PENDING' ? { paymentStatus: 'PAID' } : {}),
        events: { create: { status, note: note || null } },
      },
      include: orderInclude,
    });
  });
  sendOrderStatusEmail(updated).catch(() => {});
  return updated;
}

/** Cancels card orders that were never paid, so their reserved stock is released. */
export async function releaseAbandonedOrders(maxAgeMinutes = 60) {
  const cutoff = new Date(Date.now() - maxAgeMinutes * 60 * 1000);
  const stale = await prisma.order.findMany({
    where: { paymentProvider: 'STRIPE', status: 'PENDING', paymentStatus: { in: ['PENDING', 'FAILED'] }, createdAt: { lt: cutoff } },
    select: { id: true },
  });
  for (const o of stale) {
    try {
      await cancelOrder(o.id, { note: 'Automatically cancelled: payment not completed', notify: false });
    } catch (err) {
      console.warn('[orders] could not release', o.id, err.message);
    }
  }
  return stale.length;
}
