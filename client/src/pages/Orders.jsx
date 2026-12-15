import { Link } from 'react-router-dom';
import { Package } from 'lucide-react';
import { AsyncBoundary, EmptyState } from '../components/ui/States';
import { Badge } from '../components/ui/Misc';
import Button from '../components/ui/Button';
import { useFetch } from '../hooks/useFetch';
import { api } from '../lib/api';
import { money, formatDate, capitalize } from '../lib/format';
import { STATUS_TONE } from '../lib/orderStatus';

export default function Orders() {
  const state = useFetch(() => api.get('/orders/mine'), []);
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-slate-900">My orders</h1>
      <div className="mt-8">
        <AsyncBoundary state={state}>
          {({ orders }) =>
            orders.length === 0 ? (
              <EmptyState icon={Package} title="No orders yet" text="When you place an order it will appear here." action={<Button to="/shop">Start shopping</Button>} />
            ) : (
              <ul className="space-y-4">
                {orders.map((o) => (
                  <li key={o._id}>
                    <Link to={`/orders/${o._id}`} className="block rounded-2xl border border-slate-200 p-5 transition hover:border-brand-300 hover:shadow-sm">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-slate-900">#{o.orderNumber}</p>
                          <p className="text-sm text-slate-500">{formatDate(o.createdAt)} · {o.items.reduce((n, i) => n + i.qty, 0)} items</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <Badge tone={STATUS_TONE[o.status]}>{capitalize(o.status)}</Badge>
                          <span className="font-bold">{money(o.total)}</span>
                        </div>
                      </div>
                      <div className="mt-4 flex -space-x-3">
                        {o.items.slice(0, 5).map((i) => (
                          <img key={i.product} src={i.image} alt="" className="size-12 rounded-full border-2 border-white object-cover" />
                        ))}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )
          }
        </AsyncBoundary>
      </div>
    </div>
  );
}
