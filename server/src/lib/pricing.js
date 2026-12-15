/** Shop pricing rules — pure functions, unit tested in tests/lib.test.js. */
export const FREE_SHIPPING_THRESHOLD = 5000;
export const SHIPPING_FEE = 250;

export function shippingFor(itemsTotal) {
  if (itemsTotal <= 0) return 0;
  return itemsTotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
}

/** items: [{ price, qty }] -> totals in whole rupees. */
export function computeTotals(items) {
  const itemsTotal = items.reduce((sum, i) => sum + Math.round(i.price) * i.qty, 0);
  const shippingFee = shippingFor(itemsTotal);
  return { itemsTotal, shippingFee, total: itemsTotal + shippingFee };
}

/** Allowed order status transitions (admin side). */
export const ORDER_FLOW = {
  pending: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

export const canTransition = (from, to) => (ORDER_FLOW[from] || []).includes(to);
