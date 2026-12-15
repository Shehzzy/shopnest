import { useState } from 'react';
import { Search, Eye, ClipboardList } from 'lucide-react';
import Modal from '../../components/ui/Modal';
import Button from '../../components/ui/Button';
import { PageTitle, Table, Badge, Pagination } from '../../components/ui/Misc';
import { PageLoader, ErrorState, EmptyState } from '../../components/ui/States';
import { useFetch } from '../../hooks/useFetch';
import { useDebounce } from '../../hooks/useDebounce';
import { useToast } from '../../context/ToastContext';
import { api } from '../../lib/api';
import { money, formatDateTime, capitalize } from '../../lib/format';
import { STATUS_TONE, NEXT_STATUS } from '../../lib/orderStatus';

const STATUSES = ['', 'pending', 'processing', 'shipped', 'delivered', 'cancelled'];

export default function Orders() {
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounce(q);
  const state = useFetch(() => api.get('/admin/orders', { status, q: dq, page }), [status, dq, page]);
  const [viewing, setViewing] = useState(null);
  const [busy, setBusy] = useState('');
  const toast = useToast();

  const changeStatus = async (order, next) => {
    setBusy(next);
    try {
      const { order: updated } = await api.patch(`/admin/orders/${order._id}/status`, { status: next });
      toast.success(`Order #${order.orderNumber} marked ${next}`);
      setViewing((v) => (v ? { ...v, ...updated } : v));
      state.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy('');
    }
  };

  return (
    <>
      <PageTitle title="Orders" subtitle="Process and track customer orders" />
      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative max-w-xs flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
          <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Order #, name or phone" aria-label="Search orders" className="h-10 w-full rounded-lg border border-slate-300 pr-3 pl-9 text-sm" />
        </div>
        <div role="group" aria-label="Filter by status" className="no-scrollbar flex gap-1 overflow-x-auto">
          {STATUSES.map((s) => (
            <button key={s || 'all'} type="button" aria-pressed={status === s} onClick={() => { setStatus(s); setPage(1); }} className={`h-10 shrink-0 rounded-lg px-3 text-sm font-medium ${status === s ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'}`}>
              {s ? capitalize(s) : 'All'}
            </button>
          ))}
        </div>
      </div>
      {state.loading && !state.data ? (
        <PageLoader />
      ) : state.error ? (
        <ErrorState error={state.error} onRetry={state.reload} />
      ) : state.data.items.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No orders found" />
      ) : (
        <>
          <Table head={['Order', 'Customer', 'Date', 'Total', 'Status', '']} caption="Orders">
            {state.data.items.map((o) => (
              <tr key={o._id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-semibold">#{o.orderNumber}</td>
                <td className="px-4 py-3">{o.shippingAddress.fullName}<span className="block text-xs text-slate-500">{o.shippingAddress.city}</span></td>
                <td className="px-4 py-3 whitespace-nowrap text-slate-600">{formatDateTime(o.createdAt)}</td>
                <td className="px-4 py-3 font-semibold">{money(o.total)}</td>
                <td className="px-4 py-3"><Badge tone={STATUS_TONE[o.status]}>{capitalize(o.status)}</Badge></td>
                <td className="px-4 py-3 text-right">
                  <button type="button" onClick={() => setViewing(o)} aria-label={`View order ${o.orderNumber}`} className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"><Eye className="size-4" /></button>
                </td>
              </tr>
            ))}
          </Table>
          <Pagination page={state.data.page} pages={state.data.pages} onChange={setPage} />
        </>
      )}

      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing ? `Order #${viewing.orderNumber}` : ''} size="max-w-2xl">
        {viewing && (
          <div className="space-y-5 text-sm">
            <div className="flex items-center gap-3"><Badge tone={STATUS_TONE[viewing.status]}>{capitalize(viewing.status)}</Badge><span className="text-slate-500">{formatDateTime(viewing.createdAt)}</span></div>
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {viewing.items.map((i) => (
                <li key={i.product} className="flex items-center gap-3 p-3">
                  <img src={i.image} alt="" className="size-10 rounded-lg object-cover" />
                  <span className="flex-1">{i.name} × {i.qty}</span>
                  <span className="font-semibold">{money(i.price * i.qty)}</span>
                </li>
              ))}
            </ul>
            <div className="grid gap-4 sm:grid-cols-2">
              <address className="not-italic text-slate-600">
                <strong className="text-slate-900">{viewing.shippingAddress.fullName}</strong><br />{viewing.shippingAddress.address}<br />{viewing.shippingAddress.city}<br />{viewing.shippingAddress.phone}
              </address>
              <dl className="space-y-1">
                <div className="flex justify-between"><dt className="text-slate-600">Items</dt><dd>{money(viewing.itemsTotal)}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-600">Delivery</dt><dd>{money(viewing.shippingFee)}</dd></div>
                <div className="flex justify-between font-bold"><dt>Total (COD)</dt><dd>{money(viewing.total)}</dd></div>
              </dl>
            </div>
            {viewing.notes && <p className="rounded-xl bg-slate-50 p-3 text-slate-600">Note: {viewing.notes}</p>}
            <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
              {NEXT_STATUS[viewing.status].length === 0 ? (
                <p className="text-slate-500">This order is {viewing.status}; no further changes.</p>
              ) : (
                NEXT_STATUS[viewing.status].map((n) => (
                  <Button key={n} variant={n === 'cancelled' ? 'outline' : 'primary'} size="sm" loading={busy === n} onClick={() => changeStatus(viewing, n)} className={n === 'cancelled' ? 'text-red-600' : ''}>
                    Mark {n}
                  </Button>
                ))
              )}
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
