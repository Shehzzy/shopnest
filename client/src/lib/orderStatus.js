export const STATUS_TONE = { pending: 'amber', processing: 'blue', shipped: 'violet', delivered: 'green', cancelled: 'red' };
export const STATUS_STEPS = ['pending', 'processing', 'shipped', 'delivered'];
/** Mirrors the server's ORDER_FLOW (server/src/lib/pricing.js). */
export const NEXT_STATUS = { pending: ['processing', 'cancelled'], processing: ['shipped', 'cancelled'], shipped: ['delivered'], delivered: [], cancelled: [] };
