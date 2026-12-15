import { z } from 'zod';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { ApiError, notFound } from '../utils/ApiError.js';
import { parsePagination, paginated, escapeRegex } from '../utils/pagination.js';
import { computeTotals, canTransition } from '../lib/pricing.js';

const phone = z.string().trim().regex(/^\+?[0-9][0-9\s-]{8,16}[0-9]$/, 'Enter a valid phone number');

export const createOrderSchema = z.object({
  items: z
    .array(z.object({ product: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid product'), qty: z.coerce.number().int().min(1).max(20) }))
    .min(1, 'Your cart is empty')
    .max(50),
  shippingAddress: z.object({
    fullName: z.string().trim().min(2, 'Enter the recipient name').max(80),
    phone,
    address: z.string().trim().min(8, 'Enter a full street address').max(200),
    city: z.string().trim().min(2, 'Enter a city').max(60),
    postalCode: z.string().trim().max(10).optional().or(z.literal('')),
  }),
  paymentMethod: z.literal('cod').default('cod'),
  notes: z.string().trim().max(500).optional().or(z.literal('')),
});

export const statusSchema = z.object({ status: z.enum(['processing', 'shipped', 'delivered', 'cancelled']) });

const orderNumber = () => `SN-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 1296).toString(36).toUpperCase().padStart(2, '0')}`;

async function restock(items) {
  await Promise.all(items.map((i) => Product.updateOne({ _id: i.product }, { $inc: { stock: i.qty, sold: -i.qty } })));
}

/**
 * POST /api/orders
 * Prices come from the database (never trusted from the client), and stock
 * is reserved with conditional atomic updates. If any item is out of stock,
 * the already-reserved items are released and the order is rejected.
 */
export async function createOrder(req, res) {
  // Merge duplicate lines.
  const qtyById = new Map();
  for (const { product, qty } of req.body.items) qtyById.set(product, (qtyById.get(product) || 0) + qty);

  const reserved = [];
  const items = [];
  try {
    for (const [id, qty] of qtyById) {
      const product = await Product.findOneAndUpdate({ _id: id, active: true, stock: { $gte: qty } }, { $inc: { stock: -qty, sold: qty } }, { new: true });
      if (!product) {
        const existing = await Product.findById(id).lean();
        throw new ApiError(
          409,
          existing && existing.active ? `Only ${existing.stock} left of “${existing.name}”. Please update your cart.` : 'A product in your cart is no longer available',
          { product: id },
        );
      }
      reserved.push({ product: product._id, qty });
      items.push({ product: product._id, name: product.name, slug: product.slug, image: product.images[0], price: product.price, qty });
    }

    const totals = computeTotals(items);
    const order = await Order.create({
      orderNumber: orderNumber(),
      user: req.user._id,
      items,
      shippingAddress: req.body.shippingAddress,
      paymentMethod: 'cod',
      notes: req.body.notes,
      ...totals,
      statusHistory: [{ status: 'pending', by: 'customer' }],
    });
    res.status(201).json({ order });
  } catch (err) {
    if (reserved.length) await restock(reserved);
    throw err;
  }
}

export async function myOrders(req, res) {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
  res.json({ orders });
}

export async function getOrder(req, res) {
  const order = await Order.findById(req.params.id).populate('user', 'name email').lean();
  if (!order) throw notFound('Order');
  if (req.user.role !== 'admin' && String(order.user._id) !== String(req.user._id)) throw notFound('Order');
  res.json({ order });
}

/** PATCH /api/orders/:id/cancel — customers can cancel while the order is still pending. */
export async function cancelMyOrder(req, res) {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) throw notFound('Order');
  if (order.status !== 'pending') throw new ApiError(400, 'This order is already being processed and can no longer be cancelled online');
  order.status = 'cancelled';
  order.statusHistory.push({ status: 'cancelled', by: 'customer' });
  await order.save();
  await restock(order.items);
  res.json({ order });
}

/* ---------- Admin ---------- */

export async function adminListOrders(req, res) {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 20 });
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(req.query.q), 'i');
    filter.$or = [{ orderNumber: rx }, { 'shippingAddress.fullName': rx }, { 'shippingAddress.phone': rx }];
  }
  const [items, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('user', 'name email').lean(),
    Order.countDocuments(filter),
  ]);
  res.json(paginated(items, total, page, limit));
}

export async function updateOrderStatus(req, res) {
  const order = await Order.findById(req.params.id);
  if (!order) throw notFound('Order');
  const { status } = req.body;
  if (!canTransition(order.status, status)) throw new ApiError(400, `Cannot change an order from “${order.status}” to “${status}”`);
  order.status = status;
  order.statusHistory.push({ status, by: 'admin' });
  if (status === 'delivered') order.isPaid = true; // cash collected on delivery
  await order.save();
  if (status === 'cancelled') await restock(order.items);
  res.json({ order });
}
