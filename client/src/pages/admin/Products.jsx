import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Pencil, Trash2, Search, PackageOpen } from 'lucide-react';
import Button from '../../components/ui/Button';
import Modal, { ConfirmDialog } from '../../components/ui/Modal';
import { Input, Select, Textarea, FormError } from '../../components/ui/Field';
import { PageTitle, Table, Badge, Pagination } from '../../components/ui/Misc';
import { PageLoader, ErrorState, EmptyState } from '../../components/ui/States';
import { useFetch } from '../../hooks/useFetch';
import { useDebounce } from '../../hooks/useDebounce';
import { useForm } from '../../hooks/useForm';
import { useToast } from '../../context/ToastContext';
import { api } from '../../lib/api';
import { money } from '../../lib/format';

const CATEGORIES = ['Accessories', 'Electronics', 'Bags', 'Footwear', 'Home', 'Beauty'];
const blank = { name: '', description: '', brand: '', category: '', price: '', comparePrice: '', stock: '', images: '', tags: '', featured: false, active: true };

function ProductForm({ product, onClose, onSaved }) {
  const toast = useToast();
  const form = useForm({
    initial: product ? { ...product, comparePrice: product.comparePrice ?? '', images: product.images.join('\n'), tags: (product.tags || []).join(', ') } : blank,
    validate: (v) => ({
      name: v.name.trim().length < 2 ? 'Name is required' : '',
      category: !v.category.trim() ? 'Category is required' : '',
      price: v.price === '' || Number(v.price) < 0 ? 'Enter a valid price' : '',
      stock: v.stock === '' || !Number.isInteger(Number(v.stock)) || Number(v.stock) < 0 ? 'Enter a whole number' : '',
      images: !v.images.trim() ? 'Add at least one image URL' : '',
      description: v.description.trim().length < 10 ? 'Add a description (10+ characters)' : '',
    }),
    onSubmit: async (v) => {
      const body = {
        name: v.name,
        description: v.description,
        brand: v.brand,
        category: v.category,
        price: Number(v.price),
        comparePrice: v.comparePrice === '' ? null : Number(v.comparePrice),
        stock: Number(v.stock),
        images: v.images.split('\n').map((s) => s.trim()).filter(Boolean),
        tags: v.tags.split(',').map((s) => s.trim()).filter(Boolean),
        featured: v.featured,
        active: v.active,
      };
      if (product) await api.put(`/admin/products/${product._id}`, body);
      else await api.post('/admin/products', body);
      toast.success(product ? 'Product updated' : 'Product created');
      onSaved();
    },
  });

  return (
    <Modal open onClose={onClose} title={product ? 'Edit product' : 'Add product'} size="max-w-2xl">
      <form noValidate onSubmit={form.handleSubmit} className="space-y-4">
        <FormError message={form.submitError} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input form={form} name="name" label="Name" required className="sm:col-span-2" />
          <Select form={form} name="category" label="Category" options={CATEGORIES} placeholder="Choose…" required />
          <Input form={form} name="brand" label="Brand" />
          <Input form={form} name="price" label="Price (Rs.)" type="number" min="0" required />
          <Input form={form} name="comparePrice" label="Compare-at price" type="number" min="0" hint="Optional, shows a sale badge" />
          <Input form={form} name="stock" label="Stock" type="number" min="0" step="1" required />
          <Input form={form} name="tags" label="Tags" hint="Comma separated" />
        </div>
        <Textarea form={form} name="description" label="Description" required rows={4} />
        <Textarea form={form} name="images" label="Image URLs" required rows={3} hint="One URL per line. The first image is the main photo." />
        <div className="flex gap-6">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="featured" checked={form.values.featured} onChange={form.handleChange} className="size-4 accent-brand-600" /> Featured</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" checked={form.values.active} onChange={form.handleChange} className="size-4 accent-brand-600" /> Visible in shop</label>
        </div>
        <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={form.submitting}>{product ? 'Save changes' : 'Create product'}</Button>
        </div>
      </form>
    </Modal>
  );
}

export default function Products() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const dq = useDebounce(q);
  const page = Number(params.get('page')) || 1;
  const lowStock = params.get('lowStock') || '';
  const state = useFetch(() => api.get('/admin/products', { q: dq, page, lowStock }), [dq, page, lowStock]);
  const [editing, setEditing] = useState(null); // null | 'new' | product
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const doDelete = async () => {
    setBusy(true);
    try {
      const res = await api.del(`/admin/products/${deleting._id}`);
      toast.success(res.archived ? 'Product has orders, so it was archived (hidden) instead of deleted' : 'Product deleted');
      state.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
      setDeleting(null);
    }
  };

  return (
    <>
      <PageTitle title="Products" subtitle="Manage your catalogue and stock" actions={<Button onClick={() => setEditing('new')}><Plus className="size-4" /> Add product</Button>} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative max-w-xs flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products…" aria-label="Search products" className="h-10 w-full rounded-lg border border-slate-300 pr-3 pl-9 text-sm" />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={!!lowStock} onChange={(e) => setParams(e.target.checked ? { lowStock: 'true' } : {})} className="size-4 accent-brand-600" /> Low stock only (≤ 5)
        </label>
      </div>
      {state.loading && !state.data ? (
        <PageLoader />
      ) : state.error ? (
        <ErrorState error={state.error} onRetry={state.reload} />
      ) : state.data.items.length === 0 ? (
        <EmptyState icon={PackageOpen} title="No products found" />
      ) : (
        <>
          <Table head={['Product', 'Category', 'Price', 'Stock', 'Sold', 'Status', '']} caption="Products">
            {state.data.items.map((p) => (
              <tr key={p._id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <img src={p.images[0]} alt="" className="size-10 rounded-lg object-cover" />
                    <span className="font-medium text-slate-900">{p.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-600">{p.category}</td>
                <td className="px-4 py-3">{money(p.price)}</td>
                <td className="px-4 py-3"><Badge tone={p.stock === 0 ? 'red' : p.stock <= 5 ? 'amber' : 'green'}>{p.stock}</Badge></td>
                <td className="px-4 py-3 text-slate-600">{p.sold}</td>
                <td className="px-4 py-3">{p.active ? <Badge tone="green">Visible</Badge> : <Badge>Hidden</Badge>}{p.featured && <Badge tone="brand" className="ml-1">Featured</Badge>}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <button type="button" onClick={() => setEditing(p)} aria-label={`Edit ${p.name}`} className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"><Pencil className="size-4" /></button>
                    <button type="button" onClick={() => setDeleting(p)} aria-label={`Delete ${p.name}`} className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"><Trash2 className="size-4" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </Table>
          <Pagination page={state.data.page} pages={state.data.pages} onChange={(p) => setParams({ ...(lowStock && { lowStock }), page: String(p) })} />
        </>
      )}
      {editing && (
        <ProductForm
          product={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            state.reload();
          }}
        />
      )}
      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={doDelete} loading={busy} title="Delete product?" message={`“${deleting?.name}” will be removed. Products with existing orders are archived instead, to keep order history intact.`} confirmLabel="Delete" />
    </>
  );
}
