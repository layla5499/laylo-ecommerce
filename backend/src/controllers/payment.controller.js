import { prisma } from '../config/prisma.js';
import { config } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { availablePaymentMethods } from '../services/payments/index.js';
import { stripeProvider } from '../services/payments/stripe.provider.js';
import { markPaymentFailed, markPaymentSucceeded } from '../services/order.service.js';

/** Public payment configuration — publishable key only, never secrets. */
export function paymentConfig(req, res) {
  res.json({
    methods: availablePaymentMethods(),
    stripePublishableKey: config.stripeEnabled ? config.STRIPE_PUBLISHABLE_KEY : null,
  });
}

/**
 * Called by the client after Stripe.js confirms a payment. The client is not trusted:
 * the server re-fetches the PaymentIntent from Stripe and verifies it before updating the order.
 */
export async function confirmStripePayment(req, res) {
  const order = await prisma.order.findFirst({ where: { id: req.params.id, userId: req.user.id }, include: { payments: true } });
  if (!order) throw ApiError.notFound('Order not found');
  const payment = order.payments.find((p) => p.provider === 'STRIPE' && p.providerPaymentId);
  if (!payment) throw ApiError.badRequest('No card payment found for this order');

  const intent = await stripeProvider.retrieve(payment.providerPaymentId);
  if (intent.metadata?.orderId !== order.id) throw ApiError.badRequest('Payment does not belong to this order');
  if (intent.status === 'succeeded') {
    await markPaymentSucceeded({ providerPaymentId: intent.id, amount: intent.amount_received || intent.amount, currency: intent.currency });
  } else if (intent.status === 'requires_payment_method' && intent.last_payment_error) {
    await markPaymentFailed({ providerPaymentId: intent.id, reason: intent.last_payment_error.message });
  }
  const fresh = await prisma.order.findUnique({ where: { id: order.id }, select: { id: true, orderNumber: true, status: true, paymentStatus: true } });
  res.json({ order: fresh, intentStatus: intent.status });
}

/**
 * Stripe webhook. Mounted with express.raw() so the signature can be verified against
 * the exact bytes Stripe sent. Each event id is recorded so retries are processed once.
 */
export async function stripeWebhook(req, res) {
  let event;
  try {
    event = stripeProvider.constructWebhookEvent(req.body, req.get('stripe-signature'));
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw ApiError.badRequest(`Webhook signature verification failed`);
  }

  const seen = await prisma.webhookEvent.findUnique({ where: { id: event.id } });
  if (seen) return res.json({ received: true, duplicate: true });

  const obj = event.data.object;
  switch (event.type) {
    case 'payment_intent.succeeded':
      await markPaymentSucceeded({ providerPaymentId: obj.id, amount: obj.amount_received || obj.amount, currency: obj.currency });
      break;
    case 'payment_intent.payment_failed':
      await markPaymentFailed({ providerPaymentId: obj.id, reason: obj.last_payment_error?.message });
      break;
    default:
      break; // Other events are acknowledged but not used
  }
  await prisma.webhookEvent.create({ data: { id: event.id, provider: 'STRIPE', type: event.type } }).catch(() => {});
  res.json({ received: true });
}
