import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, getTableColumns, ilike, inArray, or, sql, type SQL } from 'drizzle-orm';
import { DRIZZLE, type Database } from '../../database/database.constants';
import { users } from '../users/entities/user.entity';
import { type Product, products } from './entities/product.entity';

/** A product with the name of the shop that sells it. */
export type ProductListItem = Product & { sellerName: string };

export interface ProductFilter {
  categoryId?: string;
  sellerId?: string;
  q?: string;
  activeOnly?: boolean;
}

@Injectable()
export class ProductsRepository {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  /** `q` matches the product name or the shop's name, so a search finds a shop's products too. */
  list(filter: ProductFilter): Promise<ProductListItem[]> {
    const where: SQL[] = [];
    if (filter.categoryId) where.push(eq(products.categoryId, filter.categoryId));
    if (filter.sellerId) where.push(eq(products.sellerId, filter.sellerId));
    if (filter.activeOnly) where.push(eq(products.active, true));
    if (filter.q) {
      const pattern = `%${filter.q.replace(/[%_\\]/g, '\\$&')}%`;
      where.push(or(ilike(products.name, pattern), ilike(users.name, pattern))!);
    }
    return this.db
      .select({ ...getTableColumns(products), sellerName: users.name })
      .from(products)
      .innerJoin(users, eq(users.id, products.sellerId))
      .where(and(...where))
      .orderBy(desc(products.createdAt))
      .limit(200);
  }

  /** A product with the name of its shop, for the product page. */
  async findWithSeller(id: string): Promise<ProductListItem | null> {
    const [row] = await this.db
      .select({ ...getTableColumns(products), sellerName: users.name })
      .from(products)
      .innerJoin(users, eq(users.id, products.sellerId))
      .where(eq(products.id, id))
      .limit(1);
    return row ?? null;
  }

  async findById(id: string): Promise<Product | null> {
    const [row] = await this.db.select().from(products).where(eq(products.id, id)).limit(1);
    return row ?? null;
  }

  /** Same seller, same name ignoring case and surrounding spaces. */
  async findBySellerAndName(sellerId: string, name: string): Promise<Product | null> {
    const [row] = await this.db
      .select()
      .from(products)
      .where(and(eq(products.sellerId, sellerId), eq(sql`lower(trim(${products.name}))`, name.trim().toLowerCase())))
      .limit(1);
    return row ?? null;
  }

  findManyByIds(ids: string[]): Promise<Product[]> {
    if (ids.length === 0) return Promise.resolve([]);
    return this.db.select().from(products).where(inArray(products.id, ids));
  }

  async create(product: Product): Promise<void> {
    await this.db.insert(products).values(product);
  }

  async update(p: Product): Promise<void> {
    const { id, sellerId: _sellerId, createdAt: _createdAt, ...fields } = p;
    await this.db.update(products).set(fields).where(eq(products.id, id));
  }
}
