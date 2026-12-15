/**
 * One order from start to finish, across every role, for the /process page.
 * `as` is the account whose screen is previewed (mock data, see lib/preview-mock.ts).
 */
import type { DemoAccount } from '@/lib/preview';
import type { CommissionStatus, OrderStatus } from '@/lib/types';

export type Actor = 'buyer' | 'seller' | 'affiliate' | 'admin';

export interface ProcessStep {
  actor: Actor;
  title: string;
  /** What the person does. */
  action: string;
  /** What the platform does as a result. */
  result: string;
  /** Page shown in the preview. `{productId}` is replaced with a mock product. */
  path: string;
  as?: DemoAccount;
  /** Status of the order and of its commission after this step (undefined = not created yet). */
  order?: OrderStatus;
  commission?: CommissionStatus;
}

export const ACTORS: Record<Actor, { label: string; tone: 'brand' | 'teal' | 'sun' | 'gray'; dot: string }> = {
  buyer: { label: 'Buyer', tone: 'brand', dot: 'bg-brand' },
  seller: { label: 'Seller', tone: 'teal', dot: 'bg-teal' },
  affiliate: { label: 'Affiliate', tone: 'sun', dot: 'bg-sun' },
  admin: { label: 'Admin', tone: 'gray', dot: 'bg-ink' },
};

export const PROCESS: ProcessStep[] = [
  {
    actor: 'admin',
    title: 'Approve the affiliate',
    action: 'Reviews Nok’s application (channel, followers, bank account) and presses Approve.',
    result: 'Nok becomes an approved affiliate and can create product links.',
    path: '/admin/affiliates',
    as: 'admin',
  },
  {
    actor: 'affiliate',
    title: 'Create and share a link',
    action: 'Searches for a product, presses Get link (code NOKDEMO1) and posts it on TikTok.',
    result: 'Every time someone opens the link, a click is counted for Nok.',
    path: '/affiliate',
    as: 'affiliate',
  },
  {
    actor: 'buyer',
    title: 'Click the link and add to bag',
    action: 'Opens Nok’s link, looks at the product and presses Add to bag.',
    result: 'The ref code NOKDEMO1 is remembered in the browser for 30 days.',
    path: '/products/{productId}',
  },
  {
    actor: 'buyer',
    title: 'Place the order',
    action: 'Logs in, checks the bag and presses Place order.',
    result: 'Payment is taken, stock goes down and one order per seller is created. A commission for Nok is created at the category rate.',
    path: '/cart',
    as: 'buyer',
    order: 'PAID',
    commission: 'PENDING',
  },
  {
    actor: 'seller',
    title: 'Mark as shipped',
    action: 'Packs the parcel and presses Mark shipped in Seller center → Orders.',
    result: 'The buyer sees the order as On the way.',
    path: '/seller/orders',
    as: 'seller',
    order: 'SHIPPED',
    commission: 'PENDING',
  },
  {
    actor: 'buyer',
    title: 'Confirm delivery',
    action: 'Receives the parcel and presses “I got it!” in My orders.',
    result: 'The order is completed, so the commission is ready for the admin to approve.',
    path: '/orders',
    as: 'buyer',
    order: 'COMPLETED',
    commission: 'PENDING',
  },
  {
    actor: 'admin',
    title: 'Approve the commission',
    action: 'Checks the completed order in Commissions and presses Approve.',
    result: 'The amount is added to Nok’s balance, ready to be paid.',
    path: '/admin/commissions',
    as: 'admin',
    order: 'COMPLETED',
    commission: 'APPROVED',
  },
  {
    actor: 'admin',
    title: 'Pay the affiliate',
    action: 'Transfers the money to Nok’s bank, then records it in Payouts with the transfer reference.',
    result: 'All of Nok’s approved commissions become Paid in one payout.',
    path: '/admin/payouts',
    as: 'admin',
    order: 'COMPLETED',
    commission: 'PAID',
  },
  {
    actor: 'affiliate',
    title: 'See the money arrive',
    action: 'Opens the affiliate dashboard and checks Earnings and Payouts.',
    result: 'The commission shows as Paid, with the payout and its bank reference.',
    path: '/affiliate',
    as: 'affiliate',
    order: 'COMPLETED',
    commission: 'PAID',
  },
];

/** Other ways the same process can go. */
export const BRANCHES: { actor: Actor; when: string; then: string }[] = [
  { actor: 'buyer', when: 'The buyer cancels before the order ships', then: 'Order → Cancelled and the buyer is refunded. The commission is rejected automatically.' },
  { actor: 'seller', when: 'The seller cancels a paid order', then: 'Same as above: order Cancelled, commission rejected automatically.' },
  { actor: 'admin', when: 'The admin rejects a commission', then: 'A reason is required, and the affiliate sees it in Earnings.' },
  { actor: 'admin', when: 'The admin suspends the affiliate', then: 'The affiliate’s links stop counting clicks and new orders earn nothing.' },
  { actor: 'buyer', when: 'The buyer uses their own affiliate link', then: 'No commission: self-referrals never earn.' },
];
