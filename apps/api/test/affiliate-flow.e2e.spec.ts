/**
 * End-to-end: register -> admin approves -> link -> click -> order -> commission
 * -> order completed -> admin approves commission -> payout. Real HTTP, in-memory Postgres.
 */
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../src/app.module';

jest.setTimeout(60_000);

let app: INestApplication;
let base: string;

async function call(method: string, path: string, token?: string, body?: unknown) {
  const res = await fetch(`${base}/api${path}`, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}
const login = async (email: string) => (await call('POST', '/auth/login', undefined, { email, password: 'password123' })).body.accessToken as string;

beforeAll(async () => {
  process.env.PGLITE_DIR = ':memory:';
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication({ logger: ['error'] });
  app.setGlobalPrefix('api'); // pipes and filters come from AppModule itself
  await app.listen(0);
  base = await app.getUrl();
});
afterAll(() => app?.close());

it('runs the full affiliate commission flow', async () => {
  const admin = await login('admin@demo.test');
  const buyer = await login('buyer@demo.test');
  const seller = await login('seller@demo.test');

  // 1. Register a new user and apply as affiliate
  const reg = await call('POST', '/auth/register', undefined, { email: 'mint@test.dev', password: 'password123', name: 'Mint', role: 'BUYER' });
  expect(reg.status).toBe(201);
  const mint = reg.body.accessToken;
  const mintId = reg.body.user.id;
  const application = { displayName: 'Mint Picks', channelType: 'INSTAGRAM', channelUrl: 'https://instagram.com/mint', bankName: 'SCB', bankAccountNo: '1112223334', bankAccountName: 'Mint' };
  expect((await call('POST', '/affiliate/me/apply', mint, application)).body.status).toBe('PENDING');

  // Not approved yet -> cannot create links
  const products = (await call('GET', '/products')).body;
  const serum = products.find((p: any) => p.name === 'Thai Herbal Face Serum'); // seller's Year-end Sale: 12%; beauty GP: 10%
  expect((await call('POST', '/affiliate/me/links', mint, { productId: serum.id })).status).toBe(403);

  // Only admin can review
  expect((await call('POST', `/admin/affiliates/${mintId}/review`, buyer, { decision: 'APPROVE' })).status).toBe(403);
  expect((await call('POST', `/admin/affiliates/${mintId}/review`, admin, { decision: 'APPROVE' })).body.status).toBe('APPROVED');

  // 2. Link + click
  const link = (await call('POST', '/affiliate/me/links', mint, { productId: serum.id })).body;
  expect(link.code).toMatch(/^[A-Z2-9]{8}$/);
  expect((await call('POST', '/affiliate/me/links', mint, { productId: serum.id })).body.id).toBe(link.id); // idempotent
  expect((await call('POST', '/affiliate/clicks', undefined, { code: link.code })).body.productId).toBe(serum.id);

  // 3. Buyer checks out with the ref code: 2 x 450 THB. Commission at the campaign's 12% = 108 THB.
  // Platform fees: GP 10% = 90, transaction fee 3% = 27, order fee 1, VAT 7% of 118 = 8.26 THB
  const orders = (await call('POST', '/orders/checkout', buyer, { items: [{ productId: serum.id, quantity: 2 }], refCode: link.code })).body;
  expect(orders).toHaveLength(1);
  expect(orders[0]).toMatchObject({ total: 90_000, gpAmount: 9_000, paymentFeeBps: 300, paymentFeeAmount: 2_700, orderFeeAmount: 100, vatBps: 700, vatAmount: 826 });
  const orderId = orders[0].id;

  let [commission] = (await call('GET', '/affiliate/me/commissions', mint)).body;
  expect(commission).toMatchObject({ orderId, status: 'PENDING', amount: 10_800 });
  expect(commission.items[0]).toMatchObject({ rateBps: 1200 });
  // The seller sees the commission they pay on the order
  expect((await call('GET', '/seller/affiliate-commissions', seller)).body.find((c: any) => c.orderId === orderId)).toMatchObject({ amount: 10_800 });

  // Self-referral is not attributed
  await call('POST', '/orders/checkout', mint, { items: [{ productId: serum.id, quantity: 1 }], refCode: link.code });
  expect((await call('GET', '/affiliate/me/commissions', mint)).body).toHaveLength(1);

  // 4. Admin cannot approve before the order is completed
  expect((await call('POST', `/admin/commissions/${commission.id}/review`, admin, { decision: 'APPROVE' })).status).toBe(422);
  await call('POST', `/seller/orders/${orderId}/ship`, seller);
  await call('POST', `/orders/${orderId}/complete`, buyer);
  const approved = await call('POST', `/admin/commissions/${commission.id}/review`, admin, { decision: 'APPROVE' });
  expect(approved.body.status).toBe('APPROVED');

  // 5. Payout
  const balances = (await call('GET', '/admin/payouts/balances', admin)).body;
  expect(balances.find((b: any) => b.affiliateUserId === mintId)).toMatchObject({ amount: 10_800, commissionCount: 1 });
  const payout = await call('POST', '/admin/payouts', admin, { affiliateUserId: mintId, reference: 'TRF-0001' });
  expect(payout.body).toMatchObject({ amount: 10_800, commissionCount: 1 });
  expect((await call('POST', '/admin/payouts', admin, { affiliateUserId: mintId, reference: 'TRF-0002' })).status).toBe(422);

  [commission] = (await call('GET', '/affiliate/me/commissions', mint)).body;
  expect(commission.status).toBe('PAID');
  expect((await call('GET', '/affiliate/me/summary', mint)).body).toMatchObject({ clicks: 1, orders: 1, paidAmount: 10_800 });
});

it('voids the commission when the order is cancelled, and suspended affiliates stop earning', async () => {
  const admin = await login('admin@demo.test');
  const buyer = await login('buyer@demo.test');
  const aff = await login('affiliate@demo.test');
  const affId = (await call('GET', '/auth/me', aff)).body.id;

  const o = (await call('POST', '/orders/checkout', buyer, { items: [{ productId: (await call('POST', '/affiliate/clicks', undefined, { code: 'NOKDEMO1' })).body.productId, quantity: 1 }], refCode: 'NOKDEMO1' })).body[0];
  await call('POST', `/orders/${o.id}/cancel`, buyer);
  const [c] = (await call('GET', '/affiliate/me/commissions', aff)).body;
  expect(c).toMatchObject({ orderId: o.id, status: 'REJECTED', reviewNote: 'Order cancelled' });

  expect((await call('POST', `/admin/affiliates/${affId}/review`, admin, { decision: 'SUSPEND', note: 'policy' })).body.status).toBe('SUSPENDED');
  expect((await call('POST', '/affiliate/clicks', undefined, { code: 'NOKDEMO1' })).status).toBe(422);

  // Admin GP settings
  expect((await call('PUT', '/admin/gp-rates/default', admin, { bps: 700 })).body.defaultBps).toBe(700);
  expect((await call('PUT', '/admin/gp-rates/default', admin, { bps: 9000 })).status).toBe(400);
  expect((await call('PUT', '/admin/gp-rates/categories/food', admin, { bps: 1200 })).body.byCategory.food).toBe(1200);
  expect((await call('PUT', '/admin/gp-rates/default', buyer, { bps: 100 })).status).toBe(403);

  // Admin per-order fee settings; new orders use them
  expect((await call('GET', '/admin/fee-settings', admin)).body).toEqual({ paymentFeeBps: 300, orderFee: 100, vatBps: 700 });
  expect((await call('PUT', '/admin/fee-settings', admin, { paymentFeeBps: 200, orderFee: 50_000, vatBps: 700 })).status).toBe(400);
  expect((await call('PUT', '/admin/fee-settings', admin, { paymentFeeBps: 200, orderFee: 0, vatBps: 0 })).body).toEqual({ paymentFeeBps: 200, orderFee: 0, vatBps: 0 });
  const [cheap] = (await call('POST', '/orders/checkout', buyer, { items: [{ productId: (await call('GET', '/products')).body.find((p: any) => p.name === 'Dried Mango Gift Box').id, quantity: 4 }] })).body;
  expect(cheap).toMatchObject({ total: 100_000, gpAmount: 12_000, paymentFeeAmount: 2_000, orderFeeAmount: 0, vatAmount: 0 }); // food GP 12% set above
  await call('PUT', '/admin/fee-settings', admin, { paymentFeeBps: 300, orderFee: 100, vatBps: 700 });
});

it('lets sellers run affiliate campaigns that set the commission per product', async () => {
  const seller = await login('seller@demo.test');
  const buyer = await login('buyer@demo.test');
  const mint = await login('mint@test.dev'); // approved affiliate from the first test
  const products = (await call('GET', '/products')).body;
  const sunscreen = products.find((p: any) => p.name === 'Sunscreen SPF50 PA++++'); // only in the scheduled Payday campaign
  const mango = products.find((p: any) => p.name === 'Dried Mango Gift Box'); // another seller's product
  const days = (n: number) => new Date(Date.now() + n * 24 * 60 * 60 * 1000).toISOString();
  const commissionCount = async () => (await call('GET', '/affiliate/me/commissions', mint)).body.length;

  // Seed: a running and a scheduled campaign
  expect((await call('GET', '/seller/campaigns', seller)).body.map((c: any) => c.status).sort()).toEqual(['RUNNING', 'SCHEDULED']);

  // No running campaign on the product -> the affiliate earns nothing
  const link = (await call('POST', '/affiliate/me/links', mint, { productId: sunscreen.id })).body;
  const before = await commissionCount();
  await call('POST', '/orders/checkout', buyer, { items: [{ productId: sunscreen.id, quantity: 1 }], refCode: link.code });
  expect(await commissionCount()).toBe(before);
  expect((await call('GET', '/affiliate/offers', mint)).body.some((o: any) => o.productId === sunscreen.id)).toBe(false);

  // Rules: no overlap with the Payday campaign, own products only, 1-50%, end after start
  const save = (body: object, id?: string) => call(id ? 'PUT' : 'POST', `/seller/campaigns${id ? `/${id}` : ''}`, seller, body);
  const flash = { name: 'Flash Sale', startsAt: days(0), endsAt: days(1), products: [{ productId: sunscreen.id, rateBps: 2000 }] };
  expect((await save({ ...flash, endsAt: days(12) })).body.code).toBe('product_in_other_campaign');
  expect((await save({ ...flash, products: [{ productId: mango.id, rateBps: 2000 }] })).body.code).toBe('not_your_product');
  expect((await save({ ...flash, products: [{ productId: sunscreen.id, rateBps: 6000 }] })).status).toBe(400);
  expect((await save({ ...flash, startsAt: days(1), endsAt: days(0) })).body.code).toBe('invalid_campaign_dates');

  // A running campaign pays its rate: 390 THB at 20% = 78 THB
  const created = await save(flash);
  expect(created).toMatchObject({ status: 201, body: { status: 'RUNNING', name: 'Flash Sale' } });
  expect((await call('GET', '/affiliate/offers', mint)).body.find((o: any) => o.productId === sunscreen.id)).toMatchObject({ rateBps: 2000, campaignName: 'Flash Sale' });
  const [order] = (await call('POST', '/orders/checkout', buyer, { items: [{ productId: sunscreen.id, quantity: 1 }], refCode: link.code })).body;
  const [newest] = (await call('GET', '/affiliate/me/commissions', mint)).body;
  expect(newest).toMatchObject({ orderId: order.id, amount: 7_800 });

  // Edit the rate, then end it: later orders earn nothing, and an ended campaign can't be changed
  expect((await save({ ...flash, products: [{ productId: sunscreen.id, rateBps: 2500 }] }, created.body.id)).body.products[0].rateBps).toBe(2500);
  expect((await call('POST', `/seller/campaigns/${created.body.id}/end`, seller)).body.status).toBe('ENDED');
  const count = await commissionCount();
  await call('POST', '/orders/checkout', buyer, { items: [{ productId: sunscreen.id, quantity: 1 }], refCode: link.code });
  expect(await commissionCount()).toBe(count);
  expect((await save(flash, created.body.id)).body.code).toBe('campaign_ended');

  // Another seller can't touch it
  const seller2 = await login('seller2@demo.test');
  expect((await call('POST', `/seller/campaigns/${created.body.id}/end`, seller2)).status).toBe(403);
});

it('rejects missing, blank, too-similar and duplicate values', async () => {
  const admin = await login('admin@demo.test');
  const seller = await login('seller@demo.test');
  const aff = await login('affiliate@demo.test');
  const affId = (await call('GET', '/auth/me', aff)).body.id;

  // Register: required fields, password not like email/name, unique email (any case)
  const reg = (body: object) => call('POST', '/auth/register', undefined, { role: 'BUYER', ...body });
  expect((await reg({ email: 'pim@test.dev', password: 'blue-river-42', name: '   ' })).status).toBe(400);
  expect((await reg({ email: 'pim@test.dev', password: 'pim-is-great', name: 'Pim' })).body.code).toBe('password_too_similar');
  expect((await reg({ email: 'nid@test.dev', password: 'Nidnoi2026!', name: 'Nidnoi Kaew' })).body.code).toBe('password_too_similar');
  expect((await reg({ email: ' BUYER@demo.test ', password: 'blue-river-42', name: 'Copy' })).body.code).toBe('email_taken');

  // Products: unique name within the seller's shop, number limits
  const mine = (await call('GET', '/seller/products', seller)).body;
  const draft = { categoryId: mine[0].categoryId, description: '', price: 10_000, stock: 1 };
  const dup = await call('POST', '/seller/products', seller, { ...draft, name: `  ${mine[0].name.toUpperCase()} ` });
  expect(dup).toMatchObject({ status: 409, body: { code: 'product_name_taken' } });
  expect((await call('PATCH', `/seller/products/${mine[1].id}`, seller, { name: mine[0].name })).status).toBe(409);
  expect((await call('PATCH', `/seller/products/${mine[0].id}`, seller, { name: mine[0].name })).status).toBe(200); // keeping its own name is fine
  expect((await call('POST', '/seller/products', seller, { ...draft, name: 'Too pricey', price: 100_000_001 })).status).toBe(400);
  expect((await call('POST', '/seller/products', seller, { ...draft, name: 'Too many', stock: 100_001 })).status).toBe(400);
  expect((await call('POST', '/seller/products', seller, { ...draft, name: '   ' })).status).toBe(400);

  // Affiliates: one bank account per affiliate
  const other = (await reg({ email: 'ploy@test.dev', password: 'blue-river-42', name: 'Ploy' })).body.accessToken;
  const application = { displayName: 'Ploy', channelType: 'TIKTOK', channelUrl: 'https://tiktok.com/@ploy', bankName: 'KBank', bankAccountNo: '1234567890', bankAccountName: 'Ploy' };
  expect((await call('POST', '/affiliate/me/apply', other, application)).body.code).toBe('bank_account_taken');

  // Payouts: a transfer reference can only be used once (TRF-0001 was used in the first test)
  expect((await call('POST', '/admin/payouts', admin, { affiliateUserId: affId, reference: ' trf-0001 ' })).body.code).toBe('payout_reference_taken');
});

it('finds products by product name or shop name, and lists one shop’s products', async () => {
  const names = (rows: any[]) => rows.map((p) => p.name).sort();
  const byShop = (await call('GET', '/products?q=chiang%20MAI')).body;
  expect(names(byShop)).toEqual(['Celadon Ceramic Mug', 'Dried Mango Gift Box', 'Hand-woven Cotton Shirt', 'Rattan Storage Basket']);
  expect(byShop.every((p: any) => p.sellerName === 'Chiang Mai Craft')).toBe(true);

  const [mango] = (await call('GET', '/products?q=mango')).body;
  expect(mango).toMatchObject({ name: 'Dried Mango Gift Box', sellerName: 'Chiang Mai Craft' });
  expect(names((await call('GET', `/products?sellerId=${mango.sellerId}`)).body)).toEqual(names(byShop));
  expect((await call('GET', '/products?sellerId=not-a-uuid')).status).toBe(400);
});

it('shows a shop profile with its products and units sold, and more to admins', async () => {
  const admin = await login('admin@demo.test');
  const buyer = await login('buyer@demo.test');
  const seller2 = await login('seller2@demo.test');
  const shopId = (await call('GET', '/auth/me', seller2)).body.id;
  const profile = async () => (await call('GET', `/shops/${shopId}`)).body;

  // Public: anyone can see the shop and what it sells, with units sold per product
  const before = await profile();
  expect(before.shop).toEqual({ id: shopId, name: 'Chiang Mai Craft', joinedAt: expect.any(String) });
  expect(before.shop.email).toBeUndefined();
  expect(before.products).toHaveLength(4);
  const mug = before.products.find((p: any) => p.name === 'Celadon Ceramic Mug');
  const [order] = (await call('POST', '/orders/checkout', buyer, { items: [{ productId: mug.id, quantity: 3 }] })).body;
  const after = await profile();
  expect(after.products.find((p: any) => p.id === mug.id).sold).toBe(mug.sold + 3);
  expect(after.stats.sold).toBe(before.stats.sold + 3);

  // Cancelled orders don't count as sold
  await call('POST', `/orders/${order.id}/cancel`, buyer);
  expect((await profile()).stats.sold).toBe(before.stats.sold);

  // The product page names the shop
  expect((await call('GET', `/products/${mug.id}`)).body.sellerName).toBe('Chiang Mai Craft');

  // Hidden products: not public, but admins see them along with the money
  await call('PATCH', `/seller/products/${mug.id}`, seller2, { active: false });
  expect((await profile()).products).toHaveLength(3);
  const full = (await call('GET', `/admin/shops/${shopId}`, admin)).body;
  expect(full.shop.email).toBe('seller2@demo.test');
  expect(full.products).toHaveLength(4);
  expect(full.stats).toMatchObject({ products: 4, liveProducts: 3 });
  expect(full.stats.sellerReceives).toBe(full.stats.sales - full.stats.platformFees - full.stats.affiliateCommission);
  await call('PATCH', `/seller/products/${mug.id}`, seller2, { active: true });

  const shops = (await call('GET', '/admin/shops', admin)).body;
  expect(shops.map((s: any) => s.name)).toEqual(['Chiang Mai Craft', 'Siam Goods Shop']);
  expect(shops.find((s: any) => s.id === full.shop.id)).toMatchObject({ sold: full.stats.sold, sales: full.stats.sales, sellerReceives: full.stats.sellerReceives });
  expect((await call('GET', '/admin/shops', buyer)).status).toBe(403);

  // Only sellers have shops
  expect((await call('GET', `/shops/${(await call('GET', '/auth/me', buyer)).body.id}`)).status).toBe(404);
});

it('finds shops by name for the shopper search, without private details', async () => {
  const found = (await call('GET', '/shops?q=chiang')).body;
  expect(found).toEqual([{ id: expect.any(String), name: 'Chiang Mai Craft', joinedAt: expect.any(String), products: 4, sold: expect.any(Number) }]);
  expect((await call('GET', '/shops?q=SHOP')).body.map((s: any) => s.name)).toEqual(['Siam Goods Shop']);
  // Buyers and admins are not shops; an empty search and wildcards find nothing
  expect((await call('GET', '/shops?q=admin')).body).toEqual([]);
  expect((await call('GET', '/shops?q=')).body).toEqual([]);
  expect((await call('GET', '/shops?q=%25')).body).toEqual([]);
});
