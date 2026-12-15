import { escapeRegex, toNumber } from '../utils/pagination.js';

export const SORTS = {
  newest: { createdAt: -1 },
  'price-asc': { price: 1 },
  'price-desc': { price: -1 },
  rating: { rating: -1, numReviews: -1 },
  popular: { sold: -1 },
};

/** Builds a MongoDB filter from shop query params. Pure, unit tested. */
export function buildProductFilter(query = {}, { includeInactive = false } = {}) {
  const filter = includeInactive ? {} : { active: true };
  const q = String(query.q || '').trim();
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: rx }, { brand: rx }, { category: rx }, { tags: rx }];
  }
  if (query.category) filter.category = String(query.category);
  if (query.brand) filter.brand = String(query.brand);

  const min = toNumber(query.minPrice);
  const max = toNumber(query.maxPrice);
  if (min !== undefined || max !== undefined) {
    filter.price = {};
    if (min !== undefined) filter.price.$gte = min;
    if (max !== undefined) filter.price.$lte = max;
  }
  if (query.inStock === 'true') filter.stock = { $gt: 0 };
  if (query.featured === 'true') filter.featured = true;
  if (query.minRating) filter.rating = { $gte: toNumber(query.minRating) || 0 };
  return filter;
}

export const sortFor = (key) => SORTS[key] || SORTS.newest;

export function slugify(text) {
  return String(text)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}
