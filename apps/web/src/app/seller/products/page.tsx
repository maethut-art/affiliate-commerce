'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button, Card, Empty, ErrorText, Field, Input, Loading, PageHeader, Select, StatusBadge, Table, Td } from '@/components/ui';
import { api } from '@/lib/api';
import { money } from '@/lib/format';
import { useCategories, useCategoryNames } from '@/lib/queries';
import type { Product } from '@/lib/types';

export default function SellerProductsPage() {
  const qc = useQueryClient();
  const names = useCategoryNames();
  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  const products = useQuery({ queryKey: ['seller', 'products'], queryFn: () => api<Product[]>('/seller/products') });
  const toggle = useMutation({
    mutationFn: (p: Product) => api(`/seller/products/${p.id}`, { method: 'PATCH', body: { active: !p.active } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['seller', 'products'] }),
  });

  return (
    <>
      <PageHeader
        title="Products"
        description="Affiliate commission is set by the platform and paid by the platform. It is not deducted from your sales."
        actions={editing === null && <Button onClick={() => setEditing('new')}>Add product</Button>}
      />
      {editing && <ProductForm key={editing === 'new' ? 'new' : editing.id} product={editing === 'new' ? null : editing} onDone={() => setEditing(null)} />}
      {products.isPending ? <Loading /> : products.error ? <ErrorText error={products.error} /> : products.data.length === 0 ? (
        <Empty>No products yet.</Empty>
      ) : (
        <Table head={['Product', 'Category', 'Price', 'Stock', 'Status', '']}>
          {products.data.map((p) => (
            <tr key={p.id}>
              <Td className="font-medium">{p.name}</Td>
              <Td className="text-stone-600">{names[p.categoryId] ?? p.categoryId}</Td>
              <Td className="tabular-nums">{money(p.price)}</Td>
              <Td className="tabular-nums">{p.stock}</Td>
              <Td>{p.active ? <StatusBadge status="APPROVED" label="Active" /> : <StatusBadge status="SUSPENDED" label="Hidden" />}</Td>
              <Td className="space-x-2 whitespace-nowrap text-right">
                <Button variant="secondary" onClick={() => setEditing(p)}>Edit</Button>
                <Button variant="ghost" disabled={toggle.isPending} onClick={() => toggle.mutate(p)}>{p.active ? 'Hide' : 'Publish'}</Button>
              </Td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}

function ProductForm({ product, onDone }: { product: Product | null; onDone: () => void }) {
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
        ...(f.imageUrl ? { imageUrl: f.imageUrl } : {}),
      };
      return product ? api(`/seller/products/${product.id}`, { method: 'PATCH', body }) : api('/seller/products', { body });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['seller', 'products'] });
      qc.invalidateQueries({ queryKey: ['products'] });
      onDone();
    },
  });

  return (
    <Card className="mb-6">
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
        <Field label="Name"><Input required value={f.name} onChange={set('name')} /></Field>
        <Field label="Category">
          <Select required value={f.categoryId} onChange={set('categoryId')}>
            <option value="" disabled>Choose…</option>
            {categories?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </Field>
        <Field label="Price (THB)"><Input required type="number" min={0.01} step={0.01} value={f.priceThb} onChange={set('priceThb')} /></Field>
        <Field label="Stock"><Input required type="number" min={0} step={1} value={f.stock} onChange={set('stock')} /></Field>
        <div className="sm:col-span-2">
          <Field label="Description">
            <textarea value={f.description} onChange={set('description')} rows={3} className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none" />
          </Field>
        </div>
        <div className="sm:col-span-2"><Field label="Image URL (optional)"><Input type="url" value={f.imageUrl} onChange={set('imageUrl')} /></Field></div>
        <div className="flex gap-2 sm:col-span-2">
          <Button type="submit" disabled={save.isPending}>{product ? 'Save changes' : 'Create product'}</Button>
          <Button type="button" variant="ghost" onClick={onDone}>Cancel</Button>
        </div>
        <div className="sm:col-span-2"><ErrorText error={save.error} /></div>
      </form>
    </Card>
  );
}
