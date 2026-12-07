import { Injectable } from '@nestjs/common';
import { CategoriesRepository } from './categories.repository';

@Injectable()
export class CategoriesService {
  constructor(private readonly categories: CategoriesRepository) {}

  list() {
    return this.categories.list();
  }

  async exists(id: string): Promise<boolean> {
    return (await this.categories.findById(id)) !== null;
  }
}
