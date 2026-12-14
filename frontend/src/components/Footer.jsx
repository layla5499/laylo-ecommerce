import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import { Logo } from './Header';
import { useSettingsStore } from '../store/uiStore';
import Newsletter from './Newsletter';

const cols = [
  { title: 'Shop', links: [['All products', '/shop'], ['New arrivals', '/shop?sort=newest'], ['Best sellers', '/shop?sort=popular'], ['Deals', '/shop?onSale=true']] },
  { title: 'Help', links: [['FAQ', '/faq'], ['Shipping policy', '/shipping-policy'], ['Returns & refunds', '/returns'], ['Contact us', '/contact']] },
  { title: 'Company', links: [['About us', '/about'], ['Privacy policy', '/privacy'], ['Terms & conditions', '/terms'], ['My account', '/account']] },
];

export default function Footer() {
  const s = useSettingsStore((st) => st.settings);
  return (
    <footer className="mt-24 border-t border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-ink-soft">
      <div className="container-x grid gap-12 py-16 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Logo />
          <p className="mt-4 max-w-sm text-sm leading-6 text-zinc-600 dark:text-zinc-400">{s?.tagline || 'Curated essentials for modern living.'} Thoughtfully sourced products, fast delivery and easy returns.</p>
          <ul className="mt-6 space-y-2.5 text-sm text-zinc-600 dark:text-zinc-400">
            {s?.contactEmail && (
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4" /> <a href={`mailto:${s.contactEmail}`} className="hover:text-brand-600">{s.contactEmail}</a>
              </li>
            )}
            {s?.contactPhone && (
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4" /> {s.contactPhone}
              </li>
            )}
            {s?.address && (
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" /> {s.address}
              </li>
            )}
          </ul>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-5">
          {cols.map((c) => (
            <div key={c.title}>
              <h3 className="text-sm font-semibold">{c.title}</h3>
              <ul className="mt-4 space-y-3">
                {c.links.map(([label, to]) => (
                  <li key={label}>
                    <Link to={to} className="text-sm text-zinc-600 transition hover:text-brand-600 dark:text-zinc-400">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="lg:col-span-3">
          <h3 className="text-sm font-semibold">Join our newsletter</h3>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">New arrivals, exclusive offers and style notes. No spam.</p>
          <Newsletter compact />
        </div>
      </div>
      <div className="border-t border-zinc-200 dark:border-zinc-800">
        <div className="container-x flex flex-col items-center justify-between gap-3 py-6 text-xs text-zinc-500 sm:flex-row">
          <p>© {new Date().getFullYear()} {s?.storeName || 'LAYLA'}. All rights reserved.</p>
          <div className="flex items-center gap-2">
            {['VISA', 'Mastercard', 'AMEX', 'Cash on delivery'].map((p) => (
              <span key={p} className="rounded-md border border-zinc-300 bg-white px-2 py-1 font-semibold text-zinc-600 dark:border-zinc-700 dark:bg-ink dark:text-zinc-400">
                {p}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
