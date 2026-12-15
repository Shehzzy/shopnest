import { Navigate, useNavigate } from 'react-router-dom';
import { Banknote, Lock } from 'lucide-react';
import Button from '../components/ui/Button';
import { Input, Textarea, FormError } from '../components/ui/Field';
import { useForm } from '../hooks/useForm';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';
import { money } from '../lib/format';

const PHONE = /^\+?[0-9][0-9\s-]{8,16}[0-9]$/;
const validate = (v) => ({
  fullName: v.fullName.trim().length < 2 ? 'Enter the recipient name' : '',
  phone: !PHONE.test(v.phone.trim()) ? 'Enter a valid phone number' : '',
  address: v.address.trim().length < 8 ? 'Enter a full street address' : '',
  city: v.city.trim().length < 2 ? 'Enter a city' : '',
});

export default function Checkout() {
  const { items, subtotal, shipping, total, clear } = useCart();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const form = useForm({
    initial: { fullName: user?.name || '', phone: user?.phone || '', address: '', city: '', postalCode: '', notes: '' },
    validate,
    onSubmit: async ({ notes, ...address }) => {
      const { order } = await api.post('/orders', {
        items: items.map((i) => ({ product: i.productId, qty: i.qty })),
        shippingAddress: address,
        paymentMethod: 'cod',
        notes,
      });
      clear();
      toast.success('Order placed successfully');
      navigate(`/orders/${order._id}?placed=1`, { replace: true });
    },
  });

  if (!items.length) return <Navigate to="/cart" replace />;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-slate-900">Checkout</h1>
      <form noValidate onSubmit={form.handleSubmit} className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          <section className="rounded-2xl border border-slate-200 p-6">
            <h2 className="text-lg font-semibold text-slate-900">Delivery address</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Input form={form} name="fullName" label="Full name" autoComplete="name" required />
              <Input form={form} name="phone" label="Phone" type="tel" autoComplete="tel" placeholder="0300 1234567" required />
              <Input form={form} name="address" label="Street address" autoComplete="street-address" required className="sm:col-span-2" />
              <Input form={form} name="city" label="City" autoComplete="address-level2" required />
              <Input form={form} name="postalCode" label="Postal code" autoComplete="postal-code" hint="Optional" />
              <Textarea form={form} name="notes" label="Delivery notes" rows={2} hint="Optional, e.g. landmark or preferred time" className="sm:col-span-2" />
            </div>
          </section>
          <section className="rounded-2xl border border-slate-200 p-6">
            <h2 className="text-lg font-semibold text-slate-900">Payment</h2>
            <label className="mt-4 flex items-center gap-3 rounded-xl border-2 border-brand-600 bg-brand-50 p-4">
              <input type="radio" checked readOnly className="accent-brand-600" />
              <Banknote className="size-5 text-brand-700" aria-hidden="true" />
              <span>
                <span className="block font-semibold text-slate-900">Cash on delivery</span>
                <span className="text-sm text-slate-600">Pay in cash when your order arrives.</span>
              </span>
            </label>
            <p className="mt-3 text-xs text-slate-500">Online card payments are not enabled in this build. See the README for adding Stripe.</p>
          </section>
        </div>

        <aside className="h-fit rounded-2xl border border-slate-200 bg-slate-50 p-6 lg:sticky lg:top-28">
          <h2 className="text-lg font-semibold text-slate-900">Your order</h2>
          <ul className="mt-4 space-y-3">
            {items.map((i) => (
              <li key={i.productId} className="flex items-center gap-3 text-sm">
                <img src={i.image} alt="" className="size-12 rounded-lg object-cover" />
                <span className="flex-1">{i.name} <span className="text-slate-500">× {i.qty}</span></span>
                <span className="font-semibold">{money(i.price * i.qty)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-5 space-y-2 border-t border-slate-200 pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-slate-600">Subtotal</dt><dd>{money(subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-600">Delivery</dt><dd>{shipping ? money(shipping) : 'Free'}</dd></div>
            <div className="flex justify-between pt-2 text-base font-bold"><dt>Total</dt><dd>{money(total)}</dd></div>
          </dl>
          <div className="mt-5"><FormError message={form.submitError} /></div>
          <Button type="submit" size="lg" loading={form.submitting} className="mt-4 w-full">
            <Lock className="size-4" /> Place order
          </Button>
        </aside>
      </form>
    </div>
  );
}
