import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const KEY = 'shopnest.cart.v1';
const FREE_SHIPPING = 5000;
const SHIPPING_FEE = 250;
const CartContext = createContext(null);

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(raw) ? raw.filter((i) => i && i.productId && i.qty > 0) : [];
  } catch {
    return [];
  }
}

/**
 * Cart persisted in localStorage. Prices shown here are for display only —
 * the server recalculates everything from the database at checkout.
 */
export function CartProvider({ children }) {
  const [items, setItems] = useState(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {
      /* storage unavailable: cart still works for this visit */
    }
  }, [items]);

  const add = useCallback((product, qty = 1) => {
    setItems((list) => {
      const existing = list.find((i) => i.productId === product._id);
      const max = product.stock;
      if (existing) return list.map((i) => (i.productId === product._id ? { ...i, qty: Math.min(max, i.qty + qty), stock: max, price: product.price } : i));
      return [...list, { productId: product._id, slug: product.slug, name: product.name, image: product.images?.[0], price: product.price, stock: max, qty: Math.min(max, qty) }];
    });
  }, []);

  const setQty = useCallback((productId, qty) => setItems((l) => l.map((i) => (i.productId === productId ? { ...i, qty: Math.max(1, Math.min(i.stock || 99, qty)) } : i))), []);
  const remove = useCallback((productId) => setItems((l) => l.filter((i) => i.productId !== productId)), []);
  const clear = useCallback(() => setItems([]), []);

  const value = useMemo(() => {
    const count = items.reduce((n, i) => n + i.qty, 0);
    const subtotal = items.reduce((n, i) => n + i.price * i.qty, 0);
    const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING ? 0 : SHIPPING_FEE;
    return { items, count, subtotal, shipping, total: subtotal + shipping, freeShippingAt: FREE_SHIPPING, add, setQty, remove, clear };
  }, [items, add, setQty, remove, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}
