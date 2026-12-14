import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'react-toastify';
import { Moon, Sun } from 'lucide-react';
import { Button, Field } from '../../components/ui';
import { passwordRule } from '../Auth';
import { api, getErrorMessage } from '../../services/api';
import { useThemeStore } from '../../store/uiStore';
import { useAuthStore } from '../../store/authStore';
import { useCartStore } from '../../store/cartStore';
import { useDocumentTitle } from '../../hooks/useApi';

const schema = z
  .object({ currentPassword: z.string().min(1, 'Enter your current password'), newPassword: passwordRule, confirm: z.string() })
  .refine((v) => v.newPassword === v.confirm, { message: 'Passwords do not match', path: ['confirm'] })
  .refine((v) => v.newPassword !== v.currentPassword, { message: 'Choose a different password', path: ['newPassword'] });

export default function Settings() {
  useDocumentTitle('Account settings');
  const { theme, toggle } = useThemeStore();
  const navigate = useNavigate();
  const { register, handleSubmit, formState, reset } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async ({ currentPassword, newPassword }) => {
    try {
      await api.patch('/auth/change-password', { currentPassword, newPassword });
      toast.success('Password changed. Other devices have been signed out.');
      reset({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const logoutAll = async () => {
    try {
      await api.post('/auth/logout-all');
      useAuthStore.getState().setUser(null);
      useCartStore.getState().reset();
      toast.success('Signed out of all devices');
      navigate('/login');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="card p-6 sm:p-8">
        <h2 className="text-lg font-semibold">Change password</h2>
        <p className="mt-1 text-sm text-zinc-500">Use at least 8 characters with a mix of letters and numbers.</p>
        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 max-w-md space-y-4" noValidate>
          <Field label="Current password" type="password" autoComplete="current-password" {...register('currentPassword')} error={formState.errors.currentPassword?.message} />
          <Field label="New password" type="password" autoComplete="new-password" {...register('newPassword')} error={formState.errors.newPassword?.message} />
          <Field label="Confirm new password" type="password" autoComplete="new-password" {...register('confirm')} error={formState.errors.confirm?.message} />
          <Button type="submit" loading={formState.isSubmitting}>
            Update password
          </Button>
        </form>
      </div>
      <div className="card flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <h2 className="font-semibold">Appearance</h2>
          <p className="text-sm text-zinc-500">Currently using {theme} mode.</p>
        </div>
        <button className="btn-outline" onClick={toggle}>
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />} Switch to {theme === 'dark' ? 'light' : 'dark'} mode
        </button>
      </div>
      <div className="card flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <h2 className="font-semibold">Sessions</h2>
          <p className="text-sm text-zinc-500">Sign out of LAYLA on every device, including this one.</p>
        </div>
        <button className="btn-outline text-red-600" onClick={logoutAll}>
          Sign out everywhere
        </button>
      </div>
    </div>
  );
}
