// Renders pages while every API call fails (as during a backend restart) and reports any page that crashes.
// Needs a stub server on :5999 that returns 500 for /api/* (started by the caller). Run with RUN_E2E=1.
// @vitest-environment jsdom
// @vitest-environment-options {"url": "http://localhost:5999/"}
import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, cleanup } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import App from '../../src/App';

const run = process.env.RUN_E2E ? describe : describe.skip;
window.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
window.scrollTo = () => {};
globalThis.IntersectionObserver ||= class { observe() {} unobserve() {} disconnect() {} };
globalThis.ResizeObserver ||= class { observe() {} unobserve() {} disconnect() {} };
const errors = [];
vi.spyOn(console, 'error').mockImplementation((...a) => errors.push(a.map((x) => (x?.stack || String(x))).join(' ')));

const pages = ['/', '/shop', '/product/aurora-studio-wireless-headphones', '/cart', '/checkout', '/login', '/register', '/faq', '/contact', '/account', '/admin'];

run('pages survive a failing API', () => {
  for (const p of pages) {
    it(`renders ${p} without crashing`, async () => {
      cleanup();
      errors.length = 0;
      window.history.pushState({}, '', p);
      render(<BrowserRouter><App /></BrowserRouter>);
      await new Promise((r) => setTimeout(r, 2500));
      const crashed = screen.queryByText('Something went wrong');
      const uiErr = errors.filter((e) => /UI error|Uncaught|The above error/.test(e)).map((e) => e.slice(0, 600));
      expect({ crashed: Boolean(crashed), uiErr }).toEqual({ crashed: false, uiErr: [] });
    });
  }
});
