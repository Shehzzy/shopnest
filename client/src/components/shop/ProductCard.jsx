import { Link } from 'react-router-dom';
import { ShoppingBag, Star } from 'lucide-react';
import { money } from '../../lib/format';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';

export function Stars({ value = 0, size = 'size-4' }) {
  return (
    <span className="flex" role="img" aria-label={`Rated ${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} aria-hidden="true" className={`${size} ${n <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />
      ))}
    </span>
  );
}

export function Price({ price, comparePrice, className = '' }) {
  const off = comparePrice && comparePrice > price ? Math.round(((comparePrice - price) / comparePrice) * 100) : 0;
  return (
    <span className={`flex flex-wrap items-baseline gap-2 ${className}`}>
      <span className="font-bold text-slate-900">{money(price)}</span>
      {off > 0 && (
        <>
          <span className="text-sm text-slate-400 line-through">{money(comparePrice)}</span>
          <span className="text-xs font-bold text-red-600">-{off}%</span>
        </>
      )}
    </span>
  );
}

export default function ProductCard({ product: p }) {
  const { add } = useCart();
  const toast = useToast();
  const soldOut = p.stock <= 0;
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className="relative aspect-square overflow-hidden bg-slate-100">
        <img src={p.images[0]} alt="" loading="lazy" className="size-full object-cover transition duration-500 group-hover:scale-105" />
        {p.comparePrice > p.price && <span className="absolute top-3 left-3 rounded-full bg-red-600 px-2.5 py-1 text-xs font-bold text-white">Sale</span>}
        {soldOut && <span className="absolute inset-x-0 bottom-0 bg-slate-900/80 py-2 text-center text-xs font-semibold text-white">Sold out</span>}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">{p.brand || p.category}</p>
        <h3 className="mt-1 line-clamp-2 font-semibold text-slate-900">
          <Link to={`/product/${p.slug}`} className="after:absolute after:inset-0">
            {p.name}
          </Link>
        </h3>
        <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500">
          <Stars value={p.rating} size="size-3.5" />({p.numReviews})
        </div>
        <Price price={p.price} comparePrice={p.comparePrice} className="mt-3" />
        <button
          type="button"
          disabled={soldOut}
          onClick={() => {
            add(p);
            toast.success(`Added “${p.name}” to your cart`);
          }}
          className="relative z-10 mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-slate-900 text-sm font-semibold text-white transition hover:bg-brand-600 disabled:bg-slate-300"
          aria-label={soldOut ? `${p.name} is sold out` : `Add ${p.name} to cart`}
        >
          <ShoppingBag className="size-4" aria-hidden="true" />
          {soldOut ? 'Sold out' : 'Add to cart'}
        </button>
      </div>
    </article>
  );
}

export function ProductGridSkeleton({ count = 8 }) {
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-2xl border border-slate-200">
          <div className="aspect-square animate-pulse bg-slate-100" />
          <div className="space-y-2 p-4">
            <div className="h-3 w-1/3 animate-pulse rounded bg-slate-100" />
            <div className="h-4 w-4/5 animate-pulse rounded bg-slate-100" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  );
}
