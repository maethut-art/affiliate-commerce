import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { ForbiddenError, NotFoundError, RuleViolation } from '../../common/exceptions/domain.exception';
import { assertSatang } from '../../common/utils/money';
import { CategoriesService } from '../categories/categories.service';
import type { Product, ProductDraft } from './entities/product.entity';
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

  findManyByIds(ids: string[]) {
    return this.products.findManyByIds(ids);
  }

  async create(sellerId: string, draft: ProductDraft): Promise<Product> {
    await this.validate(draft);
    const product: Product = { ...draft, id: randomUUID(), sellerId, createdAt: new Date() };
    await this.products.create(product);
    return product;
  }

  async update(sellerId: string, id: string, patch: Partial<ProductDraft>): Promise<Product> {
    const current = await this.products.findById(id);
    if (!current) throw new NotFoundError('Product not found');
    if (current.sellerId !== sellerId) throw new ForbiddenError('You do not own this product', 'not_owner');
    const next: Product = { ...current, ...stripUndefined(patch) };
    await this.validate(next);
    await this.products.update(next);
    return next;
  }

  private async validate(draft: ProductDraft) {
    if (!draft.name.trim()) throw new RuleViolation('Product name is required', 'invalid_name');
    assertSatang(draft.price, 'price');
    if (draft.price === 0) throw new RuleViolation('price must be greater than 0', 'invalid_amount');
    if (!Number.isSafeInteger(draft.stock) || draft.stock < 0) {
      throw new RuleViolation('stock must be a non-negative integer', 'invalid_stock');
    }
    if (!(await this.categories.exists(draft.categoryId))) throw new RuleViolation('Unknown category', 'invalid_category');
  }
}

function stripUndefined<T extends object>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>;
}
