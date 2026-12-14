import { useState } from 'react';
import { toast } from 'react-toastify';
import { ArrowRight } from 'lucide-react';
import { api, getErrorMessage } from '../services/api';
import { Spinner } from './ui';

export default function Newsletter({ compact }) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return toast.error('Please enter a valid email address');
    setLoading(true);
    try {
      const { data } = await api.post('/newsletter', { email });
      toast.success(data.message);
      setEmail('');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };
  return (
    <form onSubmit={submit} className={compact ? 'mt-4 flex gap-2' : 'mx-auto mt-8 flex max-w-md gap-2'}>
      <label htmlFor={compact ? 'nl-footer' : 'nl-main'} className="sr-only">
        Email address
      </label>
      <input id={compact ? 'nl-footer' : 'nl-main'} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="input rounded-full" required />
      <button className="btn-brand shrink-0" disabled={loading} aria-label="Subscribe">
        {loading ? <Spinner className="h-4 w-4" /> : compact ? <ArrowRight className="h-4 w-4" /> : 'Subscribe'}
      </button>
    </form>
  );
}
