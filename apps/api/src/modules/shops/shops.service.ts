import { Injectable } from '@nestjs/common';
import { NotFoundError } from '../../common/exceptions/domain.exception';
import { ORDER_STATUSES, type OrderStatus } from '../orders/entities/order.entity';
import { type Shop, type ShopStats, ShopsRepository } from './shops.repository';

/** At most this many shops come back from a search. */
const SEARCH_LIMIT = 6;

const emptyOrders = () => Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as Record<OrderStatus, number>;

/** Shop profiles: a seller's public page, and the extra figures admins see. */
@Injectable()
export class ShopsService {
  constructor(private readonly shops: ShopsRepository) {}

  /** What anyone can see: the shop, its products on sale and how many of each were sold. */
  async publicProfile(id: string) {
    const shop = await this.find(id);
    const products = await this.shops.products(id, { includeHidden: false });
    return {
      shop: { id: shop.id, name: shop.name, joinedAt: shop.joinedAt },
      stats: { products: products.length, sold: products.reduce((s, p) => s + p.sold, 0) },
      products: products.map((p) => ({ ...p, sellerName: shop.name })),
    };
  }

  /** Shops whose name matches a shopper's search, with products on sale and units sold. No email. */
  async search(q: string) {
    const term = q.trim();
    if (!term) return [];
    const [shops, counts] = await Promise.all([this.shops.searchShops(term, SEARCH_LIMIT), this.shops.productCounts()]);
    return shops.map((s) => {
      const c = counts.get(s.id);
      return { id: s.id, name: s.name, joinedAt: s.joinedAt, products: c?.liveProducts ?? 0, sold: c?.sold ?? 0 };
    });
  }

  /** The public profile plus the email, hidden products, orders and money, for admins. */
  async adminProfile(id: string) {
    const shop = await this.find(id);
    const [products, stats] = await Promise.all([this.shops.products(id, { includeHidden: true }), this.shops.stats(id)]);
    const money = stats.get(id) ?? { orders: emptyOrders(), sales: 0, platformFees: 0, affiliateCommission: 0 };
    const shopStats: ShopStats = {
      products: products.length,
      liveProducts: products.filter((p) => p.active).length,
      sold: products.reduce((s, p) => s + p.sold, 0),
      ...money,
    };
    return {
      shop,
      stats: { ...shopStats, sellerReceives: receives(shopStats) },
      products: products.map((p) => ({ ...p, sellerName: shop.name })),
    };
  }

  /** Every shop with its counts and money, for the admin list. */
  async list() {
    const [shops, counts, stats] = await Promise.all([this.shops.listShops(), this.shops.productCounts(), this.shops.stats()]);
    return shops.map((s) => {
      const money = stats.get(s.id) ?? { orders: emptyOrders(), sales: 0, platformFees: 0, affiliateCommission: 0 };
      return { ...s, ...(counts.get(s.id) ?? { products: 0, liveProducts: 0, sold: 0 }), ...money, sellerReceives: receives(money) };
    });
  }

  private async find(id: string): Promise<Shop> {
    const shop = await this.shops.findShop(id);
    if (!shop) throw new NotFoundError('Shop not found');
    return shop;
  }
}

/** What the seller keeps: sales less platform fees and affiliate commission. */
const receives = (m: { sales: number; platformFees: number; affiliateCommission: number }) => m.sales - m.platformFees - m.affiliateCommission;
