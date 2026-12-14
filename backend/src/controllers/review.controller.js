import { prisma } from '../config/prisma.js';
import { ApiError } from '../utils/ApiError.js';
import { pageMeta, paginate } from '../utils/helpers.js';

async function refreshRating(productId, tx = prisma) {
  const agg = await tx.review.aggregate({ where: { productId }, _avg: { rating: true }, _count: true });
  await tx.product.update({
    where: { id: productId },
    data: { ratingAvg: Math.round((agg._avg.rating ?? 0) * 10) / 10, ratingCount: agg._count },
  });
}

export async function listReviews(req, res) {
  const { page, limit, skip } = paginate(req.query, { defaultLimit: 10, maxLimit: 50 });
  const where = { productId: req.params.id };
  const [total, reviews, breakdown] = await Promise.all([
    prisma.review.count({ where }),
    prisma.review.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: { user: { select: { id: true, name: true, avatarUrl: true } } },
    }),
    prisma.review.groupBy({ by: ['rating'], where, _count: true }),
  ]);
  const distribution = Object.fromEntries([5, 4, 3, 2, 1].map((r) => [r, breakdown.find((b) => b.rating === r)?._count ?? 0]));
  let myReview = null;
  if (req.user) myReview = await prisma.review.findUnique({ where: { userId_productId: { userId: req.user.id, productId: req.params.id } } });
  res.json({ reviews, distribution, myReview, pagination: pageMeta(total, page, limit) });
}

/** Create or update the current user's review of a product. */
export async function upsertReview(req, res) {
  const product = await prisma.product.findFirst({ where: { id: req.params.id, isActive: true } });
  if (!product) throw ApiError.notFound('Product not found');
  const purchased = await prisma.orderItem.findFirst({
    where: { productId: product.id, order: { userId: req.user.id, status: 'DELIVERED' } },
    select: { id: true },
  });
  const review = await prisma.$transaction(async (tx) => {
    const r = await tx.review.upsert({
      where: { userId_productId: { userId: req.user.id, productId: product.id } },
      update: { ...req.body, isVerifiedPurchase: Boolean(purchased) },
      create: { ...req.body, userId: req.user.id, productId: product.id, isVerifiedPurchase: Boolean(purchased) },
    });
    await refreshRating(product.id, tx);
    return r;
  });
  res.status(201).json({ review });
}

export async function deleteReview(req, res) {
  const review = await prisma.review.findUnique({ where: { id: req.params.reviewId } });
  if (!review) throw ApiError.notFound('Review not found');
  if (review.userId !== req.user.id && req.user.role !== 'ADMIN') throw ApiError.forbidden();
  await prisma.$transaction(async (tx) => {
    await tx.review.delete({ where: { id: review.id } });
    await refreshRating(review.productId, tx);
  });
  res.json({ message: 'Review deleted' });
}
