import { Link } from 'react-router-dom';
import { Minus, Plus, Trash2, ShoppingBag } from 'lucide-react';
import Button from '../components/ui/Button';
import { EmptyState } from '../components/ui/States';
import { useCart } from '../context/CartContext';
import { money } from '../lib/format';

export default function Cart() {
  const { items, subtotal, shipping, total, freeShippingAt, setQty, remove } = useCart();

  if (!items.length)
    return (
      <div className="px-4 py-24">
        <EmptyState icon={ShoppingBag} title="Your cart is empty" text="Browse the shop and add something you love." action={<Button to="/shop">Start shopping</Button>} />
      </div>
    );

  const remaining = freeShippingAt - subtotal;
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-slate-900">Your cart</h1>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <ul className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
          {items.map((i) => (
            <li key={i.productId} className="flex gap-4 p-4">
              <img src={i.image} alt="" className="size-24 shrink-0 rounded-xl object-cover" />
              <div className="flex min-w-0 flex-1 flex-col">
                <Link to={`/product/${i.slug}`} className="font-semibold text-slate-900 hover:text-brand-700">{i.name}</Link>
                <p className="text-sm text-slate-500">{money(i.price)} each</p>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-3">
                  <div className="flex items-center rounded-lg border border-slate-300">
                    <button type="button" onClick={() => setQty(i.productId, i.qty - 1)} disabled={i.qty <= 1} aria-label={`Decrease ${i.name}`} className="grid size-9 place-items-center disabled:opacity-40"><Minus className="size-4" /></button>
                    <span className="w-8 text-center text-sm font-semibold">{i.qty}</span>
                    <button type="button" onClick={() => setQty(i.productId, i.qty + 1)} disabled={i.stock && i.qty >= i.stock} aria-label={`Increase ${i.name}`} className="grid size-9 place-items-center disabled:opacity-40"><Plus className="size-4" /></button>
                  </div>
                  <p className="font-bold text-slate-900">{money(i.price * i.qty)}</p>
                  <button type="button" onClick={() => remove(i.productId)} aria-label={`Remove ${i.name}`} className="grid size-9 place-items-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600">
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <aside className="h-fit rounded-2xl border border-slate-200 bg-slate-50 p-6 lg:sticky lg:top-28">
          <h2 className="text-lg font-semibold text-slate-900">Order summary</h2>
          {remaining > 0 ? (
            <p className="mt-3 rounded-xl bg-brand-50 p-3 text-sm text-brand-800">Add {money(remaining)} more for free delivery.</p>
          ) : (
            <p className="mt-3 rounded-xl bg-brand-50 p-3 text-sm font-semibold text-brand-800">You’ve unlocked free delivery.</p>
          )}
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-slate-600">Subtotal</dt><dd>{money(subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-600">Delivery</dt><dd>{shipping ? money(shipping) : 'Free'}</dd></div>
            <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-bold"><dt>Total</dt><dd>{money(total)}</dd></div>
          </dl>
          <Button to="/checkout" size="lg" className="mt-6 w-full">Proceed to checkout</Button>
          <p className="mt-3 text-center text-xs text-slate-500">Final prices and stock are confirmed when you place your order.</p>
        </aside>
      </div>
    </div>
  );
}
