import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'react-toastify';
import { MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button, ConfirmDialog, EmptyState, ErrorState, Field, Modal, PageLoader } from '../../components/ui';
import { AddressInputs, addressFields } from '../Checkout';
import { useApi, useDocumentTitle } from '../../hooks/useApi';
import { api, getErrorMessage } from '../../services/api';

const schema = addressFields.extend({ label: z.string().max(40).optional(), isDefault: z.boolean().optional() });

function AddressForm({ initial, onSaved }) {
  const { register, handleSubmit, formState } = useForm({ resolver: zodResolver(schema), defaultValues: initial || { isDefault: false } });
  const onSubmit = async (values) => {
    try {
      if (initial?.id) await api.put(`/account/addresses/${initial.id}`, values);
      else await api.post('/account/addresses', values);
      toast.success('Address saved');
      onSaved();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <Field label="Label" placeholder="Home, Office…" {...register('label')} />
      <AddressInputs register={register} errors={formState.errors} />
      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" className="h-4 w-4 accent-brand-600" {...register('isDefault')} /> Set as default address
      </label>
      <Button type="submit" className="w-full" loading={formState.isSubmitting}>
        Save address
      </Button>
    </form>
  );
}

export default function Addresses() {
  useDocumentTitle('Addresses');
  const { data, loading, error, reload } = useApi('/account/addresses');
  const [editing, setEditing] = useState(null); // null | {} | address
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/account/addresses/${deleting.id}`);
      toast.success('Address removed');
      setDeleting(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const clean = (a) => {
    const { id, label, fullName, phone, line1, line2, city, state, postalCode, country, isDefault } = a;
    return { id, label: label || '', fullName, phone, line1, line2: line2 || '', city, state: state || '', postalCode, country, isDefault };
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Saved addresses</h2>
        <button className="btn-primary btn-sm" onClick={() => setEditing({})}>
          <Plus className="h-4 w-4" /> Add address
        </button>
      </div>
      {data.addresses.length === 0 ? (
        <div className="card">
          <EmptyState icon={MapPin} title="No saved addresses" description="Save an address for faster checkout." />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {data.addresses.map((a) => (
            <div key={a.id} className="card p-5">
              <div className="flex items-center justify-between">
                <p className="font-semibold">
                  {a.label || 'Address'} {a.isDefault && <span className="badge ml-1 bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">Default</span>}
                </p>
                <div className="flex">
                  <button className="icon-btn h-8 w-8" onClick={() => setEditing(clean(a))} aria-label="Edit address">
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button className="icon-btn h-8 w-8 hover:text-red-600" onClick={() => setDeleting(a)} aria-label="Delete address">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
                {a.fullName} · {a.phone}
                <br />
                {a.line1}
                {a.line2 ? `, ${a.line2}` : ''}
                <br />
                {a.city}
                {a.state ? `, ${a.state}` : ''} {a.postalCode}, {a.country}
              </p>
            </div>
          ))}
        </div>
      )}
      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? 'Edit address' : 'New address'} size="max-w-2xl">
        {editing && (
          <AddressForm
            initial={editing.id ? editing : undefined}
            onSaved={() => {
              setEditing(null);
              reload();
            }}
          />
        )}
      </Modal>
      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={remove} loading={busy} title="Delete address?" message="This address will be removed from your account." confirmLabel="Delete" />
    </div>
  );
}
