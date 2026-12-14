import { Suspense } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Heart, LayoutGrid, LogOut, MapPin, Package, Settings, User } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { PageLoader } from '../components/ui';
import { cn } from '../utils/format';

const links = [
  { to: '/account', label: 'Overview', icon: LayoutGrid, end: true },
  { to: '/account/profile', label: 'Profile', icon: User },
  { to: '/account/orders', label: 'Orders', icon: Package },
  { to: '/account/addresses', label: 'Addresses', icon: MapPin },
  { to: '/account/wishlist', label: 'Wishlist', icon: Heart },
  { to: '/account/settings', label: 'Settings & password', icon: Settings },
];

export default function AccountLayout() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();
  return (
    <div className="container-x py-10">
      <div className="mb-8">
        <p className="eyebrow">My account</p>
        <h1 className="section-title mt-2">Hello, {user?.name?.split(' ')[0]}</h1>
      </div>
      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside>
          <nav className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:gap-1 lg:px-0" aria-label="Account">
            {links.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn('flex shrink-0 items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition', isActive ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900' : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-ink-muted')
                }
              >
                <Icon className="h-4 w-4" /> {label}
              </NavLink>
            ))}
            <button
              className="flex shrink-0 items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10"
              onClick={async () => {
                await logout();
                navigate('/');
              }}
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </nav>
        </aside>
        <section className="min-w-0">
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </section>
      </div>
    </div>
  );
}
