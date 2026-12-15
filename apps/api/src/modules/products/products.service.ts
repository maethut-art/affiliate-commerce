import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { ConflictError, ForbiddenError, NotFoundError, RuleViolation } from '../../common/exceptions/domain.exception';
import { assertSatang } from '../../common/utils/money';
import { CategoriesService } from '../categories/categories.service';
import type { Product, ProductDraft } from './entities/product.entity';
import { MAX_PRICE_SATANG, MAX_STOCK } from './products.constants';
import { type ProductFilter, ProductsRepository } from './products.repository';

@Injectable()
export class ProductsService {
  constructor(
    private readonly products: ProductsRepository,
    private readonly categories: CategoriesService,
  ) {}

  list(filter: ProductFilter) {
    return this.products.list(filter);
  }

  async getById(id: string, opts: { includeInactive?: boolean } = {}): Promise<Product> {
    const product = await this.products.findById(id);
    if (!product || (!product.active && !opts.includeInactive)) throw new NotFoundError('Product not found');
    return product;
  }

  /** A product on sale with its shop's name, for the product page. */
  async getForShopper(id: string) {
    const product = await this.products.findWithSeller(id);
    if (!product || !product.active) throw new NotFoundError('Product not found');
    return product;
  }

  findManyByIds(ids: string[]) {
    return this.products.findManyByIds(ids);
  }

  async create(sellerId: string, draft: ProductDraft): Promise<Product> {
    const product: Product = { ...draft, name: draft.name.trim(), id: randomUUID(), sellerId, createdAt: new Date() };
    await this.validate(product);
    await this.products.create(product);
    return product;
  }

  async update(sellerId: string, id: string, patch: Partial<ProductDraft>): Promise<Product> {
    const current = await this.products.findById(id);
    if (!current) throw new NotFoundError('Product not found');
    if (current.sellerId !== sellerId) throw new ForbiddenError('You do not own this product', 'not_owner');
    const next: Product = { ...current, ...stripUndefined(patch) };
    next.name = next.name.trim();
    await this.validate(next);
    await this.products.update(next);
    return next;
  }

  private async validate(p: Product) {
    if (!p.name) throw new RuleViolation('Product name is required', 'invalid_name');
    assertSatang(p.price, 'price');
    if (p.price === 0) throw new RuleViolation('price must be greater than 0', 'invalid_amount');
    if (p.price > MAX_PRICE_SATANG) throw new RuleViolation(`price must be at most ${MAX_PRICE_SATANG / 100} THB`, 'invalid_amount');
    if (!Number.isSafeInteger(p.stock) || p.stock < 0 || p.stock > MAX_STOCK) {
      throw new RuleViolation(`stock must be a whole number from 0 to ${MAX_STOCK}`, 'invalid_stock');
    }
    if (!(await this.categories.exists(p.categoryId))) throw new RuleViolation('Unknown category', 'invalid_category');
    const sameName = await this.products.findBySellerAndName(p.sellerId, p.name);
    if (sameName && sameName.id !== p.id) {
      throw new ConflictError('You already have a product with this name', 'product_name_taken');
    }
  }
}

function stripUndefined<T extends object>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>;
}
