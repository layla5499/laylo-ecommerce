import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'react-toastify';
import { Pencil, Plus, Ticket, Trash2 } from 'lucide-react';
import { AdminPageHeader } from '../../layouts/AdminLayout';
import { Button, ConfirmDialog, EmptyState, ErrorState, Field, Modal, PageLoader } from '../../components/ui';
import { useApi, useDocumentTitle } from '../../hooks/useApi';
import { api, getErrorMessage } from '../../services/api';
import { cn, date, money, toCents, toDollars } from '../../utils/format';

const amount = z.union([z.string().trim().regex(/^\d+(\.\d{1,2})?$/, 'Invalid amount'), z.literal('')]).optional();
const schema = z
  .object({
    code: z.string().trim().min(3, 'At least 3 characters').regex(/^[A-Za-z0-9_-]+$/, 'Letters, numbers, - and _ only'),
    description: z.string().max(200).optional(),
    type: z.enum(['PERCENTAGE', 'FIXED']),
    value: z.string().trim().regex(/^\d+(\.\d{1,2})?$/, 'Enter a value'),
    minOrderAmount: amount,
    maxDiscount: amount,
    usageLimit: z.union([z.coerce.number().int().min(1), z.literal('')]).optional(),
    perUserLimit: z.coerce.number().int().min(1),
    startsAt: z.string().optional(),
    expiresAt: z.string().optional(),
    isActive: z.boolean(),
  })
  .refine((v) => v.type !== 'PERCENTAGE' || (Number(v.value) >= 1 && Number(v.value) <= 100), { message: 'Between 1 and 100', path: ['value'] });

const toDateInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

function CouponForm({ coupon, onSaved }) {
  const { register, handleSubmit, formState, watch } = useForm({
    resolver: zodResolver(schema),
    defaultValues: coupon
      ? {
          code: coupon.code,
          description: coupon.description || '',
          type: coupon.type,
          value: coupon.type === 'FIXED' ? toDollars(coupon.value) : String(coupon.value),
          minOrderAmount: coupon.minOrderAmount ? toDollars(coupon.minOrderAmount) : '',
          maxDiscount: coupon.maxDiscount ? toDollars(coupon.maxDiscount) : '',
          usageLimit: coupon.usageLimit ?? '',
          perUserLimit: coupon.perUserLimit,
          startsAt: toDateInput(coupon.startsAt),
          expiresAt: toDateInput(coupon.expiresAt),
          isActive: coupon.isActive,
        }
      : { type: 'PERCENTAGE', perUserLimit: 1, isActive: true, usageLimit: '' },
  });
  const type = watch('type');
  const onSubmit = async (v) => {
    const body = {
      code: v.code.toUpperCase(),
      description: v.description || null,
      type: v.type,
      value: v.type === 'FIXED' ? toCents(v.value) : Math.round(Number(v.value)),
      minOrderAmount: v.minOrderAmount ? toCents(v.minOrderAmount) : 0,
      maxDiscount: v.maxDiscount ? toCents(v.maxDiscount) : null,
      usageLimit: v.usageLimit === '' || v.usageLimit === undefined ? null : Number(v.usageLimit),
      perUserLimit: v.perUserLimit,
      startsAt: v.startsAt ? new Date(`${v.startsAt}T00:00:00`).toISOString() : null,
      expiresAt: v.expiresAt ? new Date(`${v.expiresAt}T23:59:59`).toISOString() : null,
      isActive: v.isActive,
    };
    try {
      if (coupon) await api.put(`/admin/coupons/${coupon.id}`, body);
      else await api.post('/admin/coupons', body);
      toast.success('Coupon saved');
      onSaved();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };
  const e = formState.errors;
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2" noValidate>
      <Field label="Code" required className="uppercase" {...register('code')} error={e.code?.message} />
      <Field as="select" label="Type" {...register('type')}>
        <option value="PERCENTAGE">Percentage (%)</option>
        <option value="FIXED">Fixed amount ($)</option>
      </Field>
      <Field label={type === 'FIXED' ? 'Discount amount ($)' : 'Discount (%)'} required inputMode="decimal" {...register('value')} error={e.value?.message} />
      <Field label="Minimum order ($)" inputMode="decimal" {...register('minOrderAmount')} error={e.minOrderAmount?.message} />
      {type === 'PERCENTAGE' && <Field label="Maximum discount ($)" inputMode="decimal" placeholder="No cap" {...register('maxDiscount')} error={e.maxDiscount?.message} />}
      <Field label="Total usage limit" type="number" min="1" placeholder="Unlimited" {...register('usageLimit')} error={e.usageLimit?.message} />
      <Field label="Uses per customer" type="number" min="1" {...register('perUserLimit')} error={e.perUserLimit?.message} />
      <Field label="Starts" type="date" {...register('startsAt')} />
      <Field label="Expires" type="date" {...register('expiresAt')} />
      <Field className="sm:col-span-2" label="Description" {...register('description')} />
      <label className="flex items-center gap-3 text-sm sm:col-span-2">
        <input type="checkbox" className="h-4 w-4 accent-brand-600" {...register('isActive')} /> Active
      </label>
      <Button type="submit" className="sm:col-span-2" loading={formState.isSubmitting}>Save coupon</Button>
    </form>
  );
}

const statusOf = (c) => {
  const now = new Date();
  if (!c.isActive) return ['Inactive', 'bg-zinc-200 text-zinc-700 dark:bg-zinc-500/20 dark:text-zinc-300'];
  if (c.expiresAt && new Date(c.expiresAt) < now) return ['Expired', 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300'];
  if (c.startsAt && new Date(c.startsAt) > now) return ['Scheduled', 'bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300'];
  if (c.usageLimit !== null && c.usedCount >= c.usageLimit) return ['Used up', 'bg-amber-100 text-amber-800'];
  return ['Active', 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'];
};

export default function Coupons() {
  useDocumentTitle('Coupons');
  const { data, loading, error, reload } = useApi('/admin/coupons');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const toggle = async (c) => {
    try {
      await api.patch(`/admin/coupons/${c.id}/toggle`);
      toast.success(c.isActive ? 'Coupon deactivated' : 'Coupon activated');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };
  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/admin/coupons/${deleting.id}`);
      toast.success('Coupon deleted');
      setDeleting(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <AdminPageHeader title="Coupons" description="Discount codes customers can apply in the cart and at checkout." actions={<button className="btn-primary" onClick={() => setEditing({})}><Plus className="h-4 w-4" /> New coupon</button>} />
      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading && !data ? (
        <PageLoader />
      ) : data.coupons.length === 0 ? (
        <div className="card"><EmptyState icon={Ticket} title="No coupons yet" /></div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="table-base">
            <thead><tr><th>Code</th><th>Discount</th><th>Conditions</th><th className="text-right">Used</th><th>Expires</th><th>Status</th><th className="text-right">Actions</th></tr></thead>
            <tbody>
              {data.coupons.map((c) => {
                const [label, cls] = statusOf(c);
                return (
                  <tr key={c.id}>
                    <td>
                      <p className="font-mono font-semibold">{c.code}</p>
                      <p className="text-xs text-zinc-500">{c.description}</p>
                    </td>
                    <td className="whitespace-nowrap font-semibold">{c.type === 'PERCENTAGE' ? `${c.value}%` : money(c.value)}{c.maxDiscount ? <span className="block text-xs font-normal text-zinc-500">max {money(c.maxDiscount)}</span> : null}</td>
                    <td className="text-xs text-zinc-500">{c.minOrderAmount ? `Min ${money(c.minOrderAmount)}` : 'No minimum'} · {c.perUserLimit}/customer</td>
                    <td className="text-right tabular-nums">{c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ''}</td>
                    <td className="whitespace-nowrap text-zinc-500">{c.expiresAt ? date(c.expiresAt) : 'Never'}</td>
                    <td>
                      <button onClick={() => toggle(c)} className={cn('badge cursor-pointer', cls)} title="Click to activate / deactivate">{label}</button>
                    </td>
                    <td>
                      <div className="flex justify-end gap-1">
                        <button className="icon-btn h-9 w-9" onClick={() => setEditing(c)} aria-label={`Edit ${c.code}`}><Pencil className="h-4 w-4" /></button>
                        <button className="icon-btn h-9 w-9 hover:text-red-600" onClick={() => setDeleting(c)} aria-label={`Delete ${c.code}`}><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? `Edit ${editing.code}` : 'New coupon'} size="max-w-2xl">
        {editing && <CouponForm coupon={editing.id ? editing : null} onSaved={() => { setEditing(null); reload(); }} />}
      </Modal>
      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={remove} loading={busy} title="Delete coupon?" message={`"${deleting?.code}" will be removed. Past orders keep their discount.`} confirmLabel="Delete" />
    </div>
  );
}
