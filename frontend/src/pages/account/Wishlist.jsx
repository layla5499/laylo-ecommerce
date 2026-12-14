import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import ProductCard from '../../components/ProductCard';
import { EmptyState, ErrorState, PageLoader } from '../../components/ui';
import { useApi, useDocumentTitle } from '../../hooks/useApi';
import { useWishlistStore } from '../../store/wishlistStore';

export default function Wishlist() {
  useDocumentTitle('Wishlist');
  const ids = useWishlistStore((s) => s.ids);
  const { data, loading, error, reload } = useApi('/wishlist');
  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  // Hide items removed in this session without refetching
  const items = data.items.filter((i) => ids.includes(i.product.id));
  if (items.length === 0) {
    return (
      <div className="card">
        <EmptyState icon={Heart} title="Your wishlist is empty" description="Tap the heart on any product to save it for later." action={<Link to="/shop" className="btn-primary">Discover products</Link>} />
      </div>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 xl:grid-cols-3">
      {items.map((i) => (
        <ProductCard key={i.id} product={i.product} />
      ))}
    </div>
  );
}
