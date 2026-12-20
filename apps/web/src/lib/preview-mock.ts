/**
 * Mock data for /process previews. Inside a preview (lib/preview.ts) `api()` answers from here
 * instead of calling the API, so every step shows a full, realistic screen instantly and the
 * same way every time. Nothing here is ever sent to or saved by the API.
 */
import { ApiError } from './api';
import type { DemoAccount } from './preview';
import type {
  AffiliateLink, AffiliateListItem, AffiliateProfile, AffiliateSummary, Campaign, CampaignOffer, Category, Commission,
  FeeSettings, GpRateTable, Order, OrderStatus, PayableBalance, Payout, Product, User,
} from './types';
import type { CartLine } from '@/stores/cart';

const DAY = 24 * 60 * 60 * 1000;
const at = (daysAgo: number, hour = 10) => {
  const d = new Date(Date.now() - daysAgo * DAY);
  d.setHours(hour, 15, 0, 0);
  return d.toISOString();
};
/** Stable ids that look like real ones (their first 8 characters are shown as order numbers). */
const uuid = (group: number, n: number) => {
  const head = ((group * 2_654_435_761 + n * 40_503) >>> 0).toString(16).padStart(8, '0');
  return `${head}-0000-4000-8${group}00-${String(n).padStart(12, '0')}`;
};

/** A soft gradient tile with a big emoji, as an inline SVG, so mock products need no image files. */
const art = (emoji: string, from: string, to: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 600 600'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='${from}'/><stop offset='1' stop-color='${to}'/></linearGradient></defs><rect width='600' height='600' fill='url(#g)'/><circle cx='300' cy='310' r='175' fill='#fff' opacity='.4'/><text x='300' y='320' font-size='210' text-anchor='middle' dominant-baseline='middle'>${emoji}</text></svg>`,
  )}`;

// ---------- people ----------
export const MOCK_USERS: Record<DemoAccount, User> = {
  buyer: { id: uuid(1, 1), email: 'buyer@demo.test', name: 'Somchai Buyer', role: 'BUYER' },
  seller: { id: uuid(1, 2), email: 'seller@demo.test', name: 'Siam Goods Shop', role: 'SELLER' },
  affiliate: { id: uuid(1, 3), email: 'affiliate@demo.test', name: 'Nok Reviews', role: 'BUYER' },
  admin: { id: uuid(1, 4), email: 'admin@demo.test', name: 'Platform Admin', role: 'ADMIN' },
  applicant: { id: uuid(1, 7), email: 'pending@demo.test', name: 'New Creator', role: 'BUYER' },
};
const SELLER_2 = uuid(1, 5);
const OTHER_BUYER = uuid(1, 6);

// ---------- catalogue ----------
const CATEGORIES: Category[] = [
  { id: 'fashion', name: 'Fashion' },
  { id: 'beauty', name: 'Beauty' },
  { id: 'electronics', name: 'Electronics' },
  { id: 'home', name: 'Home & Living' },
  { id: 'food', name: 'Food & Snacks' },
];

const SHOP_NAMES: Record<string, string> = { [MOCK_USERS.seller.id]: MOCK_USERS.seller.name, [SELLER_2]: 'Chiang Mai Craft' };
const product = (n: number, name: string, categoryId: string, price: number, stock: number, image: string, description: string, extra: Partial<Product> = {}): Product => {
  const p = { id: uuid(2, n), sellerId: MOCK_USERS.seller.id, categoryId, name, description, price, stock, imageUrl: image, active: true, createdAt: at(30 - n), ...extra };
  return { ...p, sellerName: SHOP_NAMES[p.sellerId] };
};

const PRODUCTS: Product[] = [
  product(1, 'Thai Herbal Face Serum', 'beauty', 45_000, 24, art('🧴', '#fde2cf', '#f7b48a'), 'Lemongrass and turmeric serum, made in small batches in Chiang Mai. 30 ml.'),
  product(2, 'Power Bank 20,000 mAh', 'electronics', 69_000, 80, art('🔋', '#f6d4c2', '#d98a62'), 'USB-C PD 22.5W fast charging. Charges a phone about four times.'),
  product(3, 'Indigo Cotton Shirt', 'fashion', 89_000, 3, art('👕', '#d6e2f5', '#7f9cd1'), 'Hand-dyed indigo cotton from Sakon Nakhon. Relaxed fit.', { sellerId: SELLER_2 }),
  product(4, 'Dried Mango Gift Box', 'food', 25_000, 0, art('🥭', '#fff0c2', '#f6c35b'), 'Nam Dok Mai mango, no added sugar. 250 g gift box.'),
  product(5, 'Wireless Earbuds Pro', 'electronics', 129_000, 15, art('🎧', '#e6e1f3', '#a99bd6'), 'Noise cancelling, 30 hours with the case.'),
  product(6, 'Handwoven Rattan Basket', 'home', 59_000, 12, art('🧺', '#f3e3c8', '#cf9f5f'), 'Woven by a family workshop in Ang Thong.', { sellerId: SELLER_2 }),
  product(7, 'Jasmine Body Lotion', 'beauty', 32_000, 40, art('🌼', '#fdf3d0', '#f2cf6b'), 'Light jasmine rice lotion for everyday use. 200 ml.'),
  product(8, 'Ceramic Coffee Mug Set', 'home', 49_000, 9, art('☕', '#ece4dc', '#b9967a'), 'Set of two celadon mugs.', { active: false }),
];
export const MOCK_PRODUCT_ID = PRODUCTS[1].id;
const byId = (id: string) => PRODUCTS.find((p) => p.id === id)!;

// ---------- GP and campaigns ----------
/** GP: the platform's fee on every sale, by category. */
const GP_RATES: GpRateTable = { defaultBps: 500, byCategory: { beauty: 1000, electronics: 300 } };
const gpFor = (categoryId: string) => GP_RATES.byCategory[categoryId] ?? GP_RATES.defaultBps;
/** Per-order fees on top of GP: 3% transaction fee, ฿1 per order, 7% VAT on the platform's fees. */
const FEE_SETTINGS: FeeSettings = { paymentFeeBps: 300, orderFee: 100, vatBps: 700 };
const rate = (amount: number, bps: number) => Math.floor((amount * bps) / 10_000);

const campaign = (n: number, name: string, status: Campaign['status'], startsDaysAgo: number, endsDaysAgo: number, rates: [number, number][], sellerId = MOCK_USERS.seller.id): Campaign => ({
  id: uuid(9, n), sellerId, name, status, startsAt: at(startsDaysAgo, 0), endsAt: at(endsDaysAgo, 23),
  products: rates.map(([p, rateBps]) => ({ productId: uuid(2, p), productName: byId(uuid(2, p)).name, productPrice: byId(uuid(2, p)).price, rateBps })),
  createdAt: at(startsDaysAgo + 2), updatedAt: at(startsDaysAgo + 2),
});
const CAMPAIGNS: Campaign[] = [
  campaign(1, 'Year-end Sale', 'RUNNING', 3, -30, [[1, 1200], [2, 1000], [5, 800]]),
  campaign(2, 'Payday Lotion Deal', 'SCHEDULED', -10, -17, [[7, 1500]]),
  campaign(3, '11.11 Mega Sale', 'ENDED', 40, 30, [[4, 1000], [5, 500]]),
];
const HANDMADE = campaign(4, 'Handmade Week', 'RUNNING', 2, -20, [[3, 1500], [6, 1000]], SELLER_2);
const OFFERS: CampaignOffer[] = [CAMPAIGNS[0], HANDMADE]
  .flatMap((c) => c.products.map((p) => ({ productId: p.productId, rateBps: p.rateBps, campaignId: c.id, campaignName: c.name, sellerName: c.sellerId === SELLER_2 ? 'Chiang Mai Craft' : MOCK_USERS.seller.name, endsAt: c.endsAt })))
  .sort((a, b) => b.rateBps - a.rateBps);
/** Commission rate per product id, as one campaign set it. */
const ratesOf = (c: Campaign) => new Map(c.products.map((p) => [p.productId, { rateBps: p.rateBps, campaignId: c.id }]));

// ---------- orders ----------
const order = (n: number, buyerId: string, status: OrderStatus, lines: [number, number][], daysAgo: number, refCode: string | null = null): Order => {
  const items = lines.map(([p, quantity], i) => {
    const prod = byId(uuid(2, p));
    return { id: uuid(4, n * 10 + i), productId: prod.id, categoryId: prod.categoryId, name: prod.name, unitPrice: prod.price, quantity, gpBps: gpFor(prod.categoryId) };
  });
  const total = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const gpAmount = items.reduce((s, i) => s + rate(i.unitPrice * i.quantity, i.gpBps), 0);
  const paymentFeeAmount = rate(total, FEE_SETTINGS.paymentFeeBps);
  return {
    id: uuid(3, n), buyerId, sellerId: MOCK_USERS.seller.id, status, items, refCode, total,
    gpAmount, paymentFeeBps: FEE_SETTINGS.paymentFeeBps, paymentFeeAmount, orderFeeAmount: FEE_SETTINGS.orderFee,
    vatBps: FEE_SETTINGS.vatBps, vatAmount: rate(gpAmount + paymentFeeAmount + FEE_SETTINGS.orderFee, FEE_SETTINGS.vatBps),
    createdAt: at(daysAgo, 9), updatedAt: at(Math.max(0, daysAgo - 1), 16),
  };
};

const BUYER_ORDERS: Order[] = [
  order(1, MOCK_USERS.buyer.id, 'PAID', [[1, 2]], 0, 'NOKDEMO1'),
  order(2, MOCK_USERS.buyer.id, 'SHIPPED', [[5, 1]], 2),
  order(3, MOCK_USERS.buyer.id, 'COMPLETED', [[2, 1], [7, 2]], 6, 'NOKDEMO1'),
  order(4, MOCK_USERS.buyer.id, 'CANCELLED', [[4, 3]], 9),
];
const SELLER_ORDERS: Order[] = [
  order(5, OTHER_BUYER, 'PAID', [[7, 3]], 0),
  ...BUYER_ORDERS,
  order(6, OTHER_BUYER, 'COMPLETED', [[2, 2]], 12),
];

export const MOCK_CART: CartLine[] = [
  { productId: PRODUCTS[0].id, name: PRODUCTS[0].name, price: PRODUCTS[0].price, quantity: 2, stock: PRODUCTS[0].stock, sellerId: PRODUCTS[0].sellerId, imageUrl: PRODUCTS[0].imageUrl },
  { productId: PRODUCTS[2].id, name: PRODUCTS[2].name, price: PRODUCTS[2].price, quantity: 1, stock: PRODUCTS[2].stock, sellerId: PRODUCTS[2].sellerId, imageUrl: PRODUCTS[2].imageUrl },
];

// ---------- affiliates ----------
const profile = (n: number, displayName: string, status: AffiliateProfile['status'], extra: Partial<AffiliateProfile> = {}): AffiliateProfile => ({
  userId: uuid(5, n), status, displayName, channelType: 'TIKTOK', channelUrl: `https://www.tiktok.com/@${displayName.toLowerCase().replace(/\s+/g, '')}`,
  audienceSize: 12_000 * n, bankName: 'Kasikornbank', bankAccountNo: `12345678${String(n).padStart(2, '0')}`, bankAccountName: displayName,
  reviewNote: null, reviewedBy: null, reviewedAt: null, appliedAt: at(20 - n * 3), updatedAt: at(10 - n), ...extra,
});
const NOK: AffiliateProfile = profile(1, 'Nok Reviews', 'APPROVED', { userId: MOCK_USERS.affiliate.id, reviewedBy: MOCK_USERS.admin.id, reviewedAt: at(15) });

const APPLICANT: AffiliateProfile = profile(2, 'New Creator', 'PENDING', { userId: MOCK_USERS.applicant.id, channelType: 'YOUTUBE', channelUrl: 'https://www.youtube.com/@newcreator', appliedAt: at(0, 8) });

const ADMIN_AFFILIATES: AffiliateListItem[] = [
  { ...APPLICANT, email: 'pending@demo.test', userName: 'New Creator' },
  { ...profile(3, 'Mint Picks', 'PENDING', { channelType: 'INSTAGRAM', channelUrl: 'https://instagram.com/mintpicks', appliedAt: at(1) }), email: 'mint@example.com', userName: 'Mint' },
  { ...NOK, email: MOCK_USERS.affiliate.email, userName: MOCK_USERS.affiliate.name },
  { ...profile(4, 'Ploy Daily', 'SUSPENDED', { reviewNote: 'Posted misleading prices', reviewedBy: MOCK_USERS.admin.id, reviewedAt: at(4) }), email: 'ploy@example.com', userName: 'Ploy' },
  { ...profile(5, 'Deal Hunter', 'REJECTED', { channelType: 'WEBSITE', channelUrl: 'https://dealhunter.example.com', reviewNote: 'Channel link does not work', reviewedBy: MOCK_USERS.admin.id, reviewedAt: at(7) }), email: 'deals@example.com', userName: 'Deal Hunter' },
];

const LINKS: AffiliateLink[] = [
  { id: uuid(6, 1), code: 'NOKDEMO1', affiliateUserId: NOK.userId, productId: PRODUCTS[0].id, createdAt: at(14), productName: PRODUCTS[0].name, productPrice: PRODUCTS[0].price, clicks: 214, orders: 11, earned: 49_500 },
  { id: uuid(6, 2), code: 'NOK7KQ2P', affiliateUserId: NOK.userId, productId: PRODUCTS[4].id, createdAt: at(9), productName: PRODUCTS[4].name, productPrice: PRODUCTS[4].price, clicks: 96, orders: 5, earned: 19_350 },
  { id: uuid(6, 3), code: 'NOKM4NG0', affiliateUserId: NOK.userId, productId: PRODUCTS[3].id, createdAt: at(3), productName: PRODUCTS[3].name, productPrice: PRODUCTS[3].price, clicks: 32, orders: 2, earned: 2_500 },
];

/** Only items in the campaign earn commission, at its rate for each product. */
const commission = (n: number, o: Order, status: Commission['status'], from: Campaign, extra: Partial<Commission> = {}): Commission => {
  const rates = ratesOf(from);
  const items = o.items.flatMap((i) => {
    const rate = rates.get(i.productId);
    const baseAmount = i.unitPrice * i.quantity;
    return rate ? [{ productId: i.productId, productName: i.name, categoryId: i.categoryId, baseAmount, rateBps: rate.rateBps, amount: Math.floor((baseAmount * rate.rateBps) / 10_000), campaignId: rate.campaignId }] : [];
  });
  return {
    id: uuid(7, n), orderId: o.id, affiliateUserId: NOK.userId, affiliateName: NOK.displayName, linkId: LINKS[0].id, buyerId: o.buyerId, sellerId: o.sellerId,
    orderStatus: o.status, orderTotal: o.total, amount: items.reduce((s, i) => s + i.amount, 0), status, items,
    reviewNote: null, reviewedBy: null, reviewedAt: null, payoutId: null, createdAt: o.createdAt, updatedAt: o.updatedAt, ...extra,
  };
};
const PAYOUTS: Payout[] = [
  { id: uuid(8, 1), affiliateUserId: NOK.userId, affiliateName: NOK.displayName, amount: 27_000, commissionCount: 4, reference: 'KB-20261201-0042', paidBy: MOCK_USERS.admin.id, createdAt: at(14, 15) },
  { id: uuid(8, 2), affiliateUserId: NOK.userId, affiliateName: NOK.displayName, amount: 15_000, commissionCount: 2, reference: 'KB-20261208-0117', paidBy: MOCK_USERS.admin.id, createdAt: at(7, 15) },
];
const COMMISSIONS: Commission[] = [
  commission(1, BUYER_ORDERS[0], 'PENDING', CAMPAIGNS[0]),
  commission(2, BUYER_ORDERS[2], 'PENDING', CAMPAIGNS[0]),
  commission(3, order(7, OTHER_BUYER, 'COMPLETED', [[1, 2]], 5, 'NOKDEMO1'), 'APPROVED', CAMPAIGNS[0], { reviewedBy: MOCK_USERS.admin.id, reviewedAt: at(3) }),
  commission(4, order(8, OTHER_BUYER, 'COMPLETED', [[5, 1]], 33, 'NOK7KQ2P'), 'PAID', CAMPAIGNS[2], { reviewedBy: MOCK_USERS.admin.id, reviewedAt: at(9), payoutId: PAYOUTS[1].id }),
  commission(5, BUYER_ORDERS[3], 'REJECTED', CAMPAIGNS[2], { reviewNote: 'Order cancelled', reviewedAt: at(8) }),
];
const SUMMARY: AffiliateSummary = { clicks: 342, orders: 18, pendingAmount: 13_500, approvedAmount: 9_000, paidAmount: 42_000, rejectedAmount: 7_500 };
const BALANCES: PayableBalance[] = [
  { affiliateUserId: NOK.userId, displayName: NOK.displayName, bankName: NOK.bankName, bankAccountNo: NOK.bankAccountNo, bankAccountName: NOK.bankAccountName, amount: 9_000, commissionCount: 1 },
  { affiliateUserId: uuid(5, 3), displayName: 'Mint Picks', bankName: 'SCB', bankAccountNo: '1112223334', bankAccountName: 'Mint', amount: 15_600, commissionCount: 3 },
];

// ---------- router ----------
const withStatus = <T extends { status: string }>(rows: T[], q: URLSearchParams) => (q.get('status') ? rows.filter((r) => r.status === q.get('status')) : rows);

function route(account: DemoAccount | 'guest', method: string, path: string): unknown {
  const [p, qs] = path.split('?');
  const q = new URLSearchParams(qs);
  if (method !== 'GET') throw new ApiError(400, 'This is a preview: changes are not saved.', 'preview_read_only');

  if (p === '/categories') return CATEGORIES;
  if (p === '/products') {
    // Same as the API: q matches the product name or the shop name.
    const text = (q.get('q') ?? '').toLowerCase();
    return PRODUCTS.filter((x) => x.active
      && (!q.get('categoryId') || x.categoryId === q.get('categoryId'))
      && (!q.get('sellerId') || x.sellerId === q.get('sellerId'))
      && (x.name.toLowerCase().includes(text) || (x.sellerName ?? '').toLowerCase().includes(text)));
  }
  if (p === '/shops') {
    // Same as the API: shops whose name contains q; an empty q finds none.
    const text = (q.get('q') ?? '').trim().toLowerCase();
    if (!text) return [];
    return Object.entries(SHOP_NAMES)
      .filter(([, name]) => name.toLowerCase().includes(text))
      .sort(([, a], [, b]) => a.localeCompare(b))
      .map(([id, name]) => ({ id, name, joinedAt: '2026-01-05T00:00:00.000Z', products: PRODUCTS.filter((x) => x.sellerId === id && x.active).length, sold: 0 }));
  }
  const shopMatch = p.match(/^\/shops\/([^/]+)$/);
  if (shopMatch && SHOP_NAMES[shopMatch[1]]) {
    const list = PRODUCTS.filter((x) => x.sellerId === shopMatch[1] && x.active).map((x) => ({ ...x, sold: 0 }));
    return { shop: { id: shopMatch[1], name: SHOP_NAMES[shopMatch[1]], joinedAt: '2026-01-05T00:00:00.000Z' }, stats: { products: list.length, sold: 0 }, products: list };
  }
  const productMatch = p.match(/^\/products\/([^/]+)$/);
  if (productMatch) return PRODUCTS.find((x) => x.id === productMatch[1]) ?? PRODUCTS[1];
  if (p === '/orders/mine') return account === 'buyer' ? BUYER_ORDERS : [];
  if (p === '/seller/products') return PRODUCTS.filter((x) => x.sellerId === MOCK_USERS.seller.id);
  if (p === '/seller/orders') return SELLER_ORDERS;
  if (p === '/affiliate/me') return { profile: account === 'affiliate' ? NOK : account === 'applicant' ? APPLICANT : null };
  if (p === '/affiliate/me/summary') return SUMMARY;
  if (p === '/affiliate/me/links') return LINKS;
  if (p === '/affiliate/me/commissions') return withStatus(COMMISSIONS, q);
  if (p === '/affiliate/me/payouts') return PAYOUTS;
  if (p === '/admin/affiliates') return withStatus(ADMIN_AFFILIATES, q);
  if (p === '/admin/commissions') return withStatus(COMMISSIONS, q);
  if (p === '/admin/gp-rates') return GP_RATES;
  if (p === '/admin/fee-settings') return FEE_SETTINGS;
  if (p === '/seller/campaigns') return CAMPAIGNS;
  if (p === '/seller/affiliate-commissions') return COMMISSIONS.filter((c) => c.sellerId === MOCK_USERS.seller.id);
  if (p === '/affiliate/offers') return OFFERS;
  if (p === '/admin/payouts/balances') return BALANCES;
  if (p === '/admin/payouts') return PAYOUTS;
  throw new ApiError(404, `No preview data for ${p}`);
}

/** Same contract as api(): resolves with a fresh copy of the mock data, or rejects with ApiError. */
export async function mockApi<T>(account: DemoAccount | 'guest', path: string, opts: { method?: string; body?: unknown }): Promise<T> {
  const method = opts.method ?? (opts.body === undefined ? 'GET' : 'POST');
  return structuredClone(route(account, method, path)) as T;
}
