// Payment provider registry. To add a provider (e.g. PayPal), implement the same
// interface as stripeProvider/codProvider, add it to the PaymentProvider enum in
// schema.prisma and register it here.
import { stripeProvider } from './stripe.provider.js';

export const codProvider = {
  name: 'COD',
  isEnabled: () => true,
  async createPayment() {
    return { providerPaymentId: null, clientSecret: null, status: 'PENDING' };
  },
  async cancel() {},
  // Cash refunds happen offline; the admin records them in the dashboard.
  async refund() {
    return { refundId: null, status: 'succeeded' };
  },
};

const providers = { STRIPE: stripeProvider, COD: codProvider };

export const getProvider = (name) => providers[name];

export const availablePaymentMethods = () =>
  Object.values(providers)
    .filter((p) => p.isEnabled())
    .map((p) => p.name);
