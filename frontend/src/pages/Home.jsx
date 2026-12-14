import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight, Headphones, Quote, RotateCcw, ShieldCheck, Truck, Zap } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import Newsletter from '../components/Newsletter';
import { ErrorState, ProductCardSkeleton, Rating, Skeleton } from '../components/ui';
import { useApi, useDocumentTitle } from '../hooks/useApi';
import { useSettingsStore } from '../store/uiStore';
import { imageUrl } from '../services/api';
import { money } from '../utils/format';

function Hero({ banners }) {
  const [i, setI] = useState(0);
  const count = banners.length;
  useEffect(() => {
    if (count < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % count), 6500);
    return () => clearInterval(t);
  }, [count]);
  if (!count) return <Skeleton className="h-[520px] w-full rounded-none sm:h-[600px]" />;
  const b = banners[i];
  return (
    <section className="relative h-[540px] overflow-hidden bg-zinc-900 sm:h-[620px]" aria-roledescription="carousel" aria-label="Featured promotions">
      <AnimatePresence mode="sync">
        <motion.img
          key={b.imageUrl}
          src={imageUrl(b.imageUrl)}
          alt=""
          initial={{ opacity: 0, scale: 1.06 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.1 }}
          className="absolute inset-0 h-full w-full object-cover"
        />
      </AnimatePresence>
      <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/40 to-transparent" />
      <div className="container-x relative flex h-full items-center">
        <AnimatePresence mode="wait">
          <motion.div key={i} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.6 }} className="max-w-xl text-white">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-200">New season · Limited offers</p>
            <h1 className="mt-4 text-balance font-display text-4xl font-semibold leading-tight sm:text-6xl">{b.title}</h1>
            {b.subtitle && <p className="mt-5 text-lg text-white/80">{b.subtitle}</p>}
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to={b.ctaLink || '/shop'} className="btn-brand btn-lg">
                {b.ctaLabel || 'Shop now'} <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/shop?onSale=true" className="btn btn-lg border border-white/40 text-white backdrop-blur hover:bg-white hover:text-zinc-900">
                View deals
              </Link>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
      {count > 1 && (
        <>
          <div className="absolute bottom-8 left-1/2 flex -translate-x-1/2 gap-2">
            {banners.map((_, k) => (
              <button key={k} onClick={() => setI(k)} aria-label={`Show slide ${k + 1}`} aria-current={k === i} className={`h-1.5 rounded-full transition-all ${k === i ? 'w-8 bg-white' : 'w-3 bg-white/50 hover:bg-white/80'}`} />
            ))}
          </div>
          <div className="absolute bottom-6 right-6 hidden gap-2 sm:flex">
            <button onClick={() => setI((i - 1 + count) % count)} className="flex h-11 w-11 items-center justify-center rounded-full border border-white/30 text-white backdrop-blur hover:bg-white hover:text-zinc-900" aria-label="Previous slide">
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button onClick={() => setI((i + 1) % count)} className="flex h-11 w-11 items-center justify-center rounded-full border border-white/30 text-white backdrop-blur hover:bg-white hover:text-zinc-900" aria-label="Next slide">
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </>
      )}
    </section>
  );
}

function Benefits() {
  const s = useSettingsStore((st) => st.settings);
  const items = [
    { icon: Truck, title: 'Free shipping', text: `On orders over ${money(s?.freeShippingThreshold ?? 10000)}` },
    { icon: RotateCcw, title: '30-day returns', text: 'Hassle-free returns' },
    { icon: ShieldCheck, title: 'Secure checkout', text: 'Encrypted card payments' },
    { icon: Headphones, title: 'Friendly support', text: 'Here 7 days a week' },
  ];
  return (
    <section className="border-b border-zinc-200 dark:border-zinc-800">
      <div className="container-x grid grid-cols-2 gap-6 py-8 lg:grid-cols-4">
        {items.map(({ icon: Icon, title, text }) => (
          <div key={title} className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold">{title}</p>
              <p className="text-xs text-zinc-500">{text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function SectionHeader({ eyebrow, title, link, linkLabel = 'View all', children }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2 className="section-title mt-2">{title}</h2>
      </div>
      {children}
      {link && (
        <Link to={link} className="group inline-flex items-center gap-1.5 text-sm font-semibold hover:text-brand-600">
          {linkLabel} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
        </Link>
      )}
    </div>
  );
}

function ProductRow({ products, loading }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
      {loading ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />) : products.slice(0, 8).map((p) => <ProductCard key={p.id} product={p} />)}
    </div>
  );
}

function Countdown({ to }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const diff = Math.max(0, new Date(to).getTime() - now);
  const parts = [
    ['Days', Math.floor(diff / 86400000)],
    ['Hrs', Math.floor((diff / 3600000) % 24)],
    ['Min', Math.floor((diff / 60000) % 60)],
    ['Sec', Math.floor((diff / 1000) % 60)],
  ];
  return (
    <div className="flex gap-2" aria-label="Time left in flash sale">
      {parts.map(([label, v]) => (
        <div key={label} className="flex w-14 flex-col items-center rounded-xl bg-white py-2 text-zinc-900 shadow-soft dark:bg-ink dark:text-white">
          <span className="text-lg font-bold tabular-nums">{String(v).padStart(2, '0')}</span>
          <span className="text-[10px] uppercase tracking-wider text-zinc-500">{label}</span>
        </div>
      ))}
    </div>
  );
}

const testimonials = [
  { name: 'Amina H.', role: 'Verified buyer', text: 'The quality of everything I have ordered has been outstanding. Fast delivery and beautiful packaging. My go-to store now.', rating: 5 },
  { name: 'Daniel O.', role: 'Verified buyer', text: 'Checkout was effortless and my headphones arrived the next day. Customer support answered my question within minutes.', rating: 5 },
  { name: 'Sofia R.', role: 'Verified buyer', text: 'Love the curation. I found gifts for the whole family in one place, and the returns process was simple when I needed a different size.', rating: 4 },
];

export default function Home() {
  useDocumentTitle(null);
  const { data, loading, error, reload } = useApi('/store/home');
  const banners = useSettingsStore((s) => s.settings?.heroBanners) || [];

  return (
    <>
      <Hero banners={banners} />
      <Benefits />

      {error && <ErrorState message={error} onRetry={reload} />}

      {/* Categories */}
      <section className="container-x pt-20">
        <SectionHeader eyebrow="Browse" title="Shop by category" link="/shop" linkLabel="All products" />
        <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-6">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="aspect-[3/4]" />)
            : data?.categories.map((c, i) => (
                <motion.div key={c.id} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}>
                  <Link to={`/shop?category=${c.slug}`} className="group relative block aspect-[3/4] overflow-hidden rounded-2xl bg-zinc-100">
                    <img src={imageUrl(c.imageUrl)} alt="" loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-110" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                    <div className="absolute inset-x-4 bottom-4 text-white">
                      <p className="font-semibold">{c.name}</p>
                      <p className="text-xs text-white/75">{c.productCount} products</p>
                    </div>
                  </Link>
                </motion.div>
              ))}
        </div>
      </section>

      {/* Flash sale */}
      {(loading || data?.flashSale.length > 0) && (
        <section className="container-x pt-20">
          <div className="rounded-3xl bg-gradient-to-br from-brand-50 via-white to-amber-50 p-6 sm:p-10 dark:from-brand-950/40 dark:via-ink-soft dark:to-ink-soft">
            <SectionHeader eyebrow={<span className="inline-flex items-center gap-1"><Zap className="h-3.5 w-3.5" /> Flash sale</span>} title="Deals ending soon" link="/shop?flashSale=true">
              {data?.flashSaleEndsAt && <Countdown to={data.flashSaleEndsAt} />}
            </SectionHeader>
            <ProductRow products={data?.flashSale || []} loading={loading} />
          </div>
        </section>
      )}

      <section className="container-x pt-20">
        <SectionHeader eyebrow="Hand-picked" title="Featured products" link="/shop?featured=true" />
        <ProductRow products={data?.featured || []} loading={loading} />
      </section>

      {/* Promo banner */}
      <section className="container-x pt-20">
        <div className="grid gap-6 lg:grid-cols-2">
          {[
            { title: 'Up to 25% off audio', text: 'Headphones, earbuds and speakers for every listener.', img: 'https://images.unsplash.com/photo-1484704849700-f032a568e944?auto=format&fit=crop&w=1200&q=80', to: '/shop?category=electronics&onSale=true' },
            { title: 'The wardrobe refresh', text: 'Elevated basics and statement outerwear.', img: 'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=1200&q=80', to: '/shop?category=fashion' },
          ].map((p) => (
            <Link key={p.title} to={p.to} className="group relative h-72 overflow-hidden rounded-3xl sm:h-80">
              <img src={p.img} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-r from-black/70 to-black/10" />
              <div className="relative flex h-full max-w-sm flex-col justify-end p-8 text-white">
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-200">Limited time</p>
                <h3 className="mt-2 font-display text-3xl font-semibold">{p.title}</h3>
                <p className="mt-2 text-sm text-white/80">{p.text}</p>
                <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold">
                  Shop now <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="container-x pt-20">
        <SectionHeader eyebrow="Customer favourites" title="Best sellers" link="/shop?sort=popular" />
        <ProductRow products={data?.bestSellers || []} loading={loading} />
      </section>

      <section className="container-x pt-20">
        <SectionHeader eyebrow="Just landed" title="New arrivals" link="/shop?sort=newest" />
        <ProductRow products={data?.newArrivals || []} loading={loading} />
      </section>

      {/* Testimonials */}
      <section className="mt-24 bg-zinc-50 py-20 dark:bg-ink-soft">
        <div className="container-x">
          <div className="text-center">
            <p className="eyebrow">Testimonials</p>
            <h2 className="section-title mt-2">Loved by our customers</h2>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {testimonials.map((t, i) => (
              <motion.figure key={t.name} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }} className="card p-7">
                <Quote className="h-8 w-8 text-brand-200 dark:text-brand-800" />
                <Rating value={t.rating} className="mt-4" />
                <blockquote className="mt-4 leading-7 text-zinc-700 dark:text-zinc-300">“{t.text}”</blockquote>
                <figcaption className="mt-6 flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-100 font-semibold text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">{t.name[0]}</span>
                  <span>
                    <span className="block text-sm font-semibold">{t.name}</span>
                    <span className="block text-xs text-zinc-500">{t.role}</span>
                  </span>
                </figcaption>
              </motion.figure>
            ))}
          </div>
        </div>
      </section>

      {/* Brands */}
      {data?.brands?.length > 0 && (
        <section className="overflow-hidden border-y border-zinc-200 py-10 dark:border-zinc-800" aria-label="Our brands">
          <div className="flex w-max animate-marquee gap-16 hover:[animation-play-state:paused]">
            {[...data.brands, ...data.brands].map((b, i) => (
              <Link key={i} to={`/shop?brand=${b.slug}`} className="whitespace-nowrap font-display text-2xl font-semibold tracking-wider text-zinc-400 transition hover:text-zinc-900 dark:text-zinc-600 dark:hover:text-white" tabIndex={i >= data.brands.length ? -1 : 0}>
                {b.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Newsletter */}
      <section className="container-x pt-24">
        <div className="relative overflow-hidden rounded-3xl bg-zinc-900 px-6 py-16 text-center text-white dark:bg-ink-soft">
          <div className="absolute -left-20 -top-20 h-64 w-64 rounded-full bg-brand-600/30 blur-3xl" />
          <div className="absolute -bottom-20 -right-20 h-64 w-64 rounded-full bg-amber-500/20 blur-3xl" />
          <div className="relative">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-300">Newsletter</p>
            <h2 className="mt-3 font-display text-3xl font-semibold sm:text-4xl">Get 10% off your first order</h2>
            <p className="mx-auto mt-3 max-w-md text-white/70">Subscribe for early access to new arrivals, exclusive offers and style inspiration.</p>
            <Newsletter />
          </div>
        </div>
      </section>
    </>
  );
}
