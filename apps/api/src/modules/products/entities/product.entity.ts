import { boolean, index, integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { categories } from '../../categories/entities/category.entity';
import { users } from '../../users/entities/user.entity';

export const products = pgTable(
  'products',
  {
    id: uuid('id').primaryKey(),
    sellerId: uuid('seller_id').notNull().references(() => users.id),
    categoryId: text('category_id').notNull().references(() => categories.id),
    name: text('name').notNull(),
    description: text('description').notNull().default(''),
    /** satang */
    price: integer('price').notNull(),
    stock: integer('stock').notNull(),
    imageUrl: text('image_url'),
    active: boolean('active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('products_seller_idx').on(t.sellerId), index('products_category_idx').on(t.categoryId)],
);

export type Product = typeof products.$inferSelect;
export type ProductDraft = Omit<Product, 'id' | 'sellerId' | 'createdAt'>;
