import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, SearchX, X } from 'lucide-react';
import ProductCard, { ProductGridSkeleton } from '../components/shop/ProductCard';
import { ErrorState, EmptyState } from '../components/ui/States';
import { Pagination } from '../components/ui/Misc';
import Button from '../components/ui/Button';
import { useFetch } from '../hooks/useFetch';
import { useDebounce } from '../hooks/useDebounce';
import { api } from '../lib/api';

const SORTS = [
  ['newest', 'Newest'],
  ['popular', 'Best selling'],
  ['price-asc', 'Price: low to high'],
  ['price-desc', 'Price: high to low'],
  ['rating', 'Top rated'],
];

/** All filter state lives in the URL, so filtered views can be shared and bookmarked. */
export default function Shop() {
  const [params, setParams] = useSearchParams();
  const get = (k) => params.get(k) || '';
  const [showFilters, setShowFilters] = useState(false);
  const [priceDraft, setPriceDraft] = useState({ min: get('minPrice'), max: get('maxPrice') });
  const debouncedPrice = useDebounce(priceDraft, 500);

  const update = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!('page' in patch)) next.delete('page');
    setParams(next);
  };

  useEffect(() => {
    if (debouncedPrice.min !== get('minPrice') || debouncedPrice.max !== get('maxPrice')) update({ minPrice: debouncedPrice.min, maxPrice: debouncedPrice.max });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedPrice]);

  const query = Object.fromEntries(params);
  const key = params.toString();
  const list = useFetch(() => api.get('/products', { ...query, limit: 12 }), [key]);
  const meta = useFetch(() => api.get('/products/meta'), []);
  const active = ['q', 'category', 'brand', 'minPrice', 'maxPrice', 'inStock', 'featured'].filter((k) => get(k));

  const filters = (
    <div className="space-y-7">
      <fieldset>
        <legend className="text-sm font-semibold text-slate-900">Category</legend>
        <div className="mt-3 space-y-1">
          {[{ name: '', count: null }, ...(meta.data?.categories || [])].map((c) => (
            <label key={c.name || 'all'} className="flex cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 text-sm hover:bg-slate-50">
              <span className="flex items-center gap-2">
                <input type="radio" name="category" checked={get('category') === c.name} onChange={() => update({ category: c.name })} className="accent-brand-600" />
                {c.name || 'All categories'}
              </span>
              {c.count !== null && <span className="text-xs text-slate-400">{c.count}</span>}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="brand" className="text-sm font-semibold text-slate-900">
          Brand
        </label>
        <select id="brand" value={get('brand')} onChange={(e) => update({ brand: e.target.value })} className="mt-2 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm">
          <option value="">All brands</option>
          {(meta.data?.brands || []).map((b) => (
            <option key={b}>{b}</option>
          ))}
        </select>
      </div>
      <fieldset>
        <legend className="text-sm font-semibold text-slate-900">Price (Rs.)</legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <input type="number" min="0" inputMode="numeric" placeholder="Min" aria-label="Minimum price" value={priceDraft.min} onChange={(e) => setPriceDraft((p) => ({ ...p, min: e.target.value }))} className="h-10 rounded-lg border border-slate-300 px-3 text-sm" />
          <input type="number" min="0" inputMode="numeric" placeholder="Max" aria-label="Maximum price" value={priceDraft.max} onChange={(e) => setPriceDraft((p) => ({ ...p, max: e.target.value }))} className="h-10 rounded-lg border border-slate-300 px-3 text-sm" />
        </div>
      </fieldset>
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={get('inStock') === 'true'} onChange={(e) => update({ inStock: e.target.checked ? 'true' : '' })} className="size-4 accent-brand-600" />
          In stock only
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={get('featured') === 'true'} onChange={(e) => update({ featured: e.target.checked ? 'true' : '' })} className="size-4 accent-brand-600" />
          Featured
        </label>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">{get('q') ? `Results for “${get('q')}”` : get('category') || 'All products'}</h1>
          <p className="mt-1 text-sm text-slate-500" aria-live="polite">
            {list.data ? `${list.data.total} product${list.data.total === 1 ? '' : 's'}` : 'Loading…'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setShowFilters((v) => !v)} aria-expanded={showFilters} className="flex h-10 items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm font-semibold lg:hidden">
            <SlidersHorizontal className="size-4" /> Filters
          </button>
          <label htmlFor="sort" className="sr-only">
            Sort
          </label>
          <select id="sort" value={get('sort') || 'newest'} onChange={(e) => update({ sort: e.target.value })} className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm">
            {SORTS.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </div>
      </div>

      {active.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {active.map((k) => (
            <button key={k} type="button" onClick={() => (k.endsWith('Price') ? (setPriceDraft((p) => ({ ...p, [k === 'minPrice' ? 'min' : 'max']: '' })), update({ [k]: '' })) : update({ [k]: '' }))} className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-100">
              {k === 'q' ? `“${get(k)}”` : k === 'inStock' ? 'In stock' : k === 'featured' ? 'Featured' : `${k.replace('Price', ' price')}: ${get(k)}`}
              <X className="size-3" aria-label="Remove filter" />
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setPriceDraft({ min: '', max: '' });
              setParams(get('sort') ? { sort: get('sort') } : {});
            }}
            className="text-xs font-semibold text-slate-500 underline"
          >
            Clear all
          </button>
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className={`${showFilters ? 'block' : 'hidden'} rounded-2xl border border-slate-200 p-5 lg:block lg:self-start`} aria-label="Filters">
          {filters}
        </aside>
        <div>
          {list.loading && <ProductGridSkeleton count={9} />}
          {list.error && <ErrorState error={list.error} onRetry={list.reload} />}
          {list.data && !list.loading && list.data.items.length === 0 && (
            <EmptyState icon={SearchX} title="No products match your filters" text="Try removing a filter or searching for something else." action={<Button variant="outline" onClick={() => setParams({})}>Clear filters</Button>} />
          )}
          {list.data && !list.loading && list.data.items.length > 0 && (
            <>
              <ul className="grid grid-cols-2 gap-4 md:grid-cols-3">
                {list.data.items.map((p) => (
                  <li key={p._id}>
                    <ProductCard product={p} />
                  </li>
                ))}
              </ul>
              <Pagination page={list.data.page} pages={list.data.pages} onChange={(page) => update({ page: String(page) })} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
