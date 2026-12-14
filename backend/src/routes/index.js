import { Router } from 'express';
import { requireAdmin, requireAuth, optionalAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { authLimiter, sensitiveLimiter } from '../middleware/rateLimit.js';
import { imageUpload } from '../middleware/upload.js';
import * as S from '../validators/schemas.js';
import * as auth from '../controllers/auth.controller.js';
import * as account from '../controllers/account.controller.js';
import * as products from '../controllers/product.controller.js';
import * as catalog from '../controllers/catalog.controller.js';
import * as reviews from '../controllers/review.controller.js';
import * as cart from '../controllers/cart.controller.js';
import * as orders from '../controllers/order.controller.js';
import * as payments from '../controllers/payment.controller.js';
import * as store from '../controllers/store.controller.js';
import * as admin from '../controllers/admin.controller.js';

const r = Router();
const id = validate({ params: S.idParam });

// ---------- Auth ----------
r.post('/auth/register', authLimiter, validate({ body: S.registerSchema }), auth.register);
r.post('/auth/login', authLimiter, validate({ body: S.loginSchema }), auth.login);
r.post('/auth/logout', auth.logout);
r.post('/auth/logout-all', requireAuth, auth.logoutAll);
r.post('/auth/forgot-password', sensitiveLimiter, validate({ body: S.forgotSchema }), auth.forgotPassword);
r.post('/auth/reset-password', authLimiter, validate({ body: S.resetSchema }), auth.resetPassword);
r.get('/auth/me', optionalAuth, auth.me);
r.patch('/auth/change-password', requireAuth, authLimiter, validate({ body: S.changePasswordSchema }), auth.changePassword);

// ---------- Customer account ----------
r.get('/account/profile', requireAuth, account.getProfile);
r.patch('/account/profile', requireAuth, validate({ body: S.updateProfileSchema }), account.updateProfile);
r.get('/account/addresses', requireAuth, account.listAddresses);
r.post('/account/addresses', requireAuth, validate({ body: S.addressSchema }), account.createAddress);
r.put('/account/addresses/:id', requireAuth, id, validate({ body: S.addressSchema }), account.updateAddress);
r.delete('/account/addresses/:id', requireAuth, id, account.deleteAddress);
r.get('/wishlist', requireAuth, account.getWishlist);
r.post('/wishlist/:productId', requireAuth, account.addToWishlist);
r.delete('/wishlist/:productId', requireAuth, account.removeFromWishlist);

// ---------- Storefront ----------
r.get('/store/settings', store.publicSettings);
r.get('/store/home', store.homepage);
r.post('/newsletter', sensitiveLimiter, validate({ body: S.newsletterSchema }), store.subscribeNewsletter);
r.post('/contact', sensitiveLimiter, validate({ body: S.contactSchema }), store.submitContact);
r.post('/coupons/validate', optionalAuth, validate({ body: S.couponValidateSchema }), store.validateCouponHandler);

// ---------- Products, categories, brands, reviews ----------
r.get('/products', optionalAuth, validate({ query: S.productQuerySchema }), products.listProducts);
r.get('/products/facets', products.productFacets);
r.get('/products/:id', optionalAuth, products.getProduct);
r.post('/products', requireAdmin, validate({ body: S.productSchema }), products.createProduct);
r.put('/products/:id', requireAdmin, id, validate({ body: S.productUpdateSchema }), products.updateProduct);
r.patch('/products/:id/stock', requireAdmin, id, validate({ body: S.stockSchema }), products.updateStock);
r.delete('/products/:id', requireAdmin, id, products.deleteProduct);
r.post('/products/:id/images', requireAdmin, id, imageUpload.array('images', 8), products.addProductImages);
r.delete('/products/:id/images/:imageId', requireAdmin, products.deleteProductImage);
r.post('/uploads/images', requireAdmin, imageUpload.array('images', 8), products.uploadImages);

r.get('/products/:id/reviews', optionalAuth, reviews.listReviews);
r.post('/products/:id/reviews', requireAuth, validate({ body: S.reviewSchema }), reviews.upsertReview);
r.delete('/reviews/:reviewId', requireAuth, reviews.deleteReview);

r.get('/categories', catalog.listCategories);
r.post('/categories', requireAdmin, validate({ body: S.categorySchema }), catalog.createCategory);
r.put('/categories/:id', requireAdmin, id, validate({ body: S.categorySchema }), catalog.updateCategory);
r.delete('/categories/:id', requireAdmin, id, catalog.deleteCategory);

r.get('/brands', catalog.listBrands);
r.post('/brands', requireAdmin, validate({ body: S.brandSchema }), catalog.createBrand);
r.put('/brands/:id', requireAdmin, id, validate({ body: S.brandSchema }), catalog.updateBrand);
r.delete('/brands/:id', requireAdmin, id, catalog.deleteBrand);

// ---------- Cart ----------
r.get('/cart', requireAuth, cart.getCart);
r.post('/cart', requireAuth, validate({ body: S.cartAddSchema }), cart.addToCart);
r.post('/cart/merge', requireAuth, validate({ body: S.cartMergeSchema }), cart.mergeCart);
r.post('/cart/quote', optionalAuth, validate({ body: S.quoteSchema }), cart.getQuote);
r.patch('/cart/items/:id', requireAuth, id, validate({ body: S.cartUpdateSchema }), cart.updateCartItem);
r.delete('/cart/items/:id', requireAuth, id, cart.removeCartItem);
r.delete('/cart', requireAuth, cart.clearCart);

// ---------- Orders & payments ----------
r.post('/orders', requireAuth, validate({ body: S.createOrderSchema }), orders.placeOrder);
r.get('/orders/my-orders', requireAuth, orders.myOrders);
r.get('/orders/my-orders/:id', requireAuth, orders.myOrder);
r.post('/orders/my-orders/:id/cancel', requireAuth, orders.cancelMyOrder);
r.get('/orders/my-orders/:id/payment-intent', requireAuth, orders.paymentIntentForOrder);

r.get('/payments/config', payments.paymentConfig);
r.post('/payments/stripe/orders/:id/confirm', requireAuth, id, payments.confirmStripePayment);
// The Stripe webhook route is mounted in app.js with a raw body parser.

// ---------- Admin ----------
const a = Router();
a.use(requireAdmin);
a.get('/dashboard', admin.dashboard);
a.get('/analytics', validate({ query: S.analyticsQuerySchema }), admin.analytics);
a.get('/notifications', admin.notifications);
a.get('/orders', orders.adminListOrders);
a.get('/orders/:id', id, orders.adminGetOrder);
a.patch('/orders/:id/status', id, validate({ body: S.orderStatusSchema }), orders.adminUpdateStatus);
a.post('/orders/:id/refund', id, validate({ body: S.refundSchema }), orders.adminRefund);
a.get('/customers', admin.listCustomers);
a.get('/customers/:id', id, admin.getCustomer);
a.patch('/customers/:id', id, validate({ body: S.userAdminUpdateSchema }), admin.updateCustomer);
a.get('/coupons', admin.listCoupons);
a.post('/coupons', validate({ body: S.couponSchema }), admin.createCoupon);
a.put('/coupons/:id', id, validate({ body: S.couponSchema }), admin.updateCoupon);
a.patch('/coupons/:id/toggle', id, admin.toggleCoupon);
a.delete('/coupons/:id', id, admin.deleteCoupon);
a.get('/settings', admin.getAdminSettings);
a.put('/settings', validate({ body: S.settingsSchema }), admin.updateSettings);
a.get('/messages', admin.listMessages);
a.patch('/messages/:id/read', id, admin.markMessageRead);
a.delete('/messages/:id', id, admin.deleteMessage);
r.use('/admin', a);

export default r;
