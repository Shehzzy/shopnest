import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Check } from 'lucide-react';
import { PageLoader, ErrorState } from '../components/ui/States';
import { Badge } from '../components/ui/Misc';
import { ConfirmDialog } from '../components/ui/Modal';
import Button from '../components/ui/Button';
import NotFound from './NotFound';
import { useFetch } from '../hooks/useFetch';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';
import { money, formatDate, formatDateTime, capitalize } from '../lib/format';
import { STATUS_TONE, STATUS_STEPS } from '../lib/orderStatus';

export default function OrderDetail() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const state = useFetch(() => api.get(`/orders/${id}`), [id]);
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  if (state.loading && !state.data) return <PageLoader />;
  if (state.error?.status === 404) return <NotFound />;
  if (state.error) return <div className="py-20"><ErrorState error={state.error} onRetry={state.reload} /></div>;
  const o = state.data.order;
  const stepIndex = STATUS_STEPS.indexOf(o.status);

  const cancel = async () => {
    setBusy(true);
    try {
      const { order } = await api.patch(`/orders/${o._id}/cancel`);
      state.setData({ order });
      toast.success('Your order has been cancelled');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
      setConfirm(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      {params.get('placed') && (
        <div role="status" className="mb-8 flex items-start gap-3 rounded-2xl bg-brand-50 p-5 text-brand-900">
          <CheckCircle2 className="size-6 shrink-0 text-brand-600" />
          <div>
            <p className="font-semibold">Thank you! Your order has been placed.</p>
            <p className="text-sm">We’ll contact you on {o.shippingAddress.phone} before delivery. Pay {money(o.total)} in cash when it arrives.</p>
          </div>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link to="/orders" className="text-sm text-slate-500 hover:text-brand-700">← My orders</Link>
          <h1 className="mt-1 text-3xl font-bold text-slate-900">Order #{o.orderNumber}</h1>
          <p className="text-sm text-slate-500">Placed {formatDateTime(o.createdAt)}</p>
        </div>
        <Badge tone={STATUS_TONE[o.status]} className="text-sm">{capitalize(o.status)}</Badge>
      </div>

      {o.status !== 'cancelled' && (
        <ol className="mt-8 grid grid-cols-4 gap-2" aria-label="Order progress">
          {STATUS_STEPS.map((s, i) => (
            <li key={s} className="text-center">
              <span className={`mx-auto grid size-9 place-items-center rounded-full text-sm font-bold ${i <= stepIndex ? 'bg-brand-600 text-white' : 'bg-slate-200 text-slate-500'}`}>
                {i < stepIndex ? <Check className="size-4" /> : i + 1}
              </span>
              <span className={`mt-2 block text-xs font-semibold ${i <= stepIndex ? 'text-slate-900' : 'text-slate-400'}`} aria-current={i === stepIndex ? 'step' : undefined}>
                {capitalize(s)}
              </span>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-10 grid gap-6 md:grid-cols-[1fr_300px]">
        <ul className="divide-y divide-slate-200 rounded-2xl border border-slate-200">
          {o.items.map((i) => (
            <li key={i.product} className="flex items-center gap-4 p-4">
              <img src={i.image} alt="" className="size-16 rounded-xl object-cover" />
              <div className="flex-1">
                <Link to={`/product/${i.slug}`} className="font-semibold text-slate-900 hover:text-brand-700">{i.name}</Link>
                <p className="text-sm text-slate-500">{money(i.price)} × {i.qty}</p>
              </div>
              <p className="font-semibold">{money(i.price * i.qty)}</p>
            </li>
          ))}
        </ul>
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 p-5 text-sm">
            <h2 className="font-semibold text-slate-900">Summary</h2>
            <dl className="mt-3 space-y-1.5">
              <div className="flex justify-between"><dt className="text-slate-600">Items</dt><dd>{money(o.itemsTotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-600">Delivery</dt><dd>{o.shippingFee ? money(o.shippingFee) : 'Free'}</dd></div>
              <div className="flex justify-between border-t border-slate-100 pt-2 font-bold"><dt>Total</dt><dd>{money(o.total)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-600">Payment</dt><dd>Cash on delivery{o.isPaid ? ' · Paid' : ''}</dd></div>
            </dl>
          </div>
          <div className="rounded-2xl border border-slate-200 p-5 text-sm">
            <h2 className="font-semibold text-slate-900">Deliver to</h2>
            <address className="mt-2 text-slate-600 not-italic">
              {o.shippingAddress.fullName}<br />{o.shippingAddress.address}<br />{o.shippingAddress.city} {o.shippingAddress.postalCode}<br />{o.shippingAddress.phone}
            </address>
          </div>
          <div className="rounded-2xl border border-slate-200 p-5 text-sm">
            <h2 className="font-semibold text-slate-900">History</h2>
            <ul className="mt-2 space-y-1 text-slate-600">
              {o.statusHistory.map((h, i) => (
                <li key={i}>{capitalize(h.status)} · {formatDate(h.at)}</li>
              ))}
            </ul>
          </div>
          {o.status === 'pending' && (
            <Button variant="outline" className="w-full text-red-600" onClick={() => setConfirm(true)}>Cancel order</Button>
          )}
        </div>
      </div>
      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} onConfirm={cancel} loading={busy} title="Cancel this order?" message="Items will be released back to stock. This cannot be undone." confirmLabel="Cancel order" />
    </div>
  );
}
