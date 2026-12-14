import { lazy, Suspense, useEffect } from 'react';
import { Route, Routes } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import MainLayout, { ScrollToTop } from './layouts/MainLayout';
import AccountLayout from './layouts/AccountLayout';
import { AdminRoute, GuestOnlyRoute, ProtectedRoute } from './routes/guards';
import { useAuthStore } from './store/authStore';
import { useSettingsStore, useThemeStore } from './store/uiStore';
import { ensureCsrf } from './services/api';
import { PageLoader } from './components/ui';
import ErrorBoundary from './components/ErrorBoundary';

import Home from './pages/Home';
import Shop from './pages/Shop';
import ProductDetails from './pages/ProductDetails';
import Cart from './pages/Cart';
import { Login, Register, ForgotPassword, ResetPassword } from './pages/Auth';
import NotFound from './pages/NotFound';

const Checkout = lazy(() => import('./pages/Checkout'));
const OrderSuccess = lazy(() => import('./pages/OrderSuccess'));
const InfoPage = lazy(() => import('./pages/info/InfoPage'));
const Contact = lazy(() => import('./pages/info/Contact'));

const AccountOverview = lazy(() => import('./pages/account/Overview'));
const AccountProfile = lazy(() => import('./pages/account/Profile'));
const AccountOrders = lazy(() => import('./pages/account/Orders'));
const AccountOrderDetail = lazy(() => import('./pages/account/OrderDetail'));
const AccountAddresses = lazy(() => import('./pages/account/Addresses'));
const AccountWishlist = lazy(() => import('./pages/account/Wishlist'));
const AccountSettings = lazy(() => import('./pages/account/Settings'));

const AdminLayout = lazy(() => import('./layouts/AdminLayout'));
const AdminDashboard = lazy(() => import('./pages/admin/Dashboard'));
const AdminProducts = lazy(() => import('./pages/admin/Products'));
const AdminProductForm = lazy(() => import('./pages/admin/ProductForm'));
const AdminCatalog = lazy(() => import('./pages/admin/Catalog'));
const AdminOrders = lazy(() => import('./pages/admin/Orders'));
const AdminOrderDetail = lazy(() => import('./pages/admin/OrderDetail'));
const AdminCustomers = lazy(() => import('./pages/admin/Customers'));
const AdminCustomerDetail = lazy(() => import('./pages/admin/CustomerDetail'));
const AdminCoupons = lazy(() => import('./pages/admin/Coupons'));
const AdminAnalytics = lazy(() => import('./pages/admin/Analytics'));
const AdminSettings = lazy(() => import('./pages/admin/Settings'));
const AdminMessages = lazy(() => import('./pages/admin/Messages'));

export default function App() {
  const init = useAuthStore((s) => s.init);
  const loadSettings = useSettingsStore((s) => s.load);
  const theme = useThemeStore((s) => s.theme);

  useEffect(() => {
    ensureCsrf().catch(() => {});
    loadSettings();
    init();
  }, [init, loadSettings]);

  return (
    <ErrorBoundary>
      <ScrollToTop />
      {/* Outer boundary for lazily loaded layouts (e.g. AdminLayout); pages have their own inside each layout. */}
      <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<MainLayout />}>
          <Route index element={<Home />} />
          <Route path="shop" element={<Shop />} />
          <Route path="category/:slug" element={<Shop />} />
          <Route path="product/:slug" element={<ProductDetails />} />
          <Route path="cart" element={<Cart />} />
          <Route path="about" element={<InfoPage page="about" />} />
          <Route path="faq" element={<InfoPage page="faq" />} />
          <Route path="privacy" element={<InfoPage page="privacy" />} />
          <Route path="terms" element={<InfoPage page="terms" />} />
          <Route path="shipping-policy" element={<InfoPage page="shipping" />} />
          <Route path="returns" element={<InfoPage page="returns" />} />
          <Route path="contact" element={<Contact />} />
          <Route path="reset-password" element={<ResetPassword />} />

          <Route element={<GuestOnlyRoute />}>
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />
            <Route path="forgot-password" element={<ForgotPassword />} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route path="checkout" element={<Checkout />} />
            <Route path="order-success/:id" element={<OrderSuccess />} />
            <Route path="account" element={<AccountLayout />}>
              <Route index element={<AccountOverview />} />
              <Route path="profile" element={<AccountProfile />} />
              <Route path="orders" element={<AccountOrders />} />
              <Route path="orders/:id" element={<AccountOrderDetail />} />
              <Route path="addresses" element={<AccountAddresses />} />
              <Route path="wishlist" element={<AccountWishlist />} />
              <Route path="settings" element={<AccountSettings />} />
            </Route>
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route element={<AdminRoute />}>
          <Route path="admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="products" element={<AdminProducts />} />
            <Route path="products/new" element={<AdminProductForm />} />
            <Route path="products/:id/edit" element={<AdminProductForm />} />
            <Route path="categories" element={<AdminCatalog kind="categories" />} />
            <Route path="brands" element={<AdminCatalog kind="brands" />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="orders/:id" element={<AdminOrderDetail />} />
            <Route path="customers" element={<AdminCustomers />} />
            <Route path="customers/:id" element={<AdminCustomerDetail />} />
            <Route path="coupons" element={<AdminCoupons />} />
            <Route path="analytics" element={<AdminAnalytics />} />
            <Route path="settings" element={<AdminSettings />} />
            <Route path="messages" element={<AdminMessages />} />
          </Route>
        </Route>
      </Routes>
      </Suspense>
      <ToastContainer position="bottom-right" autoClose={3000} theme={theme === 'dark' ? 'dark' : 'light'} newestOnTop limit={4} />
    </ErrorBoundary>
  );
}
