import { prisma } from '../config/prisma.js';
import { ApiError } from '../utils/ApiError.js';
import { lineKeyOf, quote } from '../services/pricing.service.js';

const MAX_QTY = 99;

const getOrCreateCart = (userId) =>
  prisma.cart.upsert({ where: { userId }, update: {}, create: { userId }, include: { items: { orderBy: { createdAt: 'asc' } } } });

/** Builds the cart response with live server-side prices, stock and totals. */
async function cartResponse(userId, { couponCode, deliveryMethod } = {}) {
  const cart = await getOrCreateCart(userId);
  const q = await quote(
    {
      items: cart.items.map((i) => ({ productId: i.productId, variantId: i.variantId, quantity: i.quantity })),
      couponCode,
      deliveryMethod,
      userId,
    },
    prisma,
  );
  const items = cart.items
    .map((ci) => {
      const line = q.lines.find((l) => l.productId === ci.productId && l.variantId === (ci.variantId ?? null));
      const issue = q.issues.find((x) => x.productId === ci.productId && (x.variantId ?? null) === (ci.variantId ?? null));
      return line ? { id: ci.id, ...line, issue: issue?.message ?? null } : null;
    })
    .filter(Boolean);
  const { lines: _l, ...totals } = q;
  return { id: cart.id, items, ...totals };
}

export async function getCart(req, res) {
  res.json({ cart: await cartResponse(req.user.id, { couponCode: req.query.coupon, deliveryMethod: req.query.delivery }) });
}

async function assertPurchasable(productId, variantId) {
  const product = await prisma.product.findFirst({ where: { id: productId, isActive: true }, include: { variants: true } });
  if (!product) throw ApiError.notFound('Product not found');
  if (product.variants.length && !variantId) throw ApiError.badRequest('Please select a size/colour option');
  const variant = variantId ? product.variants.find((v) => v.id === variantId) : null;
  if (variantId && !variant) throw ApiError.badRequest('Selected option is not available');
  const available = variant ? Math.min(variant.stock, product.stock) : product.stock;
  if (available <= 0) throw ApiError.badRequest(`${product.name} is out of stock`);
  return { product, variant, available };
}

export async function addToCart(req, res) {
  const { productId, variantId = null, quantity } = req.body;
  const { available, product } = await assertPurchasable(productId, variantId);
  const cart = await getOrCreateCart(req.user.id);
  const lineKey = lineKeyOf(productId, variantId);
  const existing = cart.items.find((i) => i.lineKey === lineKey);
  const newQty = Math.min((existing?.quantity ?? 0) + quantity, MAX_QTY);
  if (newQty > available) throw ApiError.badRequest(`Only ${available} of ${product.name} available`);
  await prisma.cartItem.upsert({
    where: { cartId_lineKey: { cartId: cart.id, lineKey } },
    update: { quantity: newQty },
    create: { cartId: cart.id, productId, variantId, lineKey, quantity: newQty },
  });
  res.status(201).json({ cart: await cartResponse(req.user.id) });
}

/** Merges a guest (localStorage) cart into the user's cart after login. */
export async function mergeCart(req, res) {
  const cart = await getOrCreateCart(req.user.id);
  for (const item of req.body.items) {
    try {
      const { available } = await assertPurchasable(item.productId, item.variantId ?? null);
      const lineKey = lineKeyOf(item.productId, item.variantId);
      const existing = cart.items.find((i) => i.lineKey === lineKey);
      const qty = Math.min(Math.max(existing?.quantity ?? 0, item.quantity), available, MAX_QTY);
      await prisma.cartItem.upsert({
        where: { cartId_lineKey: { cartId: cart.id, lineKey } },
        update: { quantity: qty },
        create: { cartId: cart.id, productId: item.productId, variantId: item.variantId ?? null, lineKey, quantity: qty },
      });
    } catch {
      // Skip items that are no longer purchasable
    }
  }
  res.json({ cart: await cartResponse(req.user.id) });
}

async function ownedItem(userId, itemId) {
  const item = await prisma.cartItem.findFirst({ where: { id: itemId, cart: { userId } } });
  if (!item) throw ApiError.notFound('Cart item not found');
  return item;
}

export async function updateCartItem(req, res) {
  const item = await ownedItem(req.user.id, req.params.id);
  const { available, product } = await assertPurchasable(item.productId, item.variantId);
  if (req.body.quantity > available) throw ApiError.badRequest(`Only ${available} of ${product.name} available`);
  await prisma.cartItem.update({ where: { id: item.id }, data: { quantity: req.body.quantity } });
  res.json({ cart: await cartResponse(req.user.id) });
}

export async function removeCartItem(req, res) {
  const item = await ownedItem(req.user.id, req.params.id);
  await prisma.cartItem.delete({ where: { id: item.id } });
  res.json({ cart: await cartResponse(req.user.id) });
}

export async function clearCart(req, res) {
  await prisma.cartItem.deleteMany({ where: { cart: { userId: req.user.id } } });
  res.json({ cart: await cartResponse(req.user.id) });
}

/**
 * Price quote. Logged-in users are quoted from their server cart; guests send their
 * local items. Either way the numbers come from the database.
 */
export async function getQuote(req, res) {
  const { couponCode, deliveryMethod } = req.body;
  if (req.user) {
    return res.json({ quote: await cartResponse(req.user.id, { couponCode, deliveryMethod }) });
  }
  const q = await quote({ items: req.body.items ?? [], couponCode, deliveryMethod }, prisma);
  res.json({ quote: { ...q, items: q.lines.map((l) => ({ ...l, issue: q.issues.find((x) => x.productId === l.productId && (x.variantId ?? null) === l.variantId)?.message ?? null })) } });
}
