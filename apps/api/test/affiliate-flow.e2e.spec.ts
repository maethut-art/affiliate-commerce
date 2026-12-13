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
  const serum = products.find((p: any) => p.name === 'Thai Herbal Face Serum'); // beauty: 10%
  expect((await call('POST', '/affiliate/me/links', mint, { productId: serum.id })).status).toBe(403);

  // Only admin can review
  expect((await call('POST', `/admin/affiliates/${mintId}/review`, buyer, { decision: 'APPROVE' })).status).toBe(403);
  expect((await call('POST', `/admin/affiliates/${mintId}/review`, admin, { decision: 'APPROVE' })).body.status).toBe('APPROVED');

  // 2. Link + click
  const link = (await call('POST', '/affiliate/me/links', mint, { productId: serum.id })).body;
  expect(link.code).toMatch(/^[A-Z2-9]{8}$/);
  expect((await call('POST', '/affiliate/me/links', mint, { productId: serum.id })).body.id).toBe(link.id); // idempotent
  expect((await call('POST', '/affiliate/clicks', undefined, { code: link.code })).body.productId).toBe(serum.id);

  // 3. Buyer checks out with the ref code: 2 x 450 THB at 10% = 90 THB
  const orders = (await call('POST', '/orders/checkout', buyer, { items: [{ productId: serum.id, quantity: 2 }], refCode: link.code })).body;
  expect(orders).toHaveLength(1);
  const orderId = orders[0].id;

  let [commission] = (await call('GET', '/affiliate/me/commissions', mint)).body;
  expect(commission).toMatchObject({ orderId, status: 'PENDING', amount: 9_000 });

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
  expect(balances.find((b: any) => b.affiliateUserId === mintId)).toMatchObject({ amount: 9_000, commissionCount: 1 });
  const payout = await call('POST', '/admin/payouts', admin, { affiliateUserId: mintId, reference: 'TRF-0001' });
  expect(payout.body).toMatchObject({ amount: 9_000, commissionCount: 1 });
  expect((await call('POST', '/admin/payouts', admin, { affiliateUserId: mintId, reference: 'TRF-0002' })).status).toBe(422);

  [commission] = (await call('GET', '/affiliate/me/commissions', mint)).body;
  expect(commission.status).toBe('PAID');
  expect((await call('GET', '/affiliate/me/summary', mint)).body).toMatchObject({ clicks: 1, orders: 1, paidAmount: 9_000 });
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

  // Admin rate settings
  expect((await call('PUT', '/admin/commission-rates/default', admin, { bps: 700 })).body.defaultBps).toBe(700);
  expect((await call('PUT', '/admin/commission-rates/default', admin, { bps: 9000 })).status).toBe(400);
  expect((await call('PUT', '/admin/commission-rates/categories/food', admin, { bps: 1200 })).body.byCategory.food).toBe(1200);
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
