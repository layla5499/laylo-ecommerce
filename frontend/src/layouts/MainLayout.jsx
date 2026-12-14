import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Header, { AnnouncementBar } from '../components/Header';
import Footer from '../components/Footer';
import { PageLoader } from '../components/ui';

export function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    // Block body: in current browsers scrollTo() returns a Promise, which React would treat as a cleanup function.
    window.scrollTo({ top: 0 });
  }, [pathname]);
  return null;
}

export default function MainLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only z-[200] rounded-full bg-brand-600 px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Skip to content
      </a>
      <AnnouncementBar />
      <Header />
      <main id="main" className="flex-1">
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
