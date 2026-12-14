import { forwardRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'react-toastify';
import { Eye, EyeOff, MailCheck } from 'lucide-react';
import { Button, Field } from '../components/ui';
import { useAuthStore } from '../store/authStore';
import { api, getErrorMessage } from '../services/api';
import { useDocumentTitle } from '../hooks/useApi';

const email = z.string().trim().min(1, 'Email is required').email('Please enter a valid email address');
export const passwordRule = z
  .string()
  .min(8, 'At least 8 characters')
  .regex(/[A-Za-z]/, 'Must contain a letter')
  .regex(/[0-9]/, 'Must contain a number');

function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-[calc(100vh-8rem)] lg:grid-cols-2">
      <div className="relative hidden overflow-hidden lg:block">
        <img src="https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?auto=format&fit=crop&w=1400&q=80" alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-black/10" />
        <div className="absolute bottom-12 left-12 right-12 text-white">
          <p className="font-display text-4xl font-semibold leading-tight">Curated essentials for modern living.</p>
          <p className="mt-3 text-white/75">Free shipping over $100 · 30-day returns · Secure checkout</p>
        </div>
      </div>
      <div className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <h1 className="font-display text-3xl font-semibold">{title}</h1>
          {subtitle && <p className="mt-2 text-zinc-500">{subtitle}</p>}
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-8 text-center text-sm text-zinc-500">{footer}</div>}
        </div>
      </div>
    </div>
  );
}

const PasswordField = forwardRef(function PasswordField({ label = 'Password', error, ...props }, ref) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Field ref={ref} label={label} type={show ? 'text' : 'password'} error={error} {...props} />
      <button type="button" className="absolute right-3 top-9 p-1 text-zinc-400 hover:text-zinc-700" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
});

const redirectFor = (user, from) => from || (user.role === 'ADMIN' ? '/admin' : '/account');

export function Login() {
  useDocumentTitle('Sign in');
  const login = useAuthStore((s) => s.login);
  const navigate = useNavigate();
  const location = useLocation();
  const { register, handleSubmit, formState } = useForm({ resolver: zodResolver(z.object({ email, password: z.string().min(1, 'Password is required') })) });
  const onSubmit = async (values) => {
    try {
      const user = await login(values);
      toast.success(`Welcome back, ${user.name.split(' ')[0]}!`);
      navigate(redirectFor(user, location.state?.from), { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };
  return (
    <AuthShell title="Welcome back" subtitle="Sign in to your account to continue." footer={<>New to LAYLA? <Link to="/register" state={location.state} className="font-semibold text-zinc-900 hover:text-brand-600 dark:text-white">Create an account</Link></>}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <Field label="Email" type="email" autoComplete="email" {...register('email')} error={formState.errors.email?.message} />
        <PasswordField autoComplete="current-password" {...register('password')} error={formState.errors.password?.message} />
        <div className="flex justify-end">
          <Link to="/forgot-password" className="text-sm font-medium text-brand-600 hover:underline">Forgot password?</Link>
        </div>
        <Button type="submit" size="lg" className="w-full" loading={formState.isSubmitting}>
          Sign in
        </Button>
      </form>
    </AuthShell>
  );
}

export function Register() {
  useDocumentTitle('Create account');
  const registerUser = useAuthStore((s) => s.register);
  const navigate = useNavigate();
  const location = useLocation();
  const schema = z
    .object({ name: z.string().trim().min(2, 'Please enter your name'), email, password: passwordRule, confirm: z.string(), terms: z.literal(true, { errorMap: () => ({ message: 'Please accept the terms' }) }) })
    .refine((v) => v.password === v.confirm, { message: 'Passwords do not match', path: ['confirm'] });
  const { register, handleSubmit, formState } = useForm({ resolver: zodResolver(schema) });
  const onSubmit = async ({ name, email: e, password }) => {
    try {
      const user = await registerUser({ name, email: e, password });
      toast.success('Your account has been created');
      navigate(redirectFor(user, location.state?.from), { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };
  return (
    <AuthShell title="Create your account" subtitle="Track orders, save addresses and build your wishlist." footer={<>Already have an account? <Link to="/login" state={location.state} className="font-semibold text-zinc-900 hover:text-brand-600 dark:text-white">Sign in</Link></>}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <Field label="Full name" autoComplete="name" {...register('name')} error={formState.errors.name?.message} />
        <Field label="Email" type="email" autoComplete="email" {...register('email')} error={formState.errors.email?.message} />
        <PasswordField autoComplete="new-password" hint="At least 8 characters with a letter and a number" {...register('password')} error={formState.errors.password?.message} />
        <PasswordField label="Confirm password" autoComplete="new-password" {...register('confirm')} error={formState.errors.confirm?.message} />
        <label className="flex items-start gap-3 text-sm text-zinc-600 dark:text-zinc-400">
          <input type="checkbox" className="mt-0.5 h-4 w-4 accent-brand-600" {...register('terms')} />
          <span>
            I agree to the <Link to="/terms" className="underline">Terms</Link> and <Link to="/privacy" className="underline">Privacy Policy</Link>.
          </span>
        </label>
        {formState.errors.terms && <p className="field-error">{formState.errors.terms.message}</p>}
        <Button type="submit" size="lg" className="w-full" loading={formState.isSubmitting}>
          Create account
        </Button>
      </form>
    </AuthShell>
  );
}

export function ForgotPassword() {
  useDocumentTitle('Forgot password');
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, formState } = useForm({ resolver: zodResolver(z.object({ email })) });
  const onSubmit = async (values) => {
    try {
      await api.post('/auth/forgot-password', values);
      setSent(true);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };
  return (
    <AuthShell title="Reset your password" subtitle="Enter the email you used to sign up and we'll send you a reset link." footer={<Link to="/login" className="font-semibold hover:text-brand-600">Back to sign in</Link>}>
      {sent ? (
        <div className="card p-6 text-center">
          <MailCheck className="mx-auto h-10 w-10 text-emerald-600" />
          <p className="mt-4 font-semibold">Check your inbox</p>
          <p className="mt-2 text-sm text-zinc-500">If an account exists for that email, a reset link is on its way. The link expires in 30 minutes.</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <Field label="Email" type="email" autoComplete="email" {...register('email')} error={formState.errors.email?.message} />
          <Button type="submit" size="lg" className="w-full" loading={formState.isSubmitting}>
            Send reset link
          </Button>
        </form>
      )}
    </AuthShell>
  );
}

export function ResetPassword() {
  useDocumentTitle('Choose a new password');
  const [params] = useSearchParams();
  const token = params.get('token');
  const navigate = useNavigate();
  const setUser = useAuthStore((s) => s.setUser);
  const schema = z.object({ password: passwordRule, confirm: z.string() }).refine((v) => v.password === v.confirm, { message: 'Passwords do not match', path: ['confirm'] });
  const { register, handleSubmit, formState } = useForm({ resolver: zodResolver(schema) });
  const onSubmit = async ({ password }) => {
    try {
      const { data } = await api.post('/auth/reset-password', { token, password });
      setUser(data.user);
      await useAuthStore.getState().init();
      toast.success('Password updated. You are now signed in.');
      navigate('/account', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };
  if (!token) {
    return (
      <AuthShell title="Invalid reset link" subtitle="This password reset link is missing or malformed." footer={<Link to="/forgot-password" className="font-semibold hover:text-brand-600">Request a new link</Link>} />
    );
  }
  return (
    <AuthShell title="Choose a new password" subtitle="Your new password must be different from previous ones.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <PasswordField label="New password" autoComplete="new-password" {...register('password')} error={formState.errors.password?.message} />
        <PasswordField label="Confirm password" autoComplete="new-password" {...register('confirm')} error={formState.errors.confirm?.message} />
        <Button type="submit" size="lg" className="w-full" loading={formState.isSubmitting}>
          Update password
        </Button>
      </form>
    </AuthShell>
  );
}
