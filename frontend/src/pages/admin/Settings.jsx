import { useEffect } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { Plus, Trash2 } from 'lucide-react';
import { AdminPageHeader } from '../../layouts/AdminLayout';
import { Button, ErrorState, Field, PageLoader } from '../../components/ui';
import { useApi, useDocumentTitle } from '../../hooks/useApi';
import { api, getErrorMessage, imageUrl } from '../../services/api';
import { useSettingsStore } from '../../store/uiStore';
import { toCents, toDollars } from '../../utils/format';

export default function Settings() {
  useDocumentTitle('Store settings');
  const { data, loading, error, reload } = useApi('/admin/settings');
  const setSettings = useSettingsStore((s) => s.setSettings);
  const { register, handleSubmit, reset, control, formState, watch } = useForm();
  const banners = useFieldArray({ control, name: 'heroBanners' });

  useEffect(() => {
    if (!data) return;
    const s = data.settings;
    reset({
      ...s,
      tagline: s.tagline || '',
      logoUrl: s.logoUrl || '',
      contactEmail: s.contactEmail || '',
      contactPhone: s.contactPhone || '',
      address: s.address || '',
      announcement: s.announcement || '',
      freeShippingThreshold: toDollars(s.freeShippingThreshold),
      standardShippingFee: toDollars(s.standardShippingFee),
      expressShippingFee: toDollars(s.expressShippingFee),
      heroBanners: s.heroBanners || [],
      instagram: s.socialLinks?.instagram || '',
      facebook: s.socialLinks?.facebook || '',
      x: s.socialLinks?.x || '',
    });
  }, [data, reset]);

  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const onSubmit = async (v) => {
    const body = {
      storeName: v.storeName,
      tagline: v.tagline,
      logoUrl: v.logoUrl || null,
      contactEmail: v.contactEmail,
      contactPhone: v.contactPhone,
      address: v.address,
      currency: v.currency,
      announcement: v.announcement,
      freeShippingThreshold: toCents(v.freeShippingThreshold),
      standardShippingFee: toCents(v.standardShippingFee),
      expressShippingFee: toCents(v.expressShippingFee),
      taxRate: Number(v.taxRate) || 0,
      heroBanners: v.heroBanners.filter((b) => b.title && b.imageUrl),
      socialLinks: Object.fromEntries(['instagram', 'facebook', 'x'].filter((k) => v[k]).map((k) => [k, v[k]])),
    };
    try {
      const { data: d } = await api.put('/admin/settings', body);
      setSettings(d.settings);
      toast.success('Settings saved');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <AdminPageHeader title="Store settings" description="Business details, shipping rules and homepage content." actions={<Button type="submit" loading={formState.isSubmitting}>Save settings</Button>} />
      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card grid gap-4 p-6 sm:grid-cols-2">
          <h2 className="font-semibold sm:col-span-2">Store information</h2>
          <Field label="Store name" required {...register('storeName', { required: true })} />
          <Field label="Currency (ISO code)" maxLength={3} {...register('currency')} hint="e.g. USD, EUR, GBP" />
          <Field className="sm:col-span-2" label="Tagline" {...register('tagline')} />
          <Field className="sm:col-span-2" label="Logo URL" placeholder="Leave empty to use the text logo" {...register('logoUrl')} />
          <Field label="Contact email" type="email" {...register('contactEmail')} />
          <Field label="Contact phone" {...register('contactPhone')} />
          <Field className="sm:col-span-2" as="textarea" rows={2} label="Business address" {...register('address')} />
        </section>

        <section className="card grid h-fit gap-4 p-6 sm:grid-cols-2">
          <h2 className="font-semibold sm:col-span-2">Shipping & tax</h2>
          <Field label="Free shipping over ($)" inputMode="decimal" {...register('freeShippingThreshold')} />
          <Field label="Standard shipping fee ($)" inputMode="decimal" {...register('standardShippingFee')} />
          <Field label="Express shipping fee ($)" inputMode="decimal" {...register('expressShippingFee')} />
          <Field label="Tax rate (%)" type="number" step="0.01" min="0" max="50" {...register('taxRate')} />
          <Field className="sm:col-span-2" label="Announcement bar" placeholder="Shown at the top of every page" {...register('announcement')} />
          <h2 className="mt-2 font-semibold sm:col-span-2">Social links</h2>
          <Field label="Instagram" {...register('instagram')} />
          <Field label="Facebook" {...register('facebook')} />
          <Field label="X / Twitter" {...register('x')} />
          <p className="text-xs text-zinc-500 sm:col-span-2">Payment provider keys are configured securely in the server environment, not here.</p>
        </section>

        <section className="card p-6 xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-semibold">Homepage banners</h2>
              <p className="text-xs text-zinc-500">Slides of the hero carousel (max 6). Featured products are chosen on each product's edit page.</p>
            </div>
            <button type="button" className="btn-outline btn-sm" disabled={banners.fields.length >= 6} onClick={() => banners.append({ title: '', subtitle: '', imageUrl: '', ctaLabel: 'Shop now', ctaLink: '/shop' })}>
              <Plus className="h-4 w-4" /> Add banner
            </button>
          </div>
          <div className="space-y-4">
            {banners.fields.map((f, i) => {
              const img = watch(`heroBanners.${i}.imageUrl`);
              return (
                <div key={f.id} className="grid gap-4 rounded-2xl border border-zinc-200 p-4 md:grid-cols-[180px_1fr] dark:border-zinc-800">
                  <div className="aspect-video overflow-hidden rounded-xl bg-zinc-100 dark:bg-ink-muted">{img && <img src={imageUrl(img)} alt="" className="h-full w-full object-cover" />}</div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Title" {...register(`heroBanners.${i}.title`)} />
                    <Field label="Image URL" {...register(`heroBanners.${i}.imageUrl`)} />
                    <Field className="sm:col-span-2" label="Subtitle" {...register(`heroBanners.${i}.subtitle`)} />
                    <Field label="Button label" {...register(`heroBanners.${i}.ctaLabel`)} />
                    <div className="flex items-end gap-2">
                      <Field className="flex-1" label="Button link" {...register(`heroBanners.${i}.ctaLink`)} />
                      <button type="button" className="icon-btn mb-0.5 hover:text-red-600" onClick={() => banners.remove(i)} aria-label="Remove banner"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </form>
  );
}
