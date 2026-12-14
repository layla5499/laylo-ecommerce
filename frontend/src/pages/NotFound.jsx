import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useApi';

export default function NotFound() {
  useDocumentTitle('Page not found');
  return (
    <div className="container-x flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <p className="font-display text-8xl font-semibold text-brand-600">404</p>
      <h1 className="mt-4 text-2xl font-semibold">We couldn't find that page</h1>
      <p className="mt-3 max-w-md text-zinc-500">The page you are looking for may have moved or no longer exists.</p>
      <div className="mt-8 flex gap-3">
        <Link to="/" className="btn-primary">Back to home</Link>
        <Link to="/shop" className="btn-outline">Browse products</Link>
      </div>
    </div>
  );
}
