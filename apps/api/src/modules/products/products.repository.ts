import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, ilike, inArray, sql, type SQL } from 'drizzle-orm';
import { DRIZZLE, type Database } from '../../database/database.constants';
import { type Product, products } from './entities/product.entity';

export interface ProductFilter {
  categoryId?: string;
  sellerId?: string;
  q?: string;
  activeOnly?: boolean;
}

@Injectable()
export class ProductsRepository {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  list(filter: ProductFilter): Promise<Product[]> {
    const where: SQL[] = [];
    if (filter.categoryId) where.push(eq(products.categoryId, filter.categoryId));
    if (filter.sellerId) where.push(eq(products.sellerId, filter.sellerId));
    if (filter.activeOnly) where.push(eq(products.active, true));
    if (filter.q) where.push(ilike(products.name, `%${filter.q.replace(/[%_\\]/g, '\\$&')}%`));
    return this.db.select().from(products).where(and(...where)).orderBy(desc(products.createdAt)).limit(200);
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
