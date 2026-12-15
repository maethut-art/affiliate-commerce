import { Injectable } from '@nestjs/common';
import { NotFoundError } from '../../common/exceptions/domain.exception';
import { assertBps } from '../../common/utils/money';
import { CategoriesService } from '../categories/categories.service';
import { GpRatesRepository } from './gp-rates.repository';

/** GP (platform fee) rates: a default plus per-category overrides, set by admin. */
@Injectable()
export class GpRatesService {
  constructor(
    private readonly rates: GpRatesRepository,
    private readonly categories: CategoriesService,
  ) {}

  getTable() {
    return this.rates.getTable();
  }

  async setDefault(adminId: string, bps: number) {
    assertBps(bps);
    await this.rates.setDefault(bps, adminId);
    return this.rates.getTable();
  }

  async setCategory(adminId: string, categoryId: string, bps: number | null) {
    if (bps !== null) assertBps(bps);
    if (!(await this.categories.exists(categoryId))) throw new NotFoundError('Category not found');
    await this.rates.setCategory(categoryId, bps, adminId);
    return this.rates.getTable();
  }
}
