/**
 * Pure order rules: no I/O, no framework. Unit-tested in orders.rules.spec.ts.
 */
import { ForbiddenError, RuleViolation } from '../../common/exceptions/domain.exception';
import type { FeeSettings } from '../fees/entities/fee-settings.entity';
import { calculateFees } from '../fees/fees.rules';
import type { Order, OrderItem, OrderStatus } from './entities/order.entity';

export type OrderActor = 'BUYER' | 'SELLER';

/** Product facts needed at checkout. */
export interface OrderableProduct {
  id: string;
  sellerId: string;
  categoryId: string;
  name: string;
  price: number;
  stock: number;
  active: boolean;
}

export interface CartLine {
  productId: string;
  quantity: number;
}

/**
 * Splits a cart into one order per seller (payment is simulated as captured at checkout).
 * `gpBpsFor` gives the platform's GP rate for a category; it is kept on each item. The platform's
 * fees (GP, transaction fee, order fee, VAT) are worked out per order with `fees` and kept on it.
 */
export function buildOrders(params: {
  buyerId: string;
  lines: CartLine[];
  products: OrderableProduct[];
  refCode: string | null;
  gpBpsFor: (categoryId: string) => number;
  fees: FeeSettings;
  newId: () => string;
  now: Date;
}): Order[] {
  const { buyerId, products, refCode, gpBpsFor, fees, newId, now } = params;
  if (params.lines.length === 0) throw new RuleViolation('Cart is empty', 'empty_cart');

  const qtyByProduct = new Map<string, number>();
  for (const line of params.lines) {
    if (!Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > 999) {
      throw new RuleViolation('Quantity must be an integer between 1 and 999', 'invalid_quantity');
    }
    qtyByProduct.set(line.productId, (qtyByProduct.get(line.productId) ?? 0) + line.quantity);
  }

  const byId = new Map(products.map((p) => [p.id, p]));
  const bySeller = new Map<string, OrderItem[]>();
  for (const [productId, quantity] of qtyByProduct) {
    const p = byId.get(productId);
    if (!p || !p.active) throw new RuleViolation(`Product ${productId} is not available`, 'product_unavailable');
    if (p.sellerId === buyerId) throw new RuleViolation('You cannot buy your own product', 'own_product');
    if (p.stock < quantity) throw new RuleViolation(`Not enough stock for "${p.name}"`, 'insufficient_stock');
    const items = bySeller.get(p.sellerId) ?? [];
    items.push({ id: newId(), productId, categoryId: p.categoryId, name: p.name, unitPrice: p.price, quantity, gpBps: gpBpsFor(p.categoryId) });
    bySeller.set(p.sellerId, items);
  }

  return [...bySeller].map(([sellerId, items]) => ({
    id: newId(),
    buyerId,
    sellerId,
    status: 'PAID' as const,
    items,
    total: items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0),
    ...calculateFees(items.map((i) => ({ lineTotal: i.unitPrice * i.quantity, gpBps: i.gpBps })), fees),
    refCode,
    createdAt: now,
    updatedAt: now,
  }));
}

const ALLOWED: Record<OrderActor, Partial<Record<OrderStatus, OrderStatus[]>>> = {
  SELLER: { PAID: ['SHIPPED', 'CANCELLED'] },
  BUYER: { PAID: ['CANCELLED'], SHIPPED: ['COMPLETED'] },
};

export function changeStatus(order: Order, to: OrderStatus, actor: OrderActor, actorId: string, now: Date): Order {
  const owner = actor === 'BUYER' ? order.buyerId : order.sellerId;
  if (owner !== actorId) throw new ForbiddenError('This order does not belong to you', 'not_owner');
  if (!ALLOWED[actor][order.status]?.includes(to)) {
    throw new RuleViolation(`Cannot change order from ${order.status} to ${to}`, 'invalid_transition');
  }
  return { ...order, status: to, updatedAt: now };
}
