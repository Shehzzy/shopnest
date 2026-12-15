import { z } from 'zod';
import { Product } from '../models/Product.js';
import { Review } from '../models/Review.js';
import { Order } from '../models/Order.js';
import { ApiError, notFound } from '../utils/ApiError.js';
import { parsePagination, paginated } from '../utils/pagination.js';
import { buildProductFilter, sortFor, slugify } from '../lib/productQuery.js';

export const productSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(120),
  description: z.string().trim().min(10, 'Add a description (10+ characters)').max(4000),
  brand: z.string().trim().max(60).optional().default(''),
  category: z.string().trim().min(2, 'Category is required').max(60),
  tags: z.array(z.string().trim().max(30)).max(10).optional().default([]),
  price: z.coerce.number().min(0, 'Price must be 0 or more'),
  comparePrice: z.union([z.null(), z.coerce.number().min(0)]).optional(),
  images: z.array(z.string().trim().url('Each image must be a valid URL')).min(1, 'Add at least one image URL').max(8),
  stock: z.coerce.number().int('Stock must be a whole number').min(0),
  featured: z.boolean().optional().default(false),
  active: z.boolean().optional().default(true),
});

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1, 'Choose a rating').max(5),
  comment: z.string().trim().min(5, 'Write at least a few words').max(1000),
});

/** GET /api/products — public catalogue with search, filters, sort, pagination. */
export async function listProducts(req, res) {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 12 });
  const filter = buildProductFilter(req.query);
  const [items, total] = await Promise.all([
    Product.find(filter).sort(sortFor(req.query.sort)).skip(skip).limit(limit).lean(),
    Product.countDocuments(filter),
  ]);
  res.json(paginated(items, total, page, limit));
}

/** GET /api/products/meta — categories, brands and price range for filters. */
export async function productMeta(_req, res) {
  const [categories, brands, range] = await Promise.all([
    Product.aggregate([{ $match: { active: true } }, { $group: { _id: '$category', count: { $sum: 1 }, image: { $first: { $first: '$images' } } } }, { $sort: { _id: 1 } }]),
    Product.distinct('brand', { active: true, brand: { $ne: '' } }),
    Product.aggregate([{ $match: { active: true } }, { $group: { _id: null, min: { $min: '$price' }, max: { $max: '$price' } } }]),
  ]);
  res.json({
    categories: categories.map((c) => ({ name: c._id, count: c.count, image: c.image })),
    brands: brands.sort(),
    priceRange: range[0] ? { min: range[0].min, max: range[0].max } : { min: 0, max: 0 },
  });
}

/** GET /api/products/:slug — product with reviews and related items. */
export async function getProduct(req, res) {
  const product = await Product.findOne({ slug: req.params.slug, active: true }).lean();
  if (!product) throw notFound('Product');
  const [reviews, related] = await Promise.all([
    Review.find({ product: product._id }).sort({ createdAt: -1 }).limit(20).lean(),
    Product.find({ active: true, category: product.category, _id: { $ne: product._id } }).limit(4).lean(),
  ]);
  res.json({ product, reviews, related });
}

/** POST /api/products/:id/reviews — only customers with a delivered order for this product. */
export async function addReview(req, res) {
  const product = await Product.findById(req.params.id);
  if (!product) throw notFound('Product');
  const purchased = await Order.exists({ user: req.user._id, status: 'delivered', 'items.product': product._id });
  if (!purchased) throw new ApiError(403, 'You can review products after your order has been delivered');
  const review = await Review.create({ ...req.body, product: product._id, user: req.user._id, name: req.user.name });
  await Review.recalculate(product._id);
  res.status(201).json({ review });
}

/* ---------- Admin ---------- */

export async function adminListProducts(req, res) {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 20 });
  const filter = buildProductFilter(req.query, { includeInactive: true });
  if (req.query.lowStock === 'true') filter.stock = { $lte: 5 };
  const [items, total] = await Promise.all([Product.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(), Product.countDocuments(filter)]);
  res.json(paginated(items, total, page, limit));
}

async function uniqueSlug(name, ignoreId) {
  const base = slugify(name) || 'product';
  let slug = base;
  for (let i = 2; await Product.exists({ slug, ...(ignoreId && { _id: { $ne: ignoreId } }) }); i++) slug = `${base}-${i}`;
  return slug;
}

export async function createProduct(req, res) {
  const product = await Product.create({ ...req.body, slug: await uniqueSlug(req.body.name) });
  res.status(201).json({ product });
}

export async function updateProduct(req, res) {
  const product = await Product.findById(req.params.id);
  if (!product) throw notFound('Product');
  if (req.body.name !== product.name) product.slug = await uniqueSlug(req.body.name, product._id);
  Object.assign(product, req.body);
  await product.save();
  res.json({ product });
}

export async function deleteProduct(req, res) {
  const product = await Product.findById(req.params.id);
  if (!product) throw notFound('Product');
  // Products that appear in orders are archived, not deleted, to keep history intact.
  if (await Order.exists({ 'items.product': product._id })) {
    product.active = false;
    await product.save();
    return res.json({ archived: true, product });
  }
  await Review.deleteMany({ product: product._id });
  await product.deleteOne();
  res.json({ deleted: true });
}
