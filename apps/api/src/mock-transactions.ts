import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { and, eq, gt, inArray, lte, max } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { AppModule } from './app.module';
import { DRIZZLE, type Database } from './database/database.constants';
import { PasswordService } from './modules/auth/password.service';
import { AffiliatesService } from './modules/affiliates/affiliates.service';
import { affiliateLinks } from './modules/affiliates/entities/affiliate-link.entity';
import { affiliates } from './modules/affiliates/entities/affiliate.entity';
import { affiliateCampaigns } from './modules/campaigns/entities/campaign.entity';
import { CommissionsService } from './modules/commissions/commissions.service';
import { commissions } from './modules/commissions/entities/commission.entity';
import { payouts } from './modules/commissions/entities/payout.entity';
import { PayoutsService } from './modules/commissions/payouts.service';
import { orders, type OrderStatus } from './modules/orders/entities/order.entity';
import type { OrderActor } from './modules/orders/orders.rules';
import { OrdersService } from './modules/orders/orders.service';
import { products } from './modules/products/entities/product.entity';
import { users } from './modules/users/entities/user.entity';

/**
 * `npm run db:mock-orders`: adds COUNT (default 100) realistic orders on top of the demo data.
 *
 * Orders go through the real checkout, so stock, platform fees and affiliate commissions are worked
 * out exactly as in the app. They are then shipped, completed or cancelled by their buyer or seller,
 * commissions are approved or rejected and older ones paid out, and every date is moved back over the
 * last 30 days (never before the newest running campaign started, so commission rates stay true).
 * Adds shoppers and two affiliates if they are missing. Safe to run more than once.
 */
const COUNT = Number(process.env.COUNT ?? 100);
const DAYS = 30;
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const SHOPPERS = ['Ploy Srisuk', 'Arthit Wong', 'Mali Chaiyo', 'Krit Boonmee', 'Nicha Rattana', 'Somsak Thong', 'Fah Kanya', 'Beam Prasert', 'Joy Lertsak', 'Tee Sombat', 'Mint Arun', 'Golf Chaiwat'];
const NEW_AFFILIATES = [
  { email: 'ploy.beauty@demo.test', name: 'Ploy Beauty', channelType: 'INSTAGRAM' as const, channelUrl: 'https://www.instagram.com/ploybeauty', audienceSize: 48000, bankAccountNo: '2223334445' },
  { email: 'gadget.ton@demo.test', name: 'Gadget Ton', channelType: 'YOUTUBE' as const, channelUrl: 'https://www.youtube.com/@gadgetton', audienceSize: 210000, bankAccountNo: '5556667778' },
];
const REJECT_REASONS = ['Buyer returned the item', 'Duplicate order from the same household', 'Traffic looked like self-clicks'];

// A small seeded random generator: SEED=42 repeats the same run.
let seed = Number(process.env.SEED ?? Date.now()) >>> 0;
const random = () => {
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = <T>(list: T[]): T => list[Math.floor(random() * list.length)];
const chance = (p: number) => random() < p;

async function mockTransactions() {
  process.env.SEED_DEMO = 'false';
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['log', 'warn', 'error'] });
  const log = new Logger('MockOrders');
  try {
    const db = app.get<Database>(DRIZZLE, { strict: false });
    const ordersService = app.get(OrdersService, { strict: false });
    const affiliatesService = app.get(AffiliatesService, { strict: false });
    const commissionsService = app.get(CommissionsService, { strict: false });
    const payoutsService = app.get(PayoutsService, { strict: false });
    const passwordHash = await app.get(PasswordService, { strict: false }).hash('password123');
    const now = new Date();

    const [admin] = await db.select().from(users).where(eq(users.role, 'ADMIN')).limit(1);
    if (!admin) throw new Error('No admin found: run `npm run db:reset` first');

    // Shoppers and affiliates, added once.
    const ensureUser = async (email: string, name: string) => {
      const [found] = await db.select().from(users).where(eq(users.email, email)).limit(1);
      if (found) return found;
      const [created] = await db.insert(users).values({ id: randomUUID(), email, name, role: 'BUYER', passwordHash, createdAt: new Date(now.getTime() - 40 * DAY) }).returning();
      return created;
    };
    const shoppers = [];
    for (const [i, name] of SHOPPERS.entries()) shoppers.push(await ensureUser(`shopper${String(i + 1).padStart(2, '0')}@demo.test`, name));
    const [demoBuyer] = await db.select().from(users).where(eq(users.email, 'buyer@demo.test')).limit(1);
    if (demoBuyer) shoppers.push(demoBuyer, demoBuyer); // the demo buyer gets a few more orders to look at

    for (const a of NEW_AFFILIATES) {
      const user = await ensureUser(a.email, a.name);
      if (await affiliatesService.findProfile(user.id)) continue;
      await affiliatesService.apply(user.id, 'BUYER', { displayName: a.name, channelType: a.channelType, channelUrl: a.channelUrl, audienceSize: a.audienceSize, bankName: 'SCB', bankAccountNo: a.bankAccountNo, bankAccountName: a.name });
      await affiliatesService.review(admin.id, user.id, 'APPROVE', null);
    }

    // Every approved affiliate gets a link to every product on sale, and some clicks on it.
    const live = await db.select().from(products).where(eq(products.active, true));
    const approved = await db.select().from(affiliates).where(eq(affiliates.status, 'APPROVED'));
    for (const a of approved) for (const p of live) await affiliatesService.createLink(a.userId, p.id);
    const links = await db.select().from(affiliateLinks).where(inArray(affiliateLinks.affiliateUserId, approved.map((a) => a.userId)));
    for (const l of links) for (let i = Math.floor(random() * 6); i > 0; i--) await affiliatesService.recordClick(l.code, 'mock-data');

    // Order dates: the last 30 days, but not before the newest running campaign started.
    const [{ latestStart }] = await db
      .select({ latestStart: max(affiliateCampaigns.startsAt) })
      .from(affiliateCampaigns)
      .where(and(lte(affiliateCampaigns.startsAt, now), gt(affiliateCampaigns.endsAt, now)));
    const from = Math.max(now.getTime() - DAYS * DAY, (latestStart?.getTime() ?? 0) + HOUR);
    const dates = Array.from({ length: COUNT }, () => new Date(from + random() * (now.getTime() - HOUR - from))).sort((a, b) => a.getTime() - b.getTime());

    const placed: { id: string; at: Date; status: OrderStatus }[] = [];
    let failures = 0;
    while (placed.length < COUNT && failures < COUNT) {
      const at = dates[placed.length];
      const buyer = pick(shoppers);
      // One shop per checkout, so each checkout is exactly one order.
      const inStock = (await db.select().from(products).where(and(eq(products.active, true), gt(products.stock, 0)))).filter((p) => p.sellerId !== buyer.id);
      if (inStock.length === 0) throw new Error(`Everything is sold out after ${placed.length} orders`);
      const shop = pick(inStock).sellerId;
      const shelf = inStock.filter((p) => p.sellerId === shop).sort(() => random() - 0.5);
      const size = Math.min(shelf.length, random() < 0.6 ? 1 : random() < 0.75 ? 2 : 3);
      const lines = shelf.slice(0, size).map((p) => ({ productId: p.id, quantity: Math.min(p.stock, random() < 0.75 ? 1 : random() < 0.7 ? 2 : 3) }));
      const promoter = approved.length > 0 && chance(0.45) ? pick(approved).userId : null;
      const affiliateLink = links.find((l) => l.productId === lines[0].productId && l.affiliateUserId === promoter);

      let order;
      try {
        [order] = await ordersService.checkout(buyer.id, lines, affiliateLink?.code ?? null);
      } catch (err) {
        failures++;
        log.warn(`Skipped a checkout: ${err instanceof Error ? err.message : err}`);
        continue;
      }

      // Older orders have moved further along; a few are cancelled.
      const age = (now.getTime() - at.getTime()) / DAY;
      const steps: [OrderStatus, OrderActor, string][] = [];
      if (chance(0.08)) steps.push(['CANCELLED', ...(chance(0.5) ? (['BUYER', buyer.id] as const) : (['SELLER', shop] as const))]);
      else {
        const shipped = age < 1 ? chance(0.3) : age < 4 ? chance(0.85) : true;
        const completed = shipped && (age < 2 ? false : age < 5 ? chance(0.5) : chance(0.95));
        if (shipped) steps.push(['SHIPPED', 'SELLER', shop]);
        if (completed) steps.push(['COMPLETED', 'BUYER', buyer.id]);
      }
      for (const [to, actor, actorId] of steps) await ordersService.changeStatus(order.id, to, actor, actorId);

      const last = new Date(Math.min(now.getTime(), at.getTime() + steps.length * (6 + random() * 40) * HOUR));
      await db.update(orders).set({ createdAt: at, updatedAt: last }).where(eq(orders.id, order.id));
      await db.update(commissions).set({ createdAt: at, updatedAt: last }).where(eq(commissions.orderId, order.id));
      await db.update(commissions).set({ reviewedAt: last }).where(and(eq(commissions.orderId, order.id), eq(commissions.status, 'REJECTED')));
      placed.push({ id: order.id, at, status: steps.at(-1)?.[0] ?? 'PAID' });
    }

    // Admin reviews completed orders older than a week; those older than two weeks are paid out.
    const ids = placed.map((o) => o.id);
    const atOf = new Map(placed.map((o) => [o.id, o.at]));
    const reviewable = (await db.select().from(commissions).where(and(inArray(commissions.orderId, ids), eq(commissions.status, 'PENDING'), eq(commissions.orderStatus, 'COMPLETED'))))
      .map((c) => ({ c, age: (now.getTime() - atOf.get(c.orderId)!.getTime()) / DAY }))
      .filter((r) => r.age > 7)
      .sort((a, b) => b.age - a.age);
    const review = async (rows: typeof reviewable) => {
      for (const { c } of rows) {
        const reject = chance(0.1);
        await commissionsService.review(admin.id, c.id, reject ? 'REJECT' : 'APPROVE', reject ? pick(REJECT_REASONS) : null);
        const reviewedAt = new Date(atOf.get(c.orderId)!.getTime() + (3 + random() * 3) * DAY);
        await db.update(commissions).set({ reviewedAt, updatedAt: reviewedAt }).where(eq(commissions.id, c.id));
      }
    };
    await review(reviewable.filter((r) => r.age > 14));
    let paid = 0;
    for (const a of approved) {
      try {
        const payout = await payoutsService.pay(admin.id, a.userId, `MOCK-TRF-${randomUUID().slice(0, 8).toUpperCase()}`);
        await db.update(payouts).set({ createdAt: new Date(now.getTime() - (2 + random() * 5) * DAY) }).where(eq(payouts.id, payout.id));
        paid++;
      } catch {
        // nothing approved for this affiliate yet
      }
    }
    await review(reviewable.filter((r) => r.age <= 14));

    const tally = placed.reduce<Record<string, number>>((t, o) => ({ ...t, [o.status]: (t[o.status] ?? 0) + 1 }), {});
    const withCommission = await db.select({ status: commissions.status }).from(commissions).where(inArray(commissions.orderId, ids));
    const byStatus = withCommission.reduce<Record<string, number>>((t, c) => ({ ...t, [c.status]: (t[c.status] ?? 0) + 1 }), {});
    log.log(`Placed ${placed.length} orders from ${new Date(from).toDateString()} to today: ${JSON.stringify(tally)}`);
    log.log(`${withCommission.length} earned an affiliate commission: ${JSON.stringify(byStatus)}; ${paid} payouts made`);
    log.log(`Shoppers log in as shopper01@demo.test … shopper12@demo.test, password "password123"`);
  } finally {
    await app.close();
  }
}

mockTransactions().catch((err) => {
  Logger.error(err instanceof Error ? err.stack : err, 'MockOrders');
  process.exit(1);
});
