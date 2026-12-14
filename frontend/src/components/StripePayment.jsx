import { useMemo, useState } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { Lock } from 'lucide-react';
import { Button } from './ui';
import { api, getErrorMessage } from '../services/api';
import { money } from '../utils/format';
import { useThemeStore } from '../store/uiStore';

const stripeCache = {};
const getStripe = (key) => (stripeCache[key] ??= loadStripe(key));

function PayForm({ orderId, amount, onPaid }) {
  const stripe = useStripe();
  const elements = useElements();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const pay = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setBusy(true);
    setError(null);
    const { error: stripeError } = await stripe.confirmPayment({
      elements,
      redirect: 'if_required',
      confirmParams: { return_url: `${window.location.origin}/order-success/${orderId}` },
    });
    if (stripeError) {
      setError(stripeError.message || 'Your payment could not be processed.');
      setBusy(false);
      return;
    }
    try {
      // The server re-checks the payment with Stripe before marking the order paid
      const { data } = await api.post(`/payments/stripe/orders/${orderId}/confirm`);
      onPaid(data.order);
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={pay} className="space-y-5">
      <PaymentElement options={{ layout: 'tabs' }} />
      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300" role="alert">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" className="w-full" loading={busy} disabled={!stripe}>
        <Lock className="h-4 w-4" /> Pay {money(amount)}
      </Button>
      <p className="text-center text-xs text-zinc-500">Payments are processed securely by Stripe. Card details never touch our servers.</p>
    </form>
  );
}

export default function StripePayment({ publishableKey, clientSecret, orderId, amount, onPaid }) {
  const theme = useThemeStore((s) => s.theme);
  const stripePromise = useMemo(() => getStripe(publishableKey), [publishableKey]);
  return (
    <Elements
      stripe={stripePromise}
      options={{
        clientSecret,
        appearance: { theme: theme === 'dark' ? 'night' : 'stripe', variables: { colorPrimary: '#be3a57', borderRadius: '12px', fontFamily: 'Inter, sans-serif' } },
      }}
    >
      <PayForm orderId={orderId} amount={amount} onPaid={onPaid} />
    </Elements>
  );
}
