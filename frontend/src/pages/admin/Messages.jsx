import { toast } from 'react-toastify';
import { Mail, MailOpen, Trash2 } from 'lucide-react';
import { AdminPageHeader } from '../../layouts/AdminLayout';
import { EmptyState, ErrorState, PageLoader } from '../../components/ui';
import { useApi, useDocumentTitle } from '../../hooks/useApi';
import { api, getErrorMessage } from '../../services/api';
import { cn, dateTime } from '../../utils/format';

export default function Messages() {
  useDocumentTitle('Messages');
  const { data, loading, error, reload } = useApi('/admin/messages');
  const act = async (fn, msg) => {
    try {
      await fn();
      if (msg) toast.success(msg);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };
  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  return (
    <div>
      <AdminPageHeader title="Messages" description={`Contact form submissions · ${data.subscribers} newsletter subscribers`} />
      {data.messages.length === 0 ? (
        <div className="card"><EmptyState icon={Mail} title="No messages" /></div>
      ) : (
        <div className="space-y-3">
          {data.messages.map((m) => (
            <div key={m.id} className={cn('card p-5', !m.isRead && 'border-l-4 border-l-brand-600')}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{m.subject}</p>
                  <p className="text-sm text-zinc-500">
                    {m.name} · <a href={`mailto:${m.email}?subject=Re: ${encodeURIComponent(m.subject)}`} className="hover:text-brand-600">{m.email}</a> · {dateTime(m.createdAt)}
                  </p>
                </div>
                <div className="flex gap-1">
                  {!m.isRead && (
                    <button className="icon-btn h-9 w-9" onClick={() => act(() => api.patch(`/admin/messages/${m.id}/read`))} aria-label="Mark as read"><MailOpen className="h-4 w-4" /></button>
                  )}
                  <button className="icon-btn h-9 w-9 hover:text-red-600" onClick={() => act(() => api.delete(`/admin/messages/${m.id}`), 'Message deleted')} aria-label="Delete message"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
              <p className="mt-3 whitespace-pre-line text-sm leading-6 text-zinc-700 dark:text-zinc-300">{m.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
