// End-to-end API tests against a real (test) PostgreSQL database.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

const app = createApp();

/** A cookie-keeping client that also handles the CSRF token. */
async function client() {
  const agent = request.agent(app);
  const res = await agent.get('/api/csrf-token');
  const token = res.body.csrfToken;
  const wrap = (method) => (url) => agent[method](url).set('X-CSRF-Token', token);
  return { agent, get: (url) => agent.get(url), post: wrap('post'), put: wrap('put'), patch: wrap('patch'), delete: wrap('delete') };
}

let category, product, variantProduct, admin, customer;
const ADMIN_PASSWORD = 'Admin-test-12345';
const PASSWORD = 'Customer123';

beforeAll(async () => {
  await prisma.storeSettings.create({ data: { id: 1, freeShippingThreshold: 10000, standardShippingFee: 799, expressShippingFee: 1999 } });
  category = await prisma.category.create({ data: { name: 'Test Category', slug: 'test-category' } });
  product = await prisma.product.create({
    data: { name: 'Test Lamp', slug: 'test-lamp', sku: 'T-LAMP', description: 'A lamp used in tests.', price: 2500, compareAtPrice: 3000, stock: 5, categoryId: category.id },
  });
  variantProduct = await prisma.product.create({
    data: {
      name: 'Test Tee', slug: 'test-tee', sku: 'T-TEE', description: 'A t-shirt used in tests.', price: 2000, stock: 3, categoryId: category.id,
      variants: { create: [{ sku: 'T-TEE-M', size: 'M', stock: 2 }, { sku: 'T-TEE-L', size: 'L', stock: 1, price: 2200 }] },
    },
    include: { variants: true },
  });
  admin = await prisma.user.create({ data: { name: 'Admin', email: 'admin@test.local', role: 'ADMIN', passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 4) } });
  await prisma.coupon.create({ data: { code: 'TEST10', type: 'PERCENTAGE', value: 10, perUserLimit: 1 } });
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('security basics', () => {
  it('reports health and sets security headers', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.database).toBe('up');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('rejects state-changing requests without a CSRF token', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'a@b.co', password: 'x' });
    expect(res.status).toBe(403);
  });

  it('blocks anonymous and customer access to admin endpoints', async () => {
    expect((await request(app).get('/api/admin/dashboard')).status).toBe(401);
    const c = await client();
    await c.post('/api/auth/register').send({ name: 'Nosy', email: 'nosy@test.local', password: PASSWORD });
    expect((await c.get('/api/admin/dashboard')).status).toBe(403);
    expect((await c.post('/api/products').send({})).status).toBe(403);
  });
});

describe('authentication', () => {
  it('registers with an HTTP-only session cookie and never returns the password hash', async () => {
    customer = await client();
    const res = await customer.post('/api/auth/register').send({ name: 'Jane Buyer', email: 'jane@test.local', password: PASSWORD });
    expect(res.status).toBe(201);
    expect(res.body.user.passwordHash).toBeUndefined();
    const cookie = res.headers['set-cookie'].find((c) => c.startsWith('layla_session='));
    expect(cookie).toMatch(/HttpOnly/i);
    const me = await customer.get('/api/auth/me');
    expect(me.body.user.email).toBe('jane@test.local');
  });

  it('rejects weak passwords and duplicate emails', async () => {
    const c = await client();
    expect((await c.post('/api/auth/register').send({ name: 'X Y', email: 'weak@test.local', password: 'short' })).status).toBe(400);
    expect((await c.post('/api/auth/register').send({ name: 'Jane', email: 'jane@test.local', password: PASSWORD })).status).toBe(409);
  });

  it('rejects a wrong password with a generic message', async () => {
    const c = await client();
    const res = await c.post('/api/auth/login').send({ email: 'jane@test.local', password: 'Wrong12345' });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Incorrect email or password');
  });

  it('resets a password with a valid token only', async () => {
    const c = await client();
    const res = await c.post('/api/auth/forgot-password').send({ email: 'jane@test.local' });
    expect(res.status).toBe(200);
    const user = await prisma.user.findUnique({ where: { email: 'jane@test.local' } });
    expect(user.resetTokenHash).toBeTruthy(); // only the hash is stored
    expect((await c.post('/api/auth/reset-password').send({ token: 'f'.repeat(64), password: 'NewPass123' })).status).toBe(400);
  });
});

describe('catalogue', () => {
  it('lists, filters and sorts products from the database', async () => {
    const res = await request(app).get('/api/products?category=test-category&sort=price-asc');
    expect(res.status).toBe(200);
    expect(res.body.products.map((p) => p.slug)).toEqual(['test-tee', 'test-lamp']);
    expect(res.body.products[1].discountPercent).toBe(17);
    const search = await request(app).get('/api/products?search=lamp');
    expect(search.body.pagination.total).toBe(1);
  });

  it('returns product details by slug with related products', async () => {
    const res = await request(app).get('/api/products/test-lamp');
    expect(res.status).toBe(200);
    expect(res.body.product.id).toBe(product.id);
    expect(res.body.related.some((p) => p.id === variantProduct.id)).toBe(true);
  });
});

describe('cart and checkout', () => {
  it('ignores client prices and validates stock', async () => {
    const add = await customer.post('/api/cart').send({ productId: product.id, quantity: 2, price: 1 });
    expect(add.status).toBe(201);
    expect(add.body.cart.items[0].unitPrice).toBe(2500);
    expect(add.body.cart.subtotal).toBe(5000);
    const tooMany = await customer.post('/api/cart').send({ productId: product.id, quantity: 10 });
    expect(tooMany.status).toBe(400);
  });

  it('requires a variant for variant products and uses the variant price', async () => {
    expect((await customer.post('/api/cart').send({ productId: variantProduct.id, quantity: 1 })).status).toBe(400);
    const large = variantProduct.variants.find((v) => v.size === 'L');
    const res = await customer.post('/api/cart').send({ productId: variantProduct.id, variantId: large.id, quantity: 1 });
    expect(res.body.cart.items.find((i) => i.variantId === large.id).unitPrice).toBe(2200);
  });

  it('quotes coupons and shipping on the server', async () => {
    const res = await customer.post('/api/cart/quote').send({ couponCode: 'TEST10', deliveryMethod: 'STANDARD' });
    expect(res.body.quote.subtotal).toBe(7200);
    expect(res.body.quote.discount).toBe(720);
    expect(res.body.quote.shippingFee).toBe(799);
    expect(res.body.quote.total).toBe(7200 - 720 + 799);
    const bad = await customer.post('/api/cart/quote').send({ couponCode: 'NOPE' });
    expect(bad.body.quote.couponError).toMatch(/not valid/);
  });

  let orderId;
  it('places a cash-on-delivery order, decrements stock and empties the cart', async () => {
    const res = await customer.post('/api/orders').send({
      paymentMethod: 'COD',
      deliveryMethod: 'STANDARD',
      couponCode: 'TEST10',
      shippingAddress: { fullName: 'Jane Buyer', phone: '+1 555 0100', line1: '1 Test Street', city: 'Testville', postalCode: '12345', country: 'United States' },
      saveAddress: true,
    });
    expect(res.status).toBe(201);
    orderId = res.body.order.id;
    expect(res.body.order.total).toBe(7279);
    expect(res.body.order.items).toHaveLength(2);
    expect((await prisma.product.findUnique({ where: { id: product.id } })).stock).toBe(3);
    const large = await prisma.productVariant.findUnique({ where: { sku: 'T-TEE-L' } });
    expect(large.stock).toBe(0);
    expect((await customer.get('/api/cart')).body.cart.items).toHaveLength(0);
    expect((await customer.get('/api/account/addresses')).body.addresses).toHaveLength(1);
  });

  it('does not allow the same coupon twice for one customer', async () => {
    await customer.post('/api/cart').send({ productId: product.id, quantity: 1 });
    const res = await customer.post('/api/cart/quote').send({ couponCode: 'TEST10' });
    expect(res.body.quote.couponError).toMatch(/already used/);
  });

  it('refuses to oversell', async () => {
    await prisma.product.update({ where: { id: product.id }, data: { stock: 0 } });
    const res = await customer.post('/api/orders').send({
      paymentMethod: 'COD',
      shippingAddress: { fullName: 'Jane Buyer', phone: '+1 555 0100', line1: '1 Test Street', city: 'Testville', postalCode: '12345', country: 'US' },
    });
    expect(res.status).toBe(409);
    await prisma.product.update({ where: { id: product.id }, data: { stock: 3 } });
  });

  it('rejects card payments when Stripe is not configured', async () => {
    const res = await customer.post('/api/orders').send({
      paymentMethod: 'STRIPE',
      shippingAddress: { fullName: 'Jane Buyer', phone: '+1 555 0100', line1: '1 Test Street', city: 'Testville', postalCode: '12345', country: 'US' },
    });
    expect(res.status).toBe(400);
  });

  it('lets the customer see and cancel their order, restoring stock exactly once', async () => {
    const list = await customer.get('/api/orders/my-orders');
    expect(list.body.orders.map((o) => o.id)).toContain(orderId);
    const cancel = await customer.post(`/api/orders/my-orders/${orderId}/cancel`);
    expect(cancel.status).toBe(200);
    expect(cancel.body.order.status).toBe('CANCELLED');
    expect((await prisma.product.findUnique({ where: { id: product.id } })).stock).toBe(5);
    expect((await customer.post(`/api/orders/my-orders/${orderId}/cancel`)).status).toBe(400);
    expect((await prisma.product.findUnique({ where: { id: product.id } })).stock).toBe(5);
  });

  it('hides other customers’ orders', async () => {
    const other = await client();
    await other.post('/api/auth/register').send({ name: 'Other', email: 'other@test.local', password: PASSWORD });
    expect((await other.get(`/api/orders/my-orders/${orderId}`)).status).toBe(404);
  });
});

describe('administration', () => {
  let adminClient;
  beforeAll(async () => {
    adminClient = await client();
    const res = await adminClient.post('/api/auth/login').send({ email: admin.email, password: ADMIN_PASSWORD });
    expect(res.status).toBe(200);
  });

  it('creates, updates and deletes a product', async () => {
    const created = await adminClient.post('/api/products').send({
      name: 'Admin Vase', sku: 'A-VASE', description: 'Created from the admin test.', price: 4500, stock: 7, categoryId: category.id,
      images: [{ url: 'https://example.com/vase.jpg' }], specifications: { Material: 'Glass' },
    });
    expect(created.status).toBe(201);
    expect(created.body.product.slug).toBe('admin-vase');
    const id = created.body.product.id;
    const updated = await adminClient.put(`/api/products/${id}`).send({ name: 'Admin Vase', sku: 'A-VASE', description: 'Updated description.', price: 3900, compareAtPrice: 4500, stock: 9, categoryId: category.id });
    expect(updated.body.product.price).toBe(3900);
    expect(updated.body.product.discountPercent).toBe(13);
    expect((await adminClient.delete(`/api/products/${id}`)).status).toBe(200);
    expect((await request(app).get(`/api/products/${id}`)).status).toBe(404);
  });

  it('rejects invalid product data', async () => {
    const res = await adminClient.post('/api/products').send({ name: 'X', sku: '', description: 'short', price: -1, categoryId: category.id });
    expect(res.status).toBe(400);
  });

  it('moves an order through the fulfilment workflow', async () => {
    await customer.post('/api/cart').send({ productId: product.id, quantity: 1 });
    const placed = await customer.post('/api/orders').send({
      paymentMethod: 'COD',
      shippingAddressId: (await customer.get('/api/account/addresses')).body.addresses[0].id,
    });
    expect(placed.status).toBe(201);
    const id = placed.body.order.id;
    expect((await adminClient.patch(`/api/admin/orders/${id}/status`).send({ status: 'DELIVERED' })).status).toBe(400); // can't skip steps
    for (const status of ['PROCESSING', 'SHIPPED', 'DELIVERED']) {
      const res = await adminClient.patch(`/api/admin/orders/${id}/status`).send({ status, trackingNumber: status === 'SHIPPED' ? 'TRK123' : undefined });
      expect(res.status).toBe(200);
      expect(res.body.order.status).toBe(status);
    }
    const order = await prisma.order.findUnique({ where: { id } });
    expect(order.paymentStatus).toBe('PAID'); // cash collected on delivery
    expect(order.trackingNumber).toBe('TRK123');
  });

  it('computes dashboard statistics from the database', async () => {
    const res = await adminClient.get('/api/admin/dashboard');
    expect(res.status).toBe(200);
    expect(res.body.stats.totalOrders).toBe(await prisma.order.count());
    expect(res.body.stats.revenue).toBeGreaterThan(0);
    expect(res.body.monthlyRevenue).toHaveLength(12);
    const analytics = await adminClient.get('/api/admin/analytics');
    expect(analytics.status).toBe(200);
    expect(analytics.body.summary.orders).toBeGreaterThan(0);
  });

  it('manages coupons', async () => {
    const res = await adminClient.post('/api/admin/coupons').send({ code: 'save5', type: 'FIXED', value: 500, perUserLimit: 1, isActive: true });
    expect(res.status).toBe(201);
    expect(res.body.coupon.code).toBe('SAVE5');
    const toggled = await adminClient.patch(`/api/admin/coupons/${res.body.coupon.id}/toggle`);
    expect(toggled.body.coupon.isActive).toBe(false);
    expect((await adminClient.post('/api/admin/coupons').send({ code: 'BAD', type: 'PERCENTAGE', value: 150, perUserLimit: 1 })).status).toBe(400);
  });

  it('never exposes payment secrets in public settings', async () => {
    const res = await request(app).get('/api/store/settings');
    expect(JSON.stringify(res.body)).not.toMatch(/sk_|whsec_|STRIPE_SECRET/);
    const pay = await request(app).get('/api/payments/config');
    expect(Object.keys(pay.body)).toEqual(['methods', 'stripePublishableKey']);
  });

  it('prevents an admin from removing their own admin role', async () => {
    const res = await adminClient.patch(`/api/admin/customers/${admin.id}`).send({ role: 'CUSTOMER' });
    expect(res.status).toBe(400);
  });
});
