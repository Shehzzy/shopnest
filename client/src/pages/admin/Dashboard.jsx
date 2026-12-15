import { Link } from 'react-router-dom';
import { Wallet, ShoppingCart, Users, Package, AlertTriangle } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { AsyncBoundary } from '../../components/ui/States';
import { StatCard, Card, PageTitle, Badge } from '../../components/ui/Misc';
import { useFetch } from '../../hooks/useFetch';
import { api } from '../../lib/api';
import { money, formatDate, capitalize } from '../../lib/format';
import { STATUS_TONE } from '../../lib/orderStatus';

export default function Dashboard() {
  const state = useFetch(() => api.get('/admin/stats'), []);
  return (
    <>
      <PageTitle title="Dashboard" subtitle="Store performance at a glance" />
      <AsyncBoundary state={state}>
        {(s) => (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard icon={Wallet} label="Revenue (excl. cancelled)" value={money(s.revenue)} />
              <StatCard icon={ShoppingCart} label="Orders" value={s.orderCount} hint={`${s.byStatus.pending || 0} pending`} tone="blue" />
              <StatCard icon={Users} label="Customers" value={s.customers} tone="violet" />
              <StatCard icon={Package} label="Active products" value={s.products} tone="amber" />
            </div>

            <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
              <Card className="p-5">
                <h2 className="font-semibold text-slate-900">Revenue, last 14 days</h2>
                <div className="mt-4 h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={s.sales} margin={{ left: 8, right: 8 }}>
                      <defs>
                        <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#059669" stopOpacity={0.3} />
                          <stop offset="100%" stopColor="#059669" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="date" tickFormatter={(d) => formatDate(d, { day: 'numeric', month: 'short' })} tick={{ fontSize: 12, fill: '#64748b' }} />
                      <YAxis tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : v)} tick={{ fontSize: 12, fill: '#64748b' }} width={44} />
                      <Tooltip formatter={(v, n) => (n === 'revenue' ? money(v) : v)} labelFormatter={(d) => formatDate(d)} />
                      <Area type="monotone" dataKey="revenue" stroke="#059669" strokeWidth={2} fill="url(#rev)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </Card>
              <Card className="p-5">
                <h2 className="flex items-center gap-2 font-semibold text-slate-900">
                  <AlertTriangle className="size-4 text-amber-500" /> Low stock
                </h2>
                {s.lowStock.length === 0 ? (
                  <p className="mt-4 text-sm text-slate-500">All products are well stocked.</p>
                ) : (
                  <ul className="mt-4 space-y-3">
                    {s.lowStock.map((p) => (
                      <li key={p._id} className="flex items-center gap-3 text-sm">
                        <img src={p.images[0]} alt="" className="size-10 rounded-lg object-cover" />
                        <span className="flex-1 truncate">{p.name}</span>
                        <Badge tone={p.stock === 0 ? 'red' : 'amber'}>{p.stock} left</Badge>
                      </li>
                    ))}
                  </ul>
                )}
                <Link to="/admin/products?lowStock=true" className="mt-4 block text-sm font-semibold text-brand-700 hover:underline">Manage stock →</Link>
              </Card>
            </div>

            <div className="grid gap-6 xl:grid-cols-2">
              <Card className="p-5">
                <h2 className="font-semibold text-slate-900">Recent orders</h2>
                <ul className="mt-4 divide-y divide-slate-100">
                  {s.recent.map((o) => (
                    <li key={o._id} className="flex items-center justify-between gap-3 py-3 text-sm">
                      <span>
                        <span className="font-semibold">#{o.orderNumber}</span>
                        <span className="block text-slate-500">{o.user?.name} · {formatDate(o.createdAt)}</span>
                      </span>
                      <span className="flex items-center gap-3">
                        <Badge tone={STATUS_TONE[o.status]}>{capitalize(o.status)}</Badge>
                        <span className="font-semibold">{money(o.total)}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>
              <Card className="p-5">
                <h2 className="font-semibold text-slate-900">Best sellers</h2>
                <ul className="mt-4 space-y-3">
                  {s.topProducts.map((p, i) => (
                    <li key={p._id} className="text-sm">
                      <div className="flex justify-between"><span>{i + 1}. {p.name}</span><span className="font-semibold">{p.sold} sold</span></div>
                      <div className="mt-1.5 h-2 rounded-full bg-slate-100">
                        <div className="h-2 rounded-full bg-brand-500" style={{ width: `${(p.sold / s.topProducts[0].sold) * 100}%` }} />
                      </div>
                    </li>
                  ))}
                  {s.topProducts.length === 0 && <li className="text-sm text-slate-500">No sales yet.</li>}
                </ul>
              </Card>
            </div>
          </div>
        )}
      </AsyncBoundary>
    </>
  );
}
