import { prisma } from '../config/prisma.js';
import { ApiError } from '../utils/ApiError.js';
import { pageMeta, paginate, slugify } from '../utils/helpers.js';
import { deleteImage, storeImage } from '../services/storage.service.js';

export const productListInclude = {
  images: { orderBy: { position: 'asc' }, take: 2 },
  category: { select: { id: true, name: true, slug: true } },
  brand: { select: { id: true, name: true, slug: true } },
  variants: { select: { id: true, size: true, color: true, colorHex: true, stock: true, price: true, sku: true } },
};

const detailInclude = {
  images: { orderBy: { position: 'asc' } },
  category: { select: { id: true, name: true, slug: true } },
  brand: { select: { id: true, name: true, slug: true } },
  variants: { orderBy: { createdAt: 'asc' } },
};

/** Adds derived, display-friendly fields. */
export function serializeProduct(p) {
  const now = new Date();
  const discountPercent = p.compareAtPrice && p.compareAtPrice > p.price ? Math.round((1 - p.price / p.compareAtPrice) * 100) : 0;
  return {
    ...p,
    discountPercent,
    inStock: p.stock > 0,
    isLowStock: p.stock > 0 && p.stock <= (p.lowStockThreshold ?? 5),
    isFlashSale: Boolean(p.flashSaleEndsAt && p.flashSaleEndsAt > now && discountPercent > 0),
  };
}

const SORTS = {
  newest: [{ createdAt: 'desc' }],
  'price-asc': [{ price: 'asc' }],
  'price-desc': [{ price: 'desc' }],
  popular: [{ soldCount: 'desc' }, { ratingCount: 'desc' }],
  rating: [{ ratingAvg: 'desc' }, { ratingCount: 'desc' }],
  name: [{ name: 'asc' }],
};

function buildWhere(q, { admin }) {
  const where = {};
  if (!admin || !q.includeInactive) where.isActive = true;
  if (admin && q.includeInactive) {
    delete where.isActive;
    if (q.status) where.isActive = q.status === 'active';
  }
  if (admin && q.lowStock) where.stock = { lte: prisma.product.fields.lowStockThreshold };
  if (q.search) {
    where.OR = [
      { name: { contains: q.search, mode: 'insensitive' } },
      { description: { contains: q.search, mode: 'insensitive' } },
      { sku: { contains: q.search, mode: 'insensitive' } },
      { brand: { name: { contains: q.search, mode: 'insensitive' } } },
      { category: { name: { contains: q.search, mode: 'insensitive' } } },
    ];
  }
  if (q.category) where.category = { slug: q.category };
  if (q.brand) where.brand = { slug: { in: q.brand.split(',').map((s) => s.trim()).filter(Boolean) } };
  if (q.minPrice !== undefined || q.maxPrice !== undefined) {
    where.price = {};
    if (q.minPrice !== undefined) where.price.gte = Math.round(q.minPrice * 100);
    if (q.maxPrice !== undefined) where.price.lte = Math.round(q.maxPrice * 100);
  }
  if (q.minRating) where.ratingAvg = { gte: q.minRating };
  if (q.inStock && !where.stock) where.stock = { gt: 0 };
  if (q.featured) where.isFeatured = true;
  if (q.onSale) where.compareAtPrice = { not: null };
  if (q.flashSale) {
    where.flashSaleEndsAt = { gt: new Date() };
    where.compareAtPrice = { not: null };
  }
  if (q.ids) where.id = { in: q.ids.split(',').slice(0, 100) };
  return where;
}

export async function listProducts(req, res) {
  const admin = req.user?.role === 'ADMIN';
  const { page, limit, skip } = paginate(req.query, { defaultLimit: 12 });
  const where = buildWhere(req.query, { admin });
  const [total, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({ where, include: productListInclude, orderBy: SORTS[req.query.sort || 'newest'], skip, take: limit }),
  ]);
  res.json({ products: products.map(serializeProduct), pagination: pageMeta(total, page, limit) });
}

/** Facets for the shop filters: brands, categories, price bounds. */
export async function productFacets(req, res) {
  const [categories, brands, bounds] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: 'asc' }, include: { _count: { select: { products: { where: { isActive: true } } } } } }),
    prisma.brand.findMany({ orderBy: { name: 'asc' }, include: { _count: { select: { products: { where: { isActive: true } } } } } }),
    prisma.product.aggregate({ where: { isActive: true }, _min: { price: true }, _max: { price: true } }),
  ]);
  res.json({
    categories: categories.map((c) => ({ id: c.id, name: c.name, slug: c.slug, count: c._count.products })),
    brands: brands.map((b) => ({ id: b.id, name: b.name, slug: b.slug, count: b._count.products })),
    priceRange: { min: bounds._min.price ?? 0, max: bounds._max.price ?? 0 },
  });
}

export async function getProduct(req, res) {
  const admin = req.user?.role === 'ADMIN';
  const key = req.params.id;
  const product = await prisma.product.findFirst({
    where: { OR: [{ id: key }, { slug: key }], ...(admin ? {} : { isActive: true }) },
    include: detailInclude,
  });
  if (!product) throw ApiError.notFound('Product not found');

  const related = await prisma.product.findMany({
    where: { categoryId: product.categoryId, isActive: true, id: { not: product.id } },
    include: productListInclude,
    orderBy: { soldCount: 'desc' },
    take: 8,
  });
  let inWishlist = false;
  if (req.user) {
    inWishlist = Boolean(await prisma.wishlist.findUnique({ where: { userId_productId: { userId: req.user.id, productId: product.id } } }));
  }
  res.json({ product: { ...serializeProduct(product), inWishlist }, related: related.map(serializeProduct) });
}

// ---------- Admin CRUD ----------
async function uniqueSlug(base, excludeId) {
  const root = slugify(base) || 'product';
  let slug = root;
  for (let i = 2; ; i++) {
    const clash = await prisma.product.findFirst({ where: { slug, ...(excludeId ? { id: { not: excludeId } } : {}) }, select: { id: true } });
    if (!clash) return slug;
    slug = `${root}-${i}`;
  }
}

/** When a product has variants its stock is the sum of variant stock. */
const effectiveStock = (data) => (data.variants?.length ? data.variants.reduce((s, v) => s + v.stock, 0) : data.stock);

export async function createProduct(req, res) {
  const { images = [], variants = [], ...data } = req.body;
  const slug = await uniqueSlug(data.slug || data.name);
  const product = await prisma.product.create({
    data: {
      ...data,
      slug,
      stock: effectiveStock({ stock: data.stock, variants }),
      images: { create: images.map((img, i) => ({ url: img.url, publicId: img.publicId ?? null, alt: img.alt ?? data.name, position: i })) },
      variants: { create: variants.map(({ id: _id, ...v }) => v) },
    },
    include: detailInclude,
  });
  res.status(201).json({ product: serializeProduct(product) });
}

export async function updateProduct(req, res) {
  const existing = await prisma.product.findUnique({ where: { id: req.params.id }, include: { images: true, variants: true } });
  if (!existing) throw ApiError.notFound('Product not found');
  const { images, variants, ...data } = req.body;
  const slug = data.slug && data.slug !== existing.slug ? await uniqueSlug(data.slug, existing.id) : existing.slug;

  const product = await prisma.$transaction(async (tx) => {
    if (images) {
      // Replace the gallery in the given order; delete files that were removed
      const keep = new Set(images.map((i) => i.url));
      const removed = existing.images.filter((i) => !keep.has(i.url));
      await tx.productImage.deleteMany({ where: { productId: existing.id } });
      await tx.productImage.createMany({
        data: images.map((img, i) => ({ productId: existing.id, url: img.url, publicId: img.publicId ?? null, alt: img.alt ?? data.name, position: i })),
      });
      removed.forEach((img) => deleteImage(img.publicId));
    }
    if (variants) {
      const incomingIds = variants.filter((v) => v.id).map((v) => v.id);
      await tx.productVariant.deleteMany({ where: { productId: existing.id, id: { notIn: incomingIds } } });
      for (const { id, ...v } of variants) {
        if (id && existing.variants.some((ev) => ev.id === id)) await tx.productVariant.update({ where: { id }, data: v });
        else await tx.productVariant.create({ data: { ...v, productId: existing.id } });
      }
    }
    return tx.product.update({
      where: { id: existing.id },
      data: { ...data, slug, stock: effectiveStock({ stock: data.stock, variants: variants ?? existing.variants }) },
      include: detailInclude,
    });
  });
  res.json({ product: serializeProduct(product) });
}

export async function updateStock(req, res) {
  const product = await prisma.product.findUnique({ where: { id: req.params.id }, include: { variants: true } });
  if (!product) throw ApiError.notFound('Product not found');
  if (product.variants.length) throw ApiError.badRequest('This product has variants: update stock per variant in the product editor');
  const updated = await prisma.product.update({ where: { id: product.id }, data: { stock: req.body.stock } });
  res.json({ product: serializeProduct(updated) });
}

export async function deleteProduct(req, res) {
  const product = await prisma.product.findUnique({ where: { id: req.params.id }, include: { images: true } });
  if (!product) throw ApiError.notFound('Product not found');
  await prisma.product.delete({ where: { id: product.id } });
  product.images.forEach((img) => deleteImage(img.publicId));
  res.json({ message: 'Product deleted' });
}

// ---------- Images ----------
/** Upload images (admin). Returns stored URLs; attach them via product create/update or directly to a product. */
export async function uploadImages(req, res) {
  if (!req.files?.length) throw ApiError.badRequest('No images were uploaded');
  const stored = [];
  for (const f of req.files) stored.push(await storeImage(f));
  res.status(201).json({ images: stored });
}

export async function addProductImages(req, res) {
  const product = await prisma.product.findUnique({ where: { id: req.params.id }, include: { images: true } });
  if (!product) throw ApiError.notFound('Product not found');
  if (!req.files?.length) throw ApiError.badRequest('No images were uploaded');
  let position = product.images.length;
  for (const f of req.files) {
    const { url, publicId } = await storeImage(f);
    await prisma.productImage.create({ data: { productId: product.id, url, publicId, alt: product.name, position: position++ } });
  }
  const images = await prisma.productImage.findMany({ where: { productId: product.id }, orderBy: { position: 'asc' } });
  res.status(201).json({ images });
}

export async function deleteProductImage(req, res) {
  const image = await prisma.productImage.findFirst({ where: { id: req.params.imageId, productId: req.params.id } });
  if (!image) throw ApiError.notFound('Image not found');
  await prisma.productImage.delete({ where: { id: image.id } });
  deleteImage(image.publicId);
  res.json({ message: 'Image deleted' });
}
