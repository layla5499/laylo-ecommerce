import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'react-toastify';
import { ArrowDown, ArrowLeft, ArrowUp, ImagePlus, Link2, Plus, Trash2, Upload } from 'lucide-react';
import { AdminPageHeader } from '../../layouts/AdminLayout';
import { Button, ErrorState, Field, PageLoader, Spinner } from '../../components/ui';
import { useApi, useDocumentTitle } from '../../hooks/useApi';
import { api, getErrorMessage, imageUrl } from '../../services/api';
import { toCents, toDollars } from '../../utils/format';

const money = z.string().trim().regex(/^\d+(\.\d{1,2})?$/, 'Enter an amount like 19.99');
const schema = z
  .object({
    name: z.string().trim().min(2, 'Name is required'),
    sku: z.string().trim().min(1, 'SKU is required'),
    shortDescription: z.string().max(300).optional(),
    description: z.string().trim().min(10, 'Description must be at least 10 characters'),
    price: money,
    compareAtPrice: z.union([money, z.literal('')]).optional(),
    stock: z.coerce.number().int().min(0),
    lowStockThreshold: z.coerce.number().int().min(0),
    categoryId: z.string().min(1, 'Choose a category'),
    brandId: z.string().optional(),
    isActive: z.boolean(),
    isFeatured: z.boolean(),
    flashSaleEndsAt: z.string().optional(),
    specs: z.array(z.object({ key: z.string().trim().min(1, 'Required'), value: z.string().trim().min(1, 'Required') })),
    variants: z.array(
      z.object({
        id: z.string().optional(),
        sku: z.string().trim().min(1, 'SKU required'),
        size: z.string().optional(),
        color: z.string().optional(),
        colorHex: z.string().optional(),
        price: z.union([money, z.literal('')]).optional(),
        stock: z.coerce.number().int().min(0),
      }),
    ),
  })
  .refine((v) => !v.compareAtPrice || Number(v.compareAtPrice) > Number(v.price), { message: 'Must be higher than the price', path: ['compareAtPrice'] });

const blank = { name: '', sku: '', shortDescription: '', description: '', price: '', compareAtPrice: '', stock: 0, lowStockThreshold: 5, categoryId: '', brandId: '', isActive: true, isFeatured: false, flashSaleEndsAt: '', specs: [], variants: [] };

const toLocalInput = (d) => (d ? new Date(new Date(d).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '');

function ImageManager({ images, setImages }) {
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [url, setUrl] = useState('');

  const upload = async (files) => {
    if (!files?.length) return;
    const form = new FormData();
    [...files].slice(0, 8).forEach((f) => form.append('images', f));
    setUploading(true);
    try {
      const { data } = await api.post('/uploads/images', form);
      setImages([...images, ...data.images]);
      toast.success(`${data.images.length} image(s) uploaded`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };
  const move = (i, d) => {
    const next = [...images];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    setImages(next);
  };

  return (
    <div>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {images.map((img, i) => (
          <div key={img.url + i} className="group relative aspect-square overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-700">
            <img src={imageUrl(img.url)} alt="" className="h-full w-full object-cover" />
            {i === 0 && <span className="badge absolute left-1.5 top-1.5 bg-zinc-900 text-white">Main</span>}
            <div className="absolute inset-x-1 bottom-1 flex justify-center gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
              {i > 0 && <button type="button" className="rounded-full bg-white/90 p-1.5 text-zinc-800 shadow" onClick={() => move(i, -1)} aria-label="Move left"><ArrowUp className="h-3.5 w-3.5 -rotate-90" /></button>}
              {i < images.length - 1 && <button type="button" className="rounded-full bg-white/90 p-1.5 text-zinc-800 shadow" onClick={() => move(i, 1)} aria-label="Move right"><ArrowDown className="h-3.5 w-3.5 -rotate-90" /></button>}
              <button type="button" className="rounded-full bg-white/90 p-1.5 text-red-600 shadow" onClick={() => setImages(images.filter((_, k) => k !== i))} aria-label="Remove image"><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        ))}
        <button type="button" onClick={() => fileRef.current?.click()} className="flex aspect-square flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-zinc-300 text-sm text-zinc-500 transition hover:border-brand-500 hover:text-brand-600 dark:border-zinc-700" disabled={uploading}>
          {uploading ? <Spinner /> : <ImagePlus className="h-6 w-6" />}
          {uploading ? 'Uploading…' : 'Upload'}
        </button>
      </div>
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple className="hidden" onChange={(e) => upload(e.target.files)} />
      <div className="mt-3 flex gap-2">
        <div className="relative flex-1">
          <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input className="input pl-9" placeholder="…or paste an image URL (https://)" value={url} onChange={(e) => setUrl(e.target.value)} aria-label="Image URL" />
        </div>
        <button
          type="button"
          className="btn-outline"
          onClick={() => {
            if (!/^https:\/\/\S+$/.test(url.trim())) return toast.error('Enter a valid https:// image URL');
            setImages([...images, { url: url.trim() }]);
            setUrl('');
          }}
        >
          Add
        </button>
      </div>
      <p className="mt-2 text-xs text-zinc-500">JPEG, PNG, WebP or AVIF up to 5 MB. The first image is the main product photo.</p>
    </div>
  );
}

export default function ProductForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  useDocumentTitle(isEdit ? 'Edit product' : 'New product');
  const navigate = useNavigate();
  const { data, loading, error, reload } = useApi(isEdit ? `/products/${id}` : null);
  const { data: cats } = useApi('/categories');
  const { data: brands } = useApi('/brands');
  const [images, setImages] = useState([]);
  const { register, handleSubmit, control, reset, formState, watch } = useForm({ resolver: zodResolver(schema), defaultValues: blank });
  const specs = useFieldArray({ control, name: 'specs' });
  const variants = useFieldArray({ control, name: 'variants' });
  const hasVariants = watch('variants').length > 0;

  useEffect(() => {
    if (!data?.product) return;
    const p = data.product;
    reset({
      name: p.name,
      sku: p.sku,
      shortDescription: p.shortDescription || '',
      description: p.description,
      price: toDollars(p.price),
      compareAtPrice: p.compareAtPrice ? toDollars(p.compareAtPrice) : '',
      stock: p.stock,
      lowStockThreshold: p.lowStockThreshold,
      categoryId: p.categoryId,
      brandId: p.brandId || '',
      isActive: p.isActive,
      isFeatured: p.isFeatured,
      flashSaleEndsAt: toLocalInput(p.flashSaleEndsAt),
      specs: Object.entries(p.specifications || {}).map(([key, value]) => ({ key, value })),
      variants: p.variants.map((v) => ({ id: v.id, sku: v.sku, size: v.size || '', color: v.color || '', colorHex: v.colorHex || '', price: v.price ? toDollars(v.price) : '', stock: v.stock })),
    });
    setImages(p.images.map((i) => ({ url: i.url, publicId: i.publicId, alt: i.alt })));
  }, [data, reset]);

  if (isEdit && loading && !data) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const onSubmit = async (v) => {
    const body = {
      name: v.name,
      sku: v.sku,
      shortDescription: v.shortDescription || null,
      description: v.description,
      price: toCents(v.price),
      compareAtPrice: v.compareAtPrice ? toCents(v.compareAtPrice) : null,
      stock: v.stock,
      lowStockThreshold: v.lowStockThreshold,
      categoryId: v.categoryId,
      brandId: v.brandId || null,
      isActive: v.isActive,
      isFeatured: v.isFeatured,
      flashSaleEndsAt: v.flashSaleEndsAt ? new Date(v.flashSaleEndsAt).toISOString() : null,
      specifications: Object.fromEntries(v.specs.map((s) => [s.key, s.value])),
      images: images.map((i) => ({ url: i.url, publicId: i.publicId ?? null, alt: i.alt ?? v.name })),
      variants: v.variants.map((x) => ({ ...(x.id ? { id: x.id } : {}), sku: x.sku, size: x.size || null, color: x.color || null, colorHex: x.color ? x.colorHex || null : null, price: x.price ? toCents(x.price) : null, stock: x.stock })),
    };
    try {
      if (isEdit) await api.put(`/products/${id}`, body);
      else await api.post('/products', body);
      toast.success(isEdit ? 'Product updated' : 'Product created');
      navigate('/admin/products');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };
  const e = formState.errors;

  return (
    <form onSubmit={handleSubmit(onSubmit, () => toast.error('Please fix the highlighted fields'))} noValidate>
      <Link to="/admin/products" className="mb-4 inline-flex items-center gap-2 text-sm font-semibold hover:text-brand-600"><ArrowLeft className="h-4 w-4" /> Products</Link>
      <AdminPageHeader
        title={isEdit ? `Edit: ${data?.product?.name || ''}` : 'Add product'}
        actions={
          <>
            {isEdit && data?.product && <Link to={`/product/${data.product.slug}`} target="_blank" className="btn-outline">View in store</Link>}
            <Button type="submit" loading={formState.isSubmitting}>{isEdit ? 'Save changes' : 'Create product'}</Button>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <section className="card space-y-5 p-6">
            <h2 className="font-semibold">Details</h2>
            <Field label="Product name" required {...register('name')} error={e.name?.message} />
            <Field label="Short description" hint="Shown under the title and in list view" {...register('shortDescription')} error={e.shortDescription?.message} />
            <Field as="textarea" rows={7} label="Full description" required {...register('description')} error={e.description?.message} />
          </section>

          <section className="card p-6">
            <h2 className="mb-4 font-semibold">Images</h2>
            <ImageManager images={images} setImages={setImages} />
          </section>

          <section className="card p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-semibold">Variants</h2>
                <p className="text-xs text-zinc-500">Sizes and colours with their own SKU and stock. Leave empty for a simple product.</p>
              </div>
              <button type="button" className="btn-outline btn-sm" onClick={() => variants.append({ sku: `${watch('sku') || 'SKU'}-${variants.fields.length + 1}`, size: '', color: '', colorHex: '', price: '', stock: 0 })}>
                <Plus className="h-4 w-4" /> Add variant
              </button>
            </div>
            {variants.fields.length > 0 && (
              <div className="overflow-x-auto">
                <table className="table-base">
                  <thead>
                    <tr><th>SKU</th><th>Size</th><th>Colour</th><th>Swatch</th><th>Price override</th><th>Stock</th><th /></tr>
                  </thead>
                  <tbody>
                    {variants.fields.map((f, i) => (
                      <tr key={f.id}>
                        <td><input className={`input min-w-[120px] px-2 py-1.5 ${e.variants?.[i]?.sku ? 'input-error' : ''}`} {...register(`variants.${i}.sku`)} aria-label="Variant SKU" /></td>
                        <td><input className="input w-20 px-2 py-1.5" {...register(`variants.${i}.size`)} placeholder="M" aria-label="Size" /></td>
                        <td><input className="input w-28 px-2 py-1.5" {...register(`variants.${i}.color`)} placeholder="Black" aria-label="Colour" /></td>
                        <td><input type="color" className="h-9 w-12 cursor-pointer rounded-lg border border-zinc-300 dark:border-zinc-700" {...register(`variants.${i}.colorHex`)} aria-label="Colour swatch" /></td>
                        <td><input className="input w-24 px-2 py-1.5" {...register(`variants.${i}.price`)} placeholder="—" aria-label="Price override" /></td>
                        <td><input type="number" min="0" className="input w-20 px-2 py-1.5" {...register(`variants.${i}.stock`)} aria-label="Variant stock" /></td>
                        <td><button type="button" className="icon-btn h-8 w-8 hover:text-red-600" onClick={() => variants.remove(i)} aria-label="Remove variant"><Trash2 className="h-4 w-4" /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="card p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-semibold">Specifications</h2>
              <button type="button" className="btn-outline btn-sm" onClick={() => specs.append({ key: '', value: '' })}>
                <Plus className="h-4 w-4" /> Add row
              </button>
            </div>
            <div className="space-y-2">
              {specs.fields.length === 0 && <p className="text-sm text-zinc-500">No specifications yet.</p>}
              {specs.fields.map((f, i) => (
                <div key={f.id} className="flex gap-2">
                  <input className={`input ${e.specs?.[i]?.key ? 'input-error' : ''}`} placeholder="e.g. Material" {...register(`specs.${i}.key`)} aria-label="Specification name" />
                  <input className={`input ${e.specs?.[i]?.value ? 'input-error' : ''}`} placeholder="e.g. 100% cotton" {...register(`specs.${i}.value`)} aria-label="Specification value" />
                  <button type="button" className="icon-btn shrink-0 hover:text-red-600" onClick={() => specs.remove(i)} aria-label="Remove row"><Trash2 className="h-4 w-4" /></button>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="space-y-6">
          <section className="card space-y-4 p-6">
            <h2 className="font-semibold">Visibility</h2>
            <label className="flex items-center justify-between text-sm">Active (visible in store)<input type="checkbox" className="h-5 w-5 accent-brand-600" {...register('isActive')} /></label>
            <label className="flex items-center justify-between text-sm">Featured on homepage<input type="checkbox" className="h-5 w-5 accent-brand-600" {...register('isFeatured')} /></label>
          </section>

          <section className="card space-y-4 p-6">
            <h2 className="font-semibold">Pricing</h2>
            <Field label="Price (USD)" required inputMode="decimal" placeholder="49.99" {...register('price')} error={e.price?.message} />
            <Field label="Original price (USD)" inputMode="decimal" placeholder="Optional, shows a discount" {...register('compareAtPrice')} error={e.compareAtPrice?.message} />
            <Field label="Flash sale ends" type="datetime-local" hint="Requires an original price. Leave empty for no flash sale." {...register('flashSaleEndsAt')} />
          </section>

          <section className="card space-y-4 p-6">
            <h2 className="font-semibold">Inventory</h2>
            <Field label="SKU" required {...register('sku')} error={e.sku?.message} />
            <Field label="Stock quantity" type="number" min="0" disabled={hasVariants} hint={hasVariants ? 'Calculated from variant stock' : undefined} {...register('stock')} error={e.stock?.message} />
            <Field label="Low-stock alert at" type="number" min="0" {...register('lowStockThreshold')} error={e.lowStockThreshold?.message} />
          </section>

          <section className="card space-y-4 p-6">
            <h2 className="font-semibold">Organisation</h2>
            <Field as="select" label="Category" required {...register('categoryId')} error={e.categoryId?.message}>
              <option value="">Select a category</option>
              {cats?.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Field>
            <Field as="select" label="Brand" {...register('brandId')}>
              <option value="">No brand</option>
              {brands?.brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </Field>
            <p className="text-xs text-zinc-500">
              Manage <Link to="/admin/categories" className="underline">categories</Link> and <Link to="/admin/brands" className="underline">brands</Link>.
            </p>
          </section>

          <Button type="submit" size="lg" className="w-full" loading={formState.isSubmitting}>
            <Upload className="h-4 w-4" /> {isEdit ? 'Save changes' : 'Create product'}
          </Button>
        </div>
      </div>
    </form>
  );
}
