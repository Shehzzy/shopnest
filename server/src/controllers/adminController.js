import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { User } from '../models/User.js';

/** GET /api/admin/stats — dashboard KPIs and chart data. */
export async function stats(_req, res) {
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - 13);

  const [revenueAgg, orderCount, customers, products, lowStock, byStatus, daily, topProducts, recent] = await Promise.all([
    Order.aggregate([{ $match: { status: { $ne: 'cancelled' } } }, { $group: { _id: null, total: { $sum: '$total' } } }]),
    Order.countDocuments(),
    User.countDocuments({ role: 'customer' }),
    Product.countDocuments({ active: true }),
    Product.find({ active: true, stock: { $lte: 5 } }).sort({ stock: 1 }).limit(8).select('name stock slug images').lean(),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Order.aggregate([
      { $match: { createdAt: { $gte: since }, status: { $ne: 'cancelled' } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, revenue: { $sum: '$total' }, orders: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Product.find({ sold: { $gt: 0 } }).sort({ sold: -1 }).limit(5).select('name sold price').lean(),
    Order.find().sort({ createdAt: -1 }).limit(6).populate('user', 'name').lean(),
  ]);

  // Fill missing days so the chart has a continuous 14-day axis.
  const map = new Map(daily.map((d) => [d._id, d]));
  const sales = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(since);
    d.setDate(d.getDate() + i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return { date: key, revenue: map.get(key)?.revenue || 0, orders: map.get(key)?.orders || 0 };
  });

  res.json({
    revenue: revenueAgg[0]?.total || 0,
    orderCount,
    customers,
    products,
    lowStock,
    byStatus: Object.fromEntries(byStatus.map((s) => [s._id, s.count])),
    sales,
    topProducts,
    recent,
  });
}
