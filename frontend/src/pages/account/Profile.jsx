import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'react-toastify';
import { Button, Field } from '../../components/ui';
import { useAuthStore } from '../../store/authStore';
import { api, getErrorMessage } from '../../services/api';
import { useDocumentTitle } from '../../hooks/useApi';

const schema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Enter a valid email'),
  phone: z.string().trim().max(30).optional(),
});

export default function Profile() {
  useDocumentTitle('Profile');
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const { register, handleSubmit, formState, reset } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: user.name, email: user.email, phone: user.phone || '' },
  });
  const onSubmit = async (values) => {
    try {
      const { data } = await api.patch('/account/profile', values);
      setUser(data.user);
      reset({ name: data.user.name, email: data.user.email, phone: data.user.phone || '' });
      toast.success('Profile updated');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };
  return (
    <div className="card p-6 sm:p-8">
      <h2 className="text-lg font-semibold">Profile information</h2>
      <p className="mt-1 text-sm text-zinc-500">Update your name, email address and phone number.</p>
      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 grid max-w-2xl gap-5 sm:grid-cols-2" noValidate>
        <Field className="sm:col-span-2" label="Full name" {...register('name')} error={formState.errors.name?.message} />
        <Field label="Email" type="email" {...register('email')} error={formState.errors.email?.message} />
        <Field label="Phone" type="tel" {...register('phone')} error={formState.errors.phone?.message} />
        <div className="sm:col-span-2">
          <Button type="submit" loading={formState.isSubmitting} disabled={!formState.isDirty}>
            Save changes
          </Button>
        </div>
      </form>
    </div>
  );
}
