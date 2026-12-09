'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { ProductImage } from '@/components/product-card';
import { Badge, Button, Empty, ErrorText, Field, Input, Loading, PageHeader, Select, Stat, StatusBadge, Table, Td, Textarea } from '@/components/ui';
import { api } from '@/lib/api';
import { money } from '@/lib/format';
import { useCategories, useCategoryNames } from '@/lib/queries';
import type { Order, Product } from '@/lib/types';
import { useAuth } from '@/stores/auth';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export default function SellerProductsPage() {
  const qc = useQueryClient();
  const names = useCategoryNames();
  const user = useAuth((s) => s.user);
  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  const products = useQuery({ queryKey: ['seller', 'products'], queryFn: () => api<Product[]>('/seller/products') });
  const orders = useQuery({ queryKey: ['orders', 'seller'], queryFn: () => api<Order[]>('/seller/orders') });
  const toggle = useMutation({
    mutationFn: (p: Product) => api(`/seller/products/${p.id}`, { method: 'PATCH', body: { active: !p.active } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['seller', 'products'] });
      qc.invalidateQueries({ queryKey: ['products'] });
    },
  });

  // "Now" = when the orders were fetched, so render stays pure.
  const since = orders.dataUpdatedAt - WEEK_MS;
  const list = products.data ?? [];
  const toShip = orders.data?.filter((o) => o.status === 'PAID').length;
  const weekSales = orders.data
    ?.filter((o) => o.status !== 'CANCELLED' && new Date(o.createdAt).getTime() >= since)
    .reduce((s, o) => s + o.total, 0);
  const live = list.filter((p) => p.active).length;
  const lowStock = list.filter((p) => p.active && p.stock <= 5).length;

  return (
    <>
      <PageHeader
        image="/illustrations/seller.jpg"
        title={`Hi, ${user?.name.split(' ')[0] ?? 'there'}!`}
        description="Here’s how your shop is doing."
        actions={<Button size="lg" onClick={() => setEditing('new')}>+ Add product</Button>}
      />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Orders to ship" value={toShip ?? '–'} hint={toShip ? 'Customers are waiting!' : 'All caught up'} />
        <Stat label="Sales · last 7 days" value={weekSales === undefined ? '–' : money(weekSales)} />
        <Stat label="Products live" value={products.data ? `${live} / ${list.length}` : '–'} hint={products.data && list.length - live > 0 ? `${list.length - live} hidden` : undefined} />
        <Stat label="Low stock" value={products.data ? lowStock : '–'} hint="5 or fewer left" />
      </div>
      <p className="mb-8 rounded-2xl bg-olive-soft px-5 py-3 text-sm text-olive ring-1 ring-olive-line">
        ✿ Affiliate commission is paid by the platform — it’s never taken from your sales.
      </p>

      {products.isPending ? <Loading /> : products.error ? <ErrorText error={products.error} /> : list.length === 0 ? (
        <Empty image="/illustrations/seller.jpg">
          <p className="font-display text-xl font-bold text-ink">Your shop is empty</p>
          <Button size="lg" className="mt-4" onClick={() => setEditing('new')}>Add your first product</Button>
        </Empty>
      ) : (
        <Table head={['Product', 'Category', 'Price', 'Stock', 'Status', '']}>
          {list.map((p) => (
            <tr key={p.id} className={p.active ? undefined : 'opacity-60'}>
              <Td>
                <div className="flex items-center gap-3">
                  <ProductImage product={p} className="size-12 rounded-xl" />
                  <span className="font-semibold">{p.name}</span>
                </div>
              </Td>
              <Td className="text-ink-2">{names[p.categoryId] ?? p.categoryId}</Td>
              <Td className="font-semibold tabular-nums">{money(p.price)}</Td>
              <Td className="tabular-nums">
                {p.stock}
                {p.stock === 0 ? <span className="ml-2"><Badge tone="red">Sold out</Badge></span> : p.stock <= 5 && <span className="ml-2"><Badge tone="sun">Low</Badge></span>}
              </Td>
              <Td>{p.active ? <StatusBadge status="APPROVED" label="Live" /> : <StatusBadge status="SUSPENDED" label="Hidden" />}</Td>
              <Td className="space-x-2 text-right whitespace-nowrap">
                <Button variant="secondary" onClick={() => setEditing(p)}>Edit</Button>
                <Button variant="ghost" disabled={toggle.isPending} onClick={() => toggle.mutate(p)}>{p.active ? 'Hide' : 'Publish'}</Button>
              </Td>
            </tr>
          ))}
        </Table>
      )}

      {editing && <ProductDrawer key={editing === 'new' ? 'new' : editing.id} product={editing === 'new' ? null : editing} onDone={() => setEditing(null)} />}
    </>
  );
}

function ProductDrawer({ product, onDone }: { product: Product | null; onDone: () => void }) {
  const qc = useQueryClient();
  const { data: categories } = useCategories();
  const [f, setF] = useState({
    name: product?.name ?? '',
    categoryId: product?.categoryId ?? '',
    description: product?.description ?? '',
    priceThb: product ? String(product.price / 100) : '',
    stock: product ? String(product.stock) : '10',
    imageUrl: product?.imageUrl ?? '',
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const save = useMutation({
    mutationFn: () => {
      const body = {
        name: f.name,
        categoryId: f.categoryId,
        description: f.description,
        price: Math.round(Number(f.priceThb) * 100),
        stock: Number(f.stock),
        ...(f.imageUrl.trim() ? { imageUrl: f.imageUrl.trim() } : {}),
      };
      return product ? api(`/seller/products/${product.id}`, { method: 'PATCH', body }) : api('/seller/products', { body });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['seller', 'products'] });
      qc.invalidateQueries({ queryKey: ['products'] });
      onDone();
    },
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onDone();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onDone]);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button aria-label="Close" className="absolute inset-0 bg-ink/45" onClick={onDone} />
      <aside role="dialog" aria-modal="true" aria-label={product ? 'Edit product' : 'Add product'} className="relative flex h-full w-full max-w-lg flex-col bg-white shadow-pop">
        <div className="flex items-center justify-between border-b border-line px-7 py-5">
          <h2 className="font-display text-2xl font-bold">{product ? 'Edit product' : 'New product'}</h2>
          <button onClick={onDone} aria-label="Close" className="flex size-9 items-center justify-center rounded-full hover:bg-peach">✕</button>
        </div>
        <form id="product-form" className="flex-1 space-y-5 overflow-y-auto px-7 py-6" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
          <div className="flex items-center gap-4">
            <ProductImage product={{ name: f.name || '?', imageUrl: f.imageUrl.trim() || null }} className="size-24 shrink-0 rounded-2xl" />
            <div className="flex-1">
              <Field label="Image" hint="A link (https://…) or a site path like /products/earbuds.jpg">
                <Input value={f.imageUrl} onChange={set('imageUrl')} placeholder="https://" />
              </Field>
            </div>
          </div>
          <Field label="Name"><Input required value={f.name} onChange={set('name')} /></Field>
          <Field label="Category">
            <Select required value={f.categoryId} onChange={set('categoryId')}>
              <option value="" disabled>Choose…</option>
              {categories?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Price (THB)"><Input required type="number" min={0.01} step={0.01} value={f.priceThb} onChange={set('priceThb')} /></Field>
            <Field label="Stock"><Input required type="number" min={0} step={1} value={f.stock} onChange={set('stock')} /></Field>
          </div>
          <Field label="Description"><Textarea value={f.description} onChange={set('description')} rows={5} /></Field>
          <ErrorText error={save.error} />
        </form>
        <div className="flex gap-3 border-t border-line px-7 py-5">
          <Button type="button" variant="secondary" size="lg" onClick={onDone}>Cancel</Button>
          <Button type="submit" form="product-form" size="lg" className="flex-1" disabled={save.isPending}>
            {save.isPending ? 'Saving…' : product ? 'Save changes' : 'Publish product'}
          </Button>
        </div>
      </aside>
    </div>
  );
}
