import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'react-toastify';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { Button, Field } from '../../components/ui';
import { api, getErrorMessage } from '../../services/api';
import { useSettingsStore } from '../../store/uiStore';
import { useDocumentTitle } from '../../hooks/useApi';

const schema = z.object({
  name: z.string().trim().min(2, 'Please enter your name'),
  email: z.string().trim().email('Enter a valid email'),
  subject: z.string().trim().min(2, 'Please add a subject'),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(5000),
});

export default function Contact() {
  useDocumentTitle('Contact us');
  const s = useSettingsStore((st) => st.settings);
  const { register, handleSubmit, formState, reset } = useForm({ resolver: zodResolver(schema) });
  const onSubmit = async (values) => {
    try {
      const { data } = await api.post('/contact', values);
      toast.success(data.message);
      reset({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };
  const info = [
    { icon: Mail, label: 'Email', value: s?.contactEmail },
    { icon: Phone, label: 'Phone', value: s?.contactPhone },
    { icon: MapPin, label: 'Address', value: s?.address },
    { icon: Clock, label: 'Support hours', value: 'Mon-Sun, 9am-8pm' },
  ].filter((i) => i.value);
  return (
    <div className="container-x py-14">
      <div className="max-w-2xl">
        <p className="eyebrow">Get in touch</p>
        <h1 className="section-title mt-2">We'd love to hear from you</h1>
        <p className="mt-4 text-zinc-500">Questions about an order, a product or a partnership? Send us a message and our team will reply within 1-2 business days.</p>
      </div>
      <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_380px]">
        <form onSubmit={handleSubmit(onSubmit)} className="card grid gap-5 p-6 sm:grid-cols-2 sm:p-8" noValidate>
          <Field label="Name" required {...register('name')} error={formState.errors.name?.message} />
          <Field label="Email" type="email" required {...register('email')} error={formState.errors.email?.message} />
          <Field className="sm:col-span-2" label="Subject" required {...register('subject')} error={formState.errors.subject?.message} />
          <Field className="sm:col-span-2" as="textarea" rows={6} label="Message" required {...register('message')} error={formState.errors.message?.message} />
          <div className="sm:col-span-2">
            <Button type="submit" size="lg" loading={formState.isSubmitting}>
              Send message
            </Button>
          </div>
        </form>
        <div className="space-y-4">
          {info.map(({ icon: Icon, label, value }) => (
            <div key={label} className="card flex gap-4 p-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600 dark:bg-brand-500/10">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold">{label}</p>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">{value}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
