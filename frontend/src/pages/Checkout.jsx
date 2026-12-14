import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'react-toastify';
import { Banknote, CreditCard, Lock, MapPin, Plus, ShieldCheck, Truck, Zap } from 'lucide-react';
import { Button, Field, Modal, PageLoader } from '../components/ui';
import StripePayment from '../components/StripePayment';
import { CouponForm, SummaryLines } from './Cart';
import { useCartStore } from '../store/cartStore';
import { useAuthStore } from '../store/authStore';
import { useSettingsStore } from '../store/uiStore';
import { useApi, useDocumentTitle } from '../hooks/useApi';
import { api, getErrorMessage, imageUrl } from '../services/api';
import { cn, money } from '../utils/format';

export const addressFields = z.object({
  fullName: z.string().trim().min(2, 'Full name is required'),
  phone: z.string().trim().min(5, 'Phone number is required'),
  line1: z.string().trim().min(3, 'Address is required'),
  line2: z.string().trim().optional(),
  city: z.string().trim().min(2, 'City is required'),
  state: z.string().trim().optional(),
  postalCode: z.string().trim().min(2, 'Postal code is required'),
  country: z.string().trim().min(2, 'Country is required'),
});

export function AddressInputs({ register, errors, prefix = '' }) {
  const e = (k) => (prefix ? errors?.[prefix]?.[k] : errors?.[k])?.message;
  const r = (k) => register(prefix ? `${prefix}.${k}` : k);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Full name" required autoComplete="name" {...r('fullName')} error={e('fullName')} />
      <Field label="Phone" required type="tel" autoComplete="tel" {...r('phone')} error={e('phone')} />
      <Field className="sm:col-span-2" label="Address line 1" required autoComplete="address-line1" {...r('line1')} error={e('line1')} />
      <Field className="sm:col-span-2" label="Address line 2" autoComplete="address-line2" placeholder="Apartment, suite, etc. (optional)" {...r('line2')} error={e('line2')} />
      <Field label="City" required autoComplete="address-level2" {...r('city')} error={e('city')} />
      <Field label="State / Region" autoComplete="address-level1" {...r('state')} error={e('state')} />
      <Field label="Postal code" required autoComplete="postal-code" {...r('postalCode')} error={e('postalCode')} />
      <Field label="Country" required autoComplete="country-name" {...r('country')} error={e('country')} />
    </div>
  );
}

const schema = z
  .object({
    contactEmail: z.string().trim().email('Enter a valid email'),
    contactPhone: z.string().trim().optional(),
    shippingAddressId: z.string().optional(),
    shippingAddress: z.any().optional(),
    saveAddress: z.boolean().optional(),
    billingSameAsShipping: z.boolean(),
    billingAddress: z.any().optional(),
    notes: z.string().max(500).optional(),
  })
  .superRefine((v, ctx) => {
    const check = (key) => {
      const r = addressFields.safeParse(v[key] || {});
      if (!r.success) r.error.issues.forEach((i) => ctx.addIssue({ ...i, path: [key, ...i.path] }));
    };
    if (!v.shippingAddressId) check('shippingAddress');
    if (!v.billingSameAsShipping) check('billingAddress');
  });

function Section({ step, title, icon: Icon, children }) {
  return (
    <section className="card p-6">
      <h2 className="mb-5 flex items-center gap-3 text-lg font-semibold">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-900 text-sm text-white dark:bg-white dark:text-zinc-900">{step}</span>
        {title}
        {Icon && <Icon className="ml-auto h-5 w-5 text-zinc-400" />}
      </h2>
      {children}
    </section>
  );
}

export default function Checkout() {
  useDocumentTitle('Checkout');
  const user = useAuthStore((s) => s.user);
  const { items, totals, loaded, deliveryMethod, setDeliveryMethod, couponCode, refresh, reset: resetCart } = useCartStore();
  const paymentConfig = useSettingsStore((s) => s.paymentConfig);
  const { data: addrData, loading: addrLoading } = useApi('/account/addresses');
  const addresses = addrData?.addresses || [];
  const [useNew, setUseNew] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState(null);
  const [payment, setPayment] = useState(null); // { orderId, clientSecret, amount }
  const navigate = useNavigate();

  const { register, handleSubmit, setValue, watch, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { contactEmail: user?.email || '', contactPhone: user?.phone || '', billingSameAsShipping: true, saveAddress: true, shippingAddress: { fullName: user?.name || '' } },
  });
  const billingSame = watch('billingSameAsShipping');
  const selectedAddressId = watch('shippingAddressId');

  useEffect(() => {
    if (addrLoading) return;
    const def = addresses.find((a) => a.isDefault) || addresses[0];
    if (def && !useNew) setValue('shippingAddressId', def.id);
    if (!addresses.length) setUseNew(true);
  }, [addrLoading]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!paymentMethod && paymentConfig.methods.length) setPaymentMethod(paymentConfig.methods.includes('STRIPE') ? 'STRIPE' : 'COD');
  }, [paymentConfig, paymentMethod]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  if (!loaded) return <PageLoader />;
  if (items.length === 0 && !payment) return <Navigate to="/cart" replace />;

  const onSubmit = async (values) => {
    if (!paymentMethod) return toast.error('Please choose a payment method');
    const body = {
      contactEmail: values.contactEmail,
      contactPhone: values.contactPhone || undefined,
      deliveryMethod,
      paymentMethod,
      couponCode: couponCode || undefined,
      billingSameAsShipping: values.billingSameAsShipping,
      notes: values.notes || undefined,
      ...(useNew || !values.shippingAddressId ? { shippingAddress: values.shippingAddress, saveAddress: values.saveAddress } : { shippingAddressId: values.shippingAddressId }),
      ...(!values.billingSameAsShipping ? { billingAddress: values.billingAddress } : {}),
    };
    try {
      const { data } = await api.post('/orders', body);
      // The server has emptied the cart; navigate/open payment first, then sync the local cart
      if (paymentMethod === 'STRIPE' && data.clientSecret) {
        setPayment({ orderId: data.order.id, clientSecret: data.clientSecret, amount: data.order.total });
      } else {
        navigate(`/order-success/${data.order.id}`, { replace: true });
      }
      setTimeout(() => {
        resetCart({ keepAuth: true });
        refresh();
      }, 0);
    } catch (err) {
      toast.error(getErrorMessage(err));
      refresh();
    }
  };

  const shippingOptions = [
    { key: 'STANDARD', label: 'Standard delivery', eta: '3-5 business days', icon: Truck },
    { key: 'EXPRESS', label: 'Express delivery', eta: '1-2 business days', icon: Zap },
  ];
  const stripeReady = paymentConfig.methods.includes('STRIPE') && paymentConfig.stripePublishableKey;

  return (
    <div className="container-x py-10">
      <nav className="text-xs text-zinc-500" aria-label="Breadcrumb">
        <Link to="/cart" className="hover:text-brand-600">Cart</Link> / <span className="text-zinc-900 dark:text-zinc-200">Checkout</span>
      </nav>
      <h1 className="section-title mt-3">Checkout</h1>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 grid gap-8 lg:grid-cols-[1fr_400px]" noValidate>
        <div className="space-y-6">
          <Section step={1} title="Contact information">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Email" type="email" required {...register('contactEmail')} error={formState.errors.contactEmail?.message} />
              <Field label="Phone (for delivery updates)" type="tel" {...register('contactPhone')} />
            </div>
          </Section>

          <Section step={2} title="Shipping address" icon={MapPin}>
            {addresses.length > 0 && (
              <div className="mb-5 grid gap-3 sm:grid-cols-2">
                {addresses.map((a) => (
                  <label key={a.id} className={cn('cursor-pointer rounded-2xl border-2 p-4 text-sm transition', !useNew && selectedAddressId === a.id ? 'border-zinc-900 dark:border-white' : 'border-zinc-200 hover:border-zinc-400 dark:border-zinc-700')}>
                    <input
                      type="radio"
                      className="sr-only"
                      checked={!useNew && selectedAddressId === a.id}
                      onChange={() => {
                        setUseNew(false);
                        setValue('shippingAddressId', a.id);
                      }}
                    />
                    <p className="font-semibold">
                      {a.label || 'Address'} {a.isDefault && <span className="badge ml-1 bg-zinc-100 text-zinc-600 dark:bg-ink-muted dark:text-zinc-300">Default</span>}
                    </p>
                    <p className="mt-1 text-zinc-600 dark:text-zinc-400">
                      {a.fullName}, {a.line1}
                      {a.line2 ? `, ${a.line2}` : ''}, {a.city} {a.postalCode}, {a.country}
                    </p>
                  </label>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setUseNew(true);
                    setValue('shippingAddressId', undefined);
                  }}
                  className={cn('flex items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-4 text-sm font-semibold transition', useNew ? 'border-zinc-900 dark:border-white' : 'border-zinc-300 hover:border-zinc-500 dark:border-zinc-700')}
                >
                  <Plus className="h-4 w-4" /> Use a new address
                </button>
              </div>
            )}
            {(useNew || addresses.length === 0) && (
              <>
                <AddressInputs register={register} errors={formState.errors} prefix="shippingAddress" />
                <label className="mt-4 flex items-center gap-3 text-sm">
                  <input type="checkbox" className="h-4 w-4 accent-brand-600" {...register('saveAddress')} /> Save this address to my account
                </label>
              </>
            )}
            <label className="mt-5 flex items-center gap-3 border-t border-zinc-100 pt-5 text-sm dark:border-zinc-800">
              <input type="checkbox" className="h-4 w-4 accent-brand-600" {...register('billingSameAsShipping')} /> Billing address is the same as shipping
            </label>
            {!billingSame && (
              <div className="mt-5">
                <h3 className="mb-4 font-semibold">Billing address</h3>
                <AddressInputs register={register} errors={formState.errors} prefix="billingAddress" />
              </div>
            )}
          </Section>

          <Section step={3} title="Delivery method" icon={Truck}>
            <div className="grid gap-3 sm:grid-cols-2">
              {shippingOptions.map((o) => (
                <label key={o.key} className={cn('flex cursor-pointer items-center gap-4 rounded-2xl border-2 p-4 transition', deliveryMethod === o.key ? 'border-zinc-900 dark:border-white' : 'border-zinc-200 hover:border-zinc-400 dark:border-zinc-700')}>
                  <input type="radio" name="delivery" className="sr-only" checked={deliveryMethod === o.key} onChange={() => setDeliveryMethod(o.key)} />
                  <o.icon className="h-5 w-5 text-brand-600" />
                  <span className="flex-1">
                    <span className="block text-sm font-semibold">{o.label}</span>
                    <span className="block text-xs text-zinc-500">{o.eta}</span>
                  </span>
                  <span className="text-sm font-semibold">{totals.shippingOptions?.[o.key] === 0 ? 'Free' : money(totals.shippingOptions?.[o.key] ?? 0)}</span>
                </label>
              ))}
            </div>
          </Section>

          <Section step={4} title="Payment method" icon={Lock}>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={cn('flex items-center gap-4 rounded-2xl border-2 p-4 transition', !stripeReady ? 'cursor-not-allowed opacity-50' : 'cursor-pointer', paymentMethod === 'STRIPE' ? 'border-zinc-900 dark:border-white' : 'border-zinc-200 dark:border-zinc-700')}>
                <input type="radio" name="payment" className="sr-only" disabled={!stripeReady} checked={paymentMethod === 'STRIPE'} onChange={() => setPaymentMethod('STRIPE')} />
                <CreditCard className="h-5 w-5 text-brand-600" />
                <span>
                  <span className="block text-sm font-semibold">Credit / debit card</span>
                  <span className="block text-xs text-zinc-500">{stripeReady ? 'Secure payment via Stripe' : 'Not configured on this store yet'}</span>
                </span>
              </label>
              <label className={cn('flex cursor-pointer items-center gap-4 rounded-2xl border-2 p-4 transition', paymentMethod === 'COD' ? 'border-zinc-900 dark:border-white' : 'border-zinc-200 dark:border-zinc-700')}>
                <input type="radio" name="payment" className="sr-only" checked={paymentMethod === 'COD'} onChange={() => setPaymentMethod('COD')} />
                <Banknote className="h-5 w-5 text-brand-600" />
                <span>
                  <span className="block text-sm font-semibold">Cash on delivery</span>
                  <span className="block text-xs text-zinc-500">Pay when your order arrives</span>
                </span>
              </label>
            </div>
            <Field as="textarea" className="mt-5" label="Order notes (optional)" placeholder="Delivery instructions, gift message…" {...register('notes')} />
          </Section>
        </div>

        <aside className="card h-fit p-6 lg:sticky lg:top-28">
          <h2 className="text-lg font-semibold">Order summary</h2>
          <ul className="mt-5 max-h-72 space-y-4 overflow-y-auto pr-1">
            {items.map((i) => (
              <li key={i.id} className="flex gap-3">
                <div className="relative h-16 w-14 shrink-0">
                  <img src={imageUrl(i.imageUrl)} alt="" className="h-full w-full rounded-lg object-cover" />
                  <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-zinc-700 px-1 text-[10px] font-bold text-white">{i.quantity}</span>
                </div>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="line-clamp-1 font-medium">{i.name}</p>
                  <p className="text-xs text-zinc-500">{[i.color, i.size].filter(Boolean).join(' · ')}</p>
                  {i.issue && <p className="text-xs text-amber-600">{i.issue}</p>}
                </div>
                <p className="text-sm font-medium">{money(i.lineTotal)}</p>
              </li>
            ))}
          </ul>
          <div className="mt-5 border-t border-zinc-100 pt-5 dark:border-zinc-800">
            <CouponForm />
          </div>
          <div className="mt-5">
            <SummaryLines totals={totals} />
          </div>
          <Button type="submit" size="lg" className="mt-6 w-full" loading={formState.isSubmitting} disabled={items.some((i) => i.issue)}>
            <Lock className="h-4 w-4" /> {paymentMethod === 'STRIPE' ? 'Continue to payment' : 'Place order'} · {money(totals.total)}
          </Button>
          <p className="mt-4 flex items-center justify-center gap-2 text-xs text-zinc-500">
            <ShieldCheck className="h-4 w-4" /> Prices and stock are verified when you place your order.
          </p>
        </aside>
      </form>

      <Modal open={Boolean(payment)} onClose={() => navigate(`/account/orders/${payment.orderId}`)} title="Complete your payment" size="max-w-lg">
        {payment && (
          <StripePayment
            publishableKey={paymentConfig.stripePublishableKey}
            clientSecret={payment.clientSecret}
            orderId={payment.orderId}
            amount={payment.amount}
            onPaid={() => navigate(`/order-success/${payment.orderId}`, { replace: true })}
          />
        )}
        <p className="mt-4 text-center text-xs text-zinc-500">Your order is reserved. If you close this window you can finish paying from your order page.</p>
      </Modal>
    </div>
  );
}
