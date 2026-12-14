import { prisma } from '../config/prisma.js';
import { ApiError } from '../utils/ApiError.js';
import { toPublicUser } from '../utils/helpers.js';
import { productListInclude, serializeProduct } from './product.controller.js';

// ---------- Profile ----------
export async function getProfile(req, res) {
  const [orderCount, wishlistCount, addressCount, spent] = await Promise.all([
    prisma.order.count({ where: { userId: req.user.id } }),
    prisma.wishlist.count({ where: { userId: req.user.id } }),
    prisma.shippingAddress.count({ where: { userId: req.user.id } }),
    prisma.order.aggregate({ where: { userId: req.user.id, paymentStatus: 'PAID' }, _sum: { total: true } }),
  ]);
  res.json({ user: toPublicUser(req.user), stats: { orderCount, wishlistCount, addressCount, totalSpent: spent._sum.total ?? 0 } });
}

export async function updateProfile(req, res) {
  const data = req.body;
  if (data.email && data.email !== req.user.email) {
    const taken = await prisma.user.findUnique({ where: { email: data.email } });
    if (taken) throw ApiError.conflict('That email is already used by another account');
  }
  const user = await prisma.user.update({ where: { id: req.user.id }, data });
  res.json({ user: toPublicUser(user) });
}

// ---------- Addresses ----------
export async function listAddresses(req, res) {
  const addresses = await prisma.shippingAddress.findMany({
    where: { userId: req.user.id },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
  });
  res.json({ addresses });
}

export async function createAddress(req, res) {
  const count = await prisma.shippingAddress.count({ where: { userId: req.user.id } });
  if (count >= 10) throw ApiError.badRequest('You can save up to 10 addresses');
  const isDefault = req.body.isDefault || count === 0;
  const address = await prisma.$transaction(async (tx) => {
    if (isDefault) await tx.shippingAddress.updateMany({ where: { userId: req.user.id }, data: { isDefault: false } });
    return tx.shippingAddress.create({ data: { ...req.body, isDefault, userId: req.user.id } });
  });
  res.status(201).json({ address });
}

export async function updateAddress(req, res) {
  const existing = await prisma.shippingAddress.findFirst({ where: { id: req.params.id, userId: req.user.id } });
  if (!existing) throw ApiError.notFound('Address not found');
  const address = await prisma.$transaction(async (tx) => {
    if (req.body.isDefault) await tx.shippingAddress.updateMany({ where: { userId: req.user.id }, data: { isDefault: false } });
    return tx.shippingAddress.update({ where: { id: existing.id }, data: req.body });
  });
  res.json({ address });
}

export async function deleteAddress(req, res) {
  const existing = await prisma.shippingAddress.findFirst({ where: { id: req.params.id, userId: req.user.id } });
  if (!existing) throw ApiError.notFound('Address not found');
  await prisma.shippingAddress.delete({ where: { id: existing.id } });
  if (existing.isDefault) {
    const next = await prisma.shippingAddress.findFirst({ where: { userId: req.user.id }, orderBy: { createdAt: 'desc' } });
    if (next) await prisma.shippingAddress.update({ where: { id: next.id }, data: { isDefault: true } });
  }
  res.json({ message: 'Address deleted' });
}

// ---------- Wishlist ----------
export async function getWishlist(req, res) {
  const items = await prisma.wishlist.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: 'desc' },
    include: { product: { include: productListInclude } },
  });
  res.json({ items: items.filter((i) => i.product.isActive).map((i) => ({ id: i.id, addedAt: i.createdAt, product: serializeProduct(i.product) })) });
}

export async function addToWishlist(req, res) {
  const product = await prisma.product.findFirst({ where: { id: req.params.productId, isActive: true } });
  if (!product) throw ApiError.notFound('Product not found');
  await prisma.wishlist.upsert({
    where: { userId_productId: { userId: req.user.id, productId: product.id } },
    update: {},
    create: { userId: req.user.id, productId: product.id },
  });
  res.status(201).json({ message: 'Added to wishlist' });
}

export async function removeFromWishlist(req, res) {
  await prisma.wishlist.deleteMany({ where: { userId: req.user.id, productId: req.params.productId } });
  res.json({ message: 'Removed from wishlist' });
}
