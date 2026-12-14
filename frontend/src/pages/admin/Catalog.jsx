// Categories and brands management (same UI, different endpoint)
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { AdminPageHeader } from '../../layouts/AdminLayout';
import { Button, ConfirmDialog, ErrorState, Field, Modal, PageLoader } from '../../components/ui';
import { useApi, useDocumentTitle } from '../../hooks/useApi';
import { api, getErrorMessage, imageUrl } from '../../services/api';

const CONFIG = {
  categories: { title: 'Categories', singular: 'category', key: 'categories', imageField: 'imageUrl', describe: true },
  brands: { title: 'Brands', singular: 'brand', key: 'brands', imageField: 'logoUrl', describe: false },
};

function ItemForm({ kind, item, onSaved }) {
  const cfg = CONFIG[kind];
  const { register, handleSubmit, formState } = useForm({ defaultValues: { name: item?.name || '', description: item?.description || '', [cfg.imageField]: item?.[cfg.imageField] || '' } });
  const onSubmit = async (v) => {
    const body = { name: v.name, [cfg.imageField]: v[cfg.imageField] || null, ...(cfg.describe ? { description: v.description || null } : {}) };
    try {
      if (item?.id) await api.put(`/${kind}/${item.id}`, body);
      else await api.post(`/${kind}`, body);
      toast.success(`${cfg.singular[0].toUpperCase() + cfg.singular.slice(1)} saved`);
      onSaved();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <Field label="Name" required {...register('name', { required: 'Name is required', minLength: { value: kind === 'brands' ? 1 : 2, message: 'Too short' } })} error={formState.errors.name?.message} />
      {cfg.describe && <Field as="textarea" label="Description" {...register('description')} />}
      <Field label={cfg.imageField === 'logoUrl' ? 'Logo URL' : 'Image URL'} placeholder="https://…" {...register(cfg.imageField)} />
      <Button type="submit" className="w-full" loading={formState.isSubmitting}>Save</Button>
    </form>
  );
}

export default function Catalog({ kind }) {
  const cfg = CONFIG[kind];
  useDocumentTitle(cfg.title);
  const { data, loading, error, reload } = useApi(`/${kind}`);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/${kind}/${deleting.id}`);
      toast.success('Deleted');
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
      <AdminPageHeader title={cfg.title} description={`Organise products by ${cfg.singular}.`} actions={<button className="btn-primary" onClick={() => setEditing({})}><Plus className="h-4 w-4" /> Add {cfg.singular}</button>} />
      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading && !data ? (
        <PageLoader />
      ) : (
        <div className="card overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Name</th>
                <th>Slug</th>
                {cfg.describe && <th>Description</th>}
                <th className="text-right">Active products</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data[cfg.key].map((c) => (
                <tr key={c.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      {c[cfg.imageField] ? <img src={imageUrl(c[cfg.imageField])} alt="" className="h-10 w-10 rounded-lg object-cover" /> : <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-100 font-semibold dark:bg-ink-muted">{c.name[0]}</span>}
                      <span className="font-semibold">{c.name}</span>
                    </div>
                  </td>
                  <td className="text-zinc-500">{c.slug}</td>
                  {cfg.describe && <td className="max-w-xs truncate text-zinc-500">{c.description}</td>}
                  <td className="text-right tabular-nums">{c.productCount}</td>
                  <td>
                    <div className="flex justify-end gap-1">
                      <button className="icon-btn h-9 w-9" onClick={() => setEditing(c)} aria-label={`Edit ${c.name}`}><Pencil className="h-4 w-4" /></button>
                      <button className="icon-btn h-9 w-9 hover:text-red-600" onClick={() => setDeleting(c)} aria-label={`Delete ${c.name}`}><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? `Edit ${cfg.singular}` : `New ${cfg.singular}`}>
        {editing && <ItemForm kind={kind} item={editing.id ? editing : null} onSaved={() => { setEditing(null); reload(); }} />}
      </Modal>
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        loading={busy}
        title={`Delete ${cfg.singular}?`}
        message={kind === 'categories' ? 'Categories that still contain products cannot be deleted. Move those products first.' : 'Products of this brand will be kept, without a brand.'}
        confirmLabel="Delete"
      />
    </div>
  );
}
