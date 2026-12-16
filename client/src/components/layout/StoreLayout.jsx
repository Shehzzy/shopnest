import { useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Search, ShoppingBag, User, Menu, X, LayoutDashboard, Package, LogOut, Truck, ShieldCheck, RotateCcw } from 'lucide-react';
import Logo from '../Logo';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';

function UserMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const { pathname } = useLocation();
  useEffect(() => {
    setOpen(false);
  }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  if (!user)
    return (
      <Link to="/login" className="flex items-center gap-1.5 rounded-lg px-2 py-2 text-sm font-semibold text-slate-700 hover:text-brand-700">
        <User className="size-5" aria-hidden="true" />
        <span className="hidden sm:inline">Sign in</span>
      </Link>
    );

  const item = 'flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50';
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-haspopup="menu" className="flex items-center gap-2 rounded-full p-1 pr-3 text-sm font-semibold hover:bg-slate-100">
        <span className="grid size-8 place-items-center rounded-full bg-brand-600 text-white">{user.name[0]}</span>
        <span className="hidden max-w-24 truncate sm:inline">{user.name.split(' ')[0]}</span>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
          {user.role === 'admin' && (
            <Link role="menuitem" to="/admin" className={item}>
              <LayoutDashboard className="size-4" /> Admin dashboard
            </Link>
          )}
          <Link role="menuitem" to="/orders" className={item}>
            <Package className="size-4" /> My orders
          </Link>
          <Link role="menuitem" to="/account" className={item}>
            <User className="size-4" /> Account
          </Link>
          <button role="menuitem" type="button" onClick={logout} className={`${item} w-full text-red-600`}>
            <LogOut className="size-4" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

export default function StoreLayout() {
  const { count } = useCart();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const [q, setQ] = useState(new URLSearchParams(search).get('q') || '');
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    setMobile(false);
  }, [pathname]);

  const submit = (e) => {
    e.preventDefault();
    navigate(`/shop${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`);
  };

  const links = [
    { to: '/shop', label: 'Shop all' },
    { to: '/shop?category=Electronics', label: 'Electronics' },
    { to: '/shop?category=Accessories', label: 'Accessories' },
    { to: '/shop?category=Home', label: 'Home' },
    { to: '/shop?featured=true', label: 'Featured' },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only z-50 rounded bg-brand-600 px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Skip to content
      </a>
      <div className="bg-slate-900 px-4 py-2 text-center text-xs font-medium text-white">Free delivery on orders over Rs. 5,000 · Cash on delivery nationwide</div>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6">
          <button type="button" onClick={() => setMobile((v) => !v)} aria-label="Menu" aria-expanded={mobile} className="grid size-10 place-items-center rounded-lg hover:bg-slate-100 lg:hidden">
            {mobile ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
          <Link to="/" aria-label="ShopNest home">
            <Logo />
          </Link>
          <form onSubmit={submit} role="search" className="relative ml-auto hidden max-w-md flex-1 md:block">
            <label htmlFor="site-search" className="sr-only">
              Search products
            </label>
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              id="site-search"
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search watches, headphones, bags…"
              className="h-11 w-full rounded-full border border-slate-200 bg-slate-50 pr-4 pl-10 text-sm outline-none focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-500/15"
            />
          </form>
          <div className="ml-auto flex items-center gap-1 md:ml-0">
            <UserMenu />
            <Link to="/cart" className="relative grid size-11 place-items-center rounded-full hover:bg-slate-100" aria-label={`Cart, ${count} item${count === 1 ? '' : 's'}`}>
              <ShoppingBag className="size-5" />
              {count > 0 && <span className="absolute top-1 right-1 grid min-w-5 place-items-center rounded-full bg-brand-600 px-1 text-[11px] font-bold text-white">{count}</span>}
            </Link>
          </div>
        </div>
        <nav aria-label="Categories" className={`${mobile ? 'block' : 'hidden'} border-t border-slate-100 lg:block`}>
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <form onSubmit={submit} role="search" className="py-3 md:hidden">
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products…" aria-label="Search products" className="h-11 w-full rounded-full border border-slate-200 bg-slate-50 px-4 text-base" />
            </form>
            <ul className="flex flex-col gap-1 pb-3 lg:flex-row lg:gap-6 lg:py-2.5">
              {links.map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="block py-1.5 text-sm font-medium text-slate-600 hover:text-brand-700">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </nav>
      </header>

      <main id="main" className="flex-1">
        <Outlet />
      </main>

      <footer className="mt-20 bg-slate-900 text-slate-300">
        <div className="mx-auto grid max-w-7xl gap-8 border-b border-white/10 px-4 py-10 sm:grid-cols-3 sm:px-6">
          {[
            [Truck, 'Fast delivery', 'Delivered in 2–5 working days nationwide'],
            [ShieldCheck, 'Secure accounts', 'Encrypted passwords and httpOnly sessions'],
            [RotateCcw, 'Easy returns', '7-day returns on unused items'],
          ].map(([Icon, t, d]) => (
            <div key={t} className="flex gap-3">
              <Icon className="size-6 shrink-0 text-brand-400" aria-hidden="true" />
              <div>
                <p className="font-semibold text-white">{t}</p>
                <p className="text-sm">{d}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm sm:flex-row sm:px-6">
          <Logo light />
          <p>© {new Date().getFullYear()} ShopNest. A MERN portfolio project.</p>
        </div>
      </footer>
    </div>
  );
}
