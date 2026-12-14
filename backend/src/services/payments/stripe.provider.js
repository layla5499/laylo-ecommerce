import Stripe from 'stripe';
import { config } from '../../config/env.js';
import { ApiError } from '../../utils/ApiError.js';

let client = null;
export const getStripe = () => {
  if (!config.stripeEnabled) throw new ApiError(503, 'Card payments are not configured on this store yet. Please choose Cash on Delivery.');
  if (!client) client = new Stripe(config.STRIPE_SECRET_KEY);
  return client;
};

export const stripeProvider = {
  name: 'STRIPE',
  isEnabled: () => config.stripeEnabled,

  /** Creates (idempotently) a PaymentIntent for the order. */
  async createPayment(order) {
    const stripe = getStripe();
    const intent = await stripe.paymentIntents.create(
      {
        amount: order.total,
        currency: order.currency.toLowerCase(),
        automatic_payment_methods: { enabled: true },
        receipt_email: order.contactEmail,
        description: `LAYLA order ${order.orderNumber}`,
        metadata: { orderId: order.id, orderNumber: order.orderNumber },
      },
      { idempotencyKey: `order-${order.id}-intent` },
    );
    return { providerPaymentId: intent.id, clientSecret: intent.client_secret, status: 'PENDING' };
  },

  async retrieve(providerPaymentId) {
    return getStripe().paymentIntents.retrieve(providerPaymentId);
  },

  async getClientSecret(providerPaymentId) {
    const intent = await getStripe().paymentIntents.retrieve(providerPaymentId);
    return intent.client_secret;
  },

  async cancel(providerPaymentId) {
    try {
      await getStripe().paymentIntents.cancel(providerPaymentId);
    } catch (err) {
      // Already succeeded/cancelled intents cannot be cancelled; that's fine here.
      console.warn('[stripe] cancel intent:', err.message);
    }
  },

  async refund(payment, amount) {
    const refund = await getStripe().refunds.create(
      { payment_intent: payment.providerPaymentId, amount },
      { idempotencyKey: `refund-${payment.id}-${payment.amountRefunded}-${amount}` },
    );
    return { refundId: refund.id, status: refund.status };
  },

  constructWebhookEvent(rawBody, signature) {
    if (!config.STRIPE_WEBHOOK_SECRET) throw new ApiError(503, 'Stripe webhook secret is not configured');
    return getStripe().webhooks.constructEvent(rawBody, signature, config.STRIPE_WEBHOOK_SECRET);
  },
};
