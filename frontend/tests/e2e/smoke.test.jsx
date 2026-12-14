// Smoke test: renders the real app in jsdom against RUNNING dev servers (npm run dev)
// and visits every major page as a guest, a customer and an admin.
// Run with:  RUN_E2E=1 E2E_ADMIN_PASSWORD=... E2E_CUSTOMER_PASSWORD=... npx vitest run tests/e2e
// @vitest-environment jsdom
// @vitest-environment-options {"url": "http://localhost:5173/"}
import { describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor, cleanup } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import App from '../../src/App';
import { useAuthStore } from '../../src/store/authStore';

const run = process.env.RUN_E2E ? describe : describe.skip;

// jsdom lacks these browser APIs
window.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
window.scrollTo = () => {};
globalThis.IntersectionObserver ||= class { observe() {} unobserve() {} disconnect() {} };
globalThis.ResizeObserver ||= class { observe() {} unobserve() {} disconnect() {} };

const errors = [];
vi.spyOn(console, 'error').mockImplementation((...a) => errors.push(a.map(String).join(' ')));

async function visit(path, expectText) {
  cleanup();
  window.history.pushState({}, '', path);
  render(<BrowserRouter><App /></BrowserRouter>);
  await waitFor(() => expect(screen.getAllByText(expectText).length).toBeGreaterThan(0), { timeout: 15000 });
  expect(screen.queryByText('Something went wrong')).toBeNull();
}

run('storefront & dashboards render with live data', () => {
  it('guest pages', async () => {
    await visit('/', 'Shop by category');
    await visit('/shop', 'All products');
    await visit('/shop?category=electronics', 'Electronics');
    await visit('/product/aurora-studio-wireless-headphones', 'Aurora Studio Wireless Headphones');
    await visit('/cart', /cart/i);
    await visit('/faq', 'Frequently asked questions');
    await visit('/privacy', 'Sample policy text.');
    await visit('/contact', "We'd love to hear from you");
    await visit('/login', 'Welcome back');
    await visit('/no-such-page', "We couldn't find that page");
  }, 120000);

  it('customer pages', async () => {
    await act(() => useAuthStore.getState().login({ email: 'amina@example.com', password: process.env.E2E_CUSTOMER_PASSWORD }));
    await visit('/account', 'Recent orders');
    await visit('/account/orders', 'View details');
    await visit('/account/addresses', 'Saved addresses');
    await visit('/account/wishlist', /./);
    await visit('/account/settings', 'Change password');
    await visit('/checkout', /Checkout|Your cart is empty|Start shopping/);
    await act(() => useAuthStore.getState().logout());
  }, 120000);

  it('admin pages', async () => {
    await act(() => useAuthStore.getState().login({ email: 'admin@layla.local', password: process.env.E2E_ADMIN_PASSWORD }));
    await visit('/admin', 'Monthly revenue');
    await visit('/admin/analytics', 'Revenue by category');
    await visit('/admin/products', 'Add product');
    await visit('/admin/products/new', 'Pricing');
    await visit('/admin/categories', 'Electronics');
    await visit('/admin/brands', 'Aurora');
    await visit('/admin/orders', 'Payment');
    await visit('/admin/customers', 'Amina Hassan');
    await visit('/admin/coupons', 'WELCOME10');
    await visit('/admin/settings', 'Homepage banners');
    await visit('/admin/messages', 'Gift wrapping');
    await act(() => useAuthStore.getState().logout());
  }, 180000);

  it('logged no React errors', () => {
    const real = errors.filter((e) => !/act\(|Not implemented|ResizeObserver|width\(0\)|height\(0\)/.test(e));
    expect(real).toEqual([]);
  });
});
