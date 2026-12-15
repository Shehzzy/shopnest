import { Link } from 'react-router-dom';
import { ArrowRight, Truck, Banknote, RotateCcw } from 'lucide-react';
import Button from '../components/ui/Button';
import ProductCard, { ProductGridSkeleton } from '../components/shop/ProductCard';
import { ErrorState } from '../components/ui/States';
import { useFetch } from '../hooks/useFetch';
import { api } from '../lib/api';

export default function Home() {
  const featured = useFetch(() => api.get('/products', { featured: 'true', limit: 8 }), []);
  const meta = useFetch(() => api.get('/products/meta'), []);

  return (
    <>
      <section className="relative overflow-hidden bg-slate-900 text-white">
        <img src="https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1800&q=70" alt="" className="absolute inset-0 size-full object-cover opacity-40" />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-900 via-slate-900/70 to-transparent" />
        <div className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6 md:py-36">
          <p className="inline-flex rounded-full bg-brand-500/20 px-3 py-1 text-sm font-semibold text-brand-300">New season collection</p>
          <h1 className="mt-5 max-w-2xl text-4xl leading-tight font-extrabold tracking-tight sm:text-6xl">
            Everyday essentials, <span className="text-brand-400">beautifully made.</span>
          </h1>
          <p className="mt-5 max-w-lg text-lg text-slate-300">Watches, audio, bags and home goods, curated for quality and delivered to your door with cash on delivery.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button to="/shop" size="lg">
              Shop the collection <ArrowRight className="size-4" />
            </Button>
            <Button to="/shop?featured=true" size="lg" variant="outline">
              View featured
            </Button>
          </div>
        </div>
      </section>

      <section className="border-b border-slate-200 bg-white">
        <ul className="mx-auto grid max-w-7xl gap-4 px-4 py-6 sm:grid-cols-3 sm:px-6">
          {[
            [Truck, 'Free delivery over Rs. 5,000'],
            [Banknote, 'Cash on delivery'],
            [RotateCcw, '7-day easy returns'],
          ].map(([Icon, t]) => (
            <li key={t} className="flex items-center gap-3 text-sm font-semibold text-slate-700">
              <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-700">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              {t}
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6" aria-labelledby="cat-title">
        <h2 id="cat-title" className="text-2xl font-bold text-slate-900">
          Shop by category
        </h2>
        {meta.error ? (
          <div className="mt-6">
            <ErrorState error={meta.error} onRetry={meta.reload} />
          </div>
        ) : (
          <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {(meta.data?.categories || Array.from({ length: 6 }, (_, i) => ({ name: `s${i}` }))).map((c) => (
              <li key={c.name}>
                {c.count ? (
                  <Link to={`/shop?category=${encodeURIComponent(c.name)}`} className="group block overflow-hidden rounded-2xl border border-slate-200">
                    <div className="aspect-[4/3] overflow-hidden bg-slate-100">
                      <img src={c.image} alt="" loading="lazy" className="size-full object-cover transition duration-500 group-hover:scale-105" />
                    </div>
                    <div className="p-3">
                      <p className="font-semibold text-slate-900">{c.name}</p>
                      <p className="text-xs text-slate-500">{c.count} products</p>
                    </div>
                  </Link>
                ) : (
                  <div className="aspect-[4/4] animate-pulse rounded-2xl bg-slate-100" aria-hidden="true" />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6" aria-labelledby="feat-title">
        <div className="flex items-end justify-between gap-4">
          <h2 id="feat-title" className="text-2xl font-bold text-slate-900">
            Featured products
          </h2>
          <Link to="/shop" className="text-sm font-semibold text-brand-700 hover:underline">
            View all →
          </Link>
        </div>
        <div className="mt-6">
          {featured.loading && <ProductGridSkeleton />}
          {featured.error && <ErrorState error={featured.error} onRetry={featured.reload} />}
          {featured.data && (
            <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
              {featured.data.items.map((p) => (
                <li key={p._id}>
                  <ProductCard product={p} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
