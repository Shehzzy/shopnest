import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Check, Truck } from 'lucide-react';
import ProductCard, { Stars, Price } from '../components/shop/ProductCard';
import { PageLoader, ErrorState } from '../components/ui/States';
import { useForm } from '../hooks/useForm';
import { Textarea, FormError } from '../components/ui/Field';
import Button from '../components/ui/Button';
import NotFound from './NotFound';
import { useFetch } from '../hooks/useFetch';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';
import { formatDate } from '../lib/format';

function ReviewForm({ productId, onAdded }) {
  const toast = useToast();
  const form = useForm({
    initial: { rating: 0, comment: '' },
    validate: (v) => ({ rating: v.rating < 1 ? 'Choose a rating' : '', comment: v.comment.trim().length < 5 ? 'Write at least a few words' : '' }),
    onSubmit: async (v) => {
      await api.post(`/products/${productId}/reviews`, v);
      toast.success('Thanks for your review!');
      form.reset();
      onAdded();
    },
  });
  return (
    <form noValidate onSubmit={form.handleSubmit} className="space-y-4 rounded-2xl border border-slate-200 p-5">
      <h3 className="font-semibold text-slate-900">Write a review</h3>
      <FormError message={form.submitError} />
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-slate-700">Your rating</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" onClick={() => form.setValue('rating', n)} aria-label={`${n} star${n > 1 ? 's' : ''}`} aria-pressed={form.values.rating === n} className="text-2xl leading-none">
              <span className={n <= form.values.rating ? 'text-amber-400' : 'text-slate-300'}>★</span>
            </button>
          ))}
        </div>
        {form.errors.rating && <p className="mt-1 text-sm text-red-600">{form.errors.rating}</p>}
      </fieldset>
      <Textarea form={form} name="comment" label="Your review" rows={3} />
      <Button type="submit" loading={form.submitting}>
        Submit review
      </Button>
    </form>
  );
}

export default function ProductDetail() {
  const { slug } = useParams();
  const state = useFetch(() => api.get(`/products/${slug}`), [slug]);
  const [qty, setQty] = useState(1);
  const [image, setImage] = useState(0);
  const { add, items } = useCart();
  const { user } = useAuth();
  const toast = useToast();

  if (state.loading && !state.data) return <PageLoader />;
  if (state.error?.status === 404) return <NotFound />;
  if (state.error) return <div className="py-20"><ErrorState error={state.error} onRetry={state.reload} /></div>;

  const { product: p, reviews, related } = state.data;
  const inCart = items.find((i) => i.productId === p._id)?.qty || 0;
  const maxQty = Math.max(0, p.stock - inCart);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <nav aria-label="Breadcrumb" className="text-sm text-slate-500">
        <Link to="/shop" className="hover:text-brand-700">Shop</Link> / <Link to={`/shop?category=${encodeURIComponent(p.category)}`} className="hover:text-brand-700">{p.category}</Link> / <span className="text-slate-800">{p.name}</span>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-2">
        <div>
          <div className="aspect-square overflow-hidden rounded-3xl bg-slate-100">
            <img src={p.images[image]} alt={p.name} className="size-full object-cover" />
          </div>
          {p.images.length > 1 && (
            <div className="mt-3 flex gap-3">
              {p.images.map((src, i) => (
                <button key={src} type="button" onClick={() => setImage(i)} aria-label={`Show image ${i + 1}`} aria-current={i === image} className={`size-20 overflow-hidden rounded-xl border-2 ${i === image ? 'border-brand-600' : 'border-transparent'}`}>
                  <img src={src} alt="" className="size-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <p className="text-sm font-semibold tracking-wide text-brand-700 uppercase">{p.brand}</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl">{p.name}</h1>
          <a href="#reviews" className="mt-3 flex items-center gap-2 text-sm text-slate-600 hover:underline">
            <Stars value={p.rating} /> {p.rating.toFixed(1)} · {p.numReviews} review{p.numReviews === 1 ? '' : 's'}
          </a>
          <Price price={p.price} comparePrice={p.comparePrice} className="mt-5 text-2xl" />
          <p className="mt-5 leading-relaxed text-slate-600">{p.description}</p>

          <p className={`mt-6 text-sm font-semibold ${p.stock > 5 ? 'text-emerald-700' : p.stock > 0 ? 'text-amber-700' : 'text-red-600'}`}>
            {p.stock > 5 ? 'In stock' : p.stock > 0 ? `Only ${p.stock} left` : 'Sold out'}
            {inCart > 0 && <span className="font-normal text-slate-500"> · {inCart} in your cart</span>}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-xl border border-slate-300">
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity" className="grid size-11 place-items-center hover:bg-slate-50">
                <Minus className="size-4" />
              </button>
              <span className="w-10 text-center font-semibold" aria-live="polite">{qty}</span>
              <button type="button" onClick={() => setQty((q) => Math.min(maxQty || 1, q + 1))} aria-label="Increase quantity" className="grid size-11 place-items-center hover:bg-slate-50">
                <Plus className="size-4" />
              </button>
            </div>
            <Button
              size="lg"
              disabled={maxQty < 1}
              onClick={() => {
                add(p, Math.min(qty, maxQty));
                toast.success(`Added ${Math.min(qty, maxQty)} × ${p.name} to your cart`);
                setQty(1);
              }}
            >
              <ShoppingBag className="size-5" /> {p.stock < 1 ? 'Sold out' : maxQty < 1 ? 'All stock in cart' : 'Add to cart'}
            </Button>
          </div>
          <ul className="mt-8 space-y-2 border-t border-slate-200 pt-6 text-sm text-slate-600">
            <li className="flex items-center gap-2"><Truck className="size-4 text-brand-600" /> Free delivery on orders over Rs. 5,000</li>
            <li className="flex items-center gap-2"><Check className="size-4 text-brand-600" /> Pay with cash on delivery</li>
          </ul>
        </div>
      </div>

      <section id="reviews" aria-labelledby="reviews-title" className="mt-16 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div>
          <h2 id="reviews-title" className="text-2xl font-bold text-slate-900">Customer reviews</h2>
          {reviews.length === 0 ? (
            <p className="mt-4 text-slate-500">No reviews yet.</p>
          ) : (
            <ul className="mt-6 space-y-5">
              {reviews.map((r) => (
                <li key={r._id} className="border-b border-slate-100 pb-5">
                  <div className="flex items-center gap-3">
                    <Stars value={r.rating} />
                    <span className="font-semibold text-slate-900">{r.name}</span>
                    <span className="text-xs text-slate-400">{formatDate(r.createdAt)}</span>
                  </div>
                  <p className="mt-2 text-slate-600">{r.comment}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          {user ? (
            <ReviewForm productId={p._id} onAdded={state.reload} />
          ) : (
            <p className="rounded-2xl border border-slate-200 p-5 text-sm text-slate-600">
              <Link to={`/login?redirect=/product/${p.slug}`} className="font-semibold text-brand-700">Sign in</Link> to review products you’ve received.
            </p>
          )}
          <p className="mt-3 text-xs text-slate-500">Only customers with a delivered order for this product can leave a review.</p>
        </div>
      </section>

      {related.length > 0 && (
        <section aria-labelledby="related-title" className="mt-16">
          <h2 id="related-title" className="text-2xl font-bold text-slate-900">You may also like</h2>
          <ul className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
            {related.map((r) => (
              <li key={r._id}><ProductCard product={r} /></li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
