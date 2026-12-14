// Categories and brands
import { prisma } from '../config/prisma.js';
import { ApiError } from '../utils/ApiError.js';
import { slugify } from '../utils/helpers.js';

export async function listCategories(req, res) {
  const categories = await prisma.category.findMany({
    orderBy: { name: 'asc' },
    include: { _count: { select: { products: { where: { isActive: true } } } } },
  });
  res.json({ categories: categories.map(({ _count, ...c }) => ({ ...c, productCount: _count.products })) });
}

export async function createCategory(req, res) {
  const category = await prisma.category.create({ data: { ...req.body, slug: slugify(req.body.name) } });
  res.status(201).json({ category });
}

export async function updateCategory(req, res) {
  const category = await prisma.category.update({ where: { id: req.params.id }, data: { ...req.body, slug: slugify(req.body.name) } });
  res.json({ category });
}

export async function deleteCategory(req, res) {
  const count = await prisma.product.count({ where: { categoryId: req.params.id } });
  if (count > 0) throw ApiError.conflict(`This category still has ${count} product(s). Move or delete them first.`);
  await prisma.category.delete({ where: { id: req.params.id } });
  res.json({ message: 'Category deleted' });
}

export async function listBrands(req, res) {
  const brands = await prisma.brand.findMany({
    orderBy: { name: 'asc' },
    include: { _count: { select: { products: { where: { isActive: true } } } } },
  });
  res.json({ brands: brands.map(({ _count, ...b }) => ({ ...b, productCount: _count.products })) });
}

export async function createBrand(req, res) {
  const brand = await prisma.brand.create({ data: { ...req.body, slug: slugify(req.body.name) } });
  res.status(201).json({ brand });
}

export async function updateBrand(req, res) {
  const brand = await prisma.brand.update({ where: { id: req.params.id }, data: { ...req.body, slug: slugify(req.body.name) } });
  res.json({ brand });
}

export async function deleteBrand(req, res) {
  // Products keep existing; their brand is cleared (onDelete: SetNull)
  await prisma.brand.delete({ where: { id: req.params.id } });
  res.json({ message: 'Brand deleted' });
}
