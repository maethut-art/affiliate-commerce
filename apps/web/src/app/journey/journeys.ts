/**
 * The platform's user journeys, step by step, for the /journey page.
 * `files` are repo-relative path prefixes: when one of them has uncommitted changes, the step is
 * marked as changed. Add a step here when you add a page.
 */

export const DEMO_ACCOUNTS = {
  buyer: { email: 'buyer@demo.test', label: 'Buyer' },
  seller: { email: 'seller@demo.test', label: 'Seller' },
  affiliate: { email: 'affiliate@demo.test', label: 'Affiliate' },
  admin: { email: 'admin@demo.test', label: 'Admin' },
} as const;
export type DemoAccount = keyof typeof DEMO_ACCOUNTS;

export interface JourneyStep {
  title: string;
  body: string;
  /** Page shown in the live preview. `{productId}` is replaced with a real product. */
  path: string;
  /** Account the page needs. Omit for pages anyone can see. */
  as?: DemoAccount;
  files: string[];
}

export interface Journey {
  id: 'shopper' | 'seller' | 'affiliate' | 'admin';
  label: string;
  who: string;
  image: string;
  steps: JourneyStep[];
}

const WEB = 'apps/web/src/';
const API = 'apps/api/src/modules/';

/** Used by every page: a change here can affect all journeys. */
export const SHARED_FILES = [
  `${WEB}components/ui.tsx`,
  `${WEB}components/nav.tsx`,
  `${WEB}components/footer.tsx`,
  `${WEB}components/providers.tsx`,
  `${WEB}components/require-role.tsx`,
  `${WEB}components/sub-nav.tsx`,
  `${WEB}app/layout.tsx`,
  `${WEB}app/globals.css`,
  `${WEB}lib/`,
  `${WEB}hooks/`,
  `${WEB}stores/auth.ts`,
  'apps/api/src/common/',
  'apps/api/src/database/',
];

export const JOURNEYS: Journey[] = [
  {
    id: 'shopper',
    label: 'Shopper',
    who: 'Finds something nice, buys it, and confirms it arrived.',
    image: '/illustrations/buyer.jpg',
    steps: [
      {
        title: 'Browse the shop',
        body: 'Search and filter products by category on the home page.',
        path: '/',
        files: [`${WEB}app/page.tsx`, `${WEB}app/catalog.tsx`, `${WEB}components/product-card.tsx`, `${API}products/`, `${API}categories/`],
      },
      {
        title: 'Look at a product',
        body: 'Photo, price, stock and description. Add it to the bag.',
        path: '/products/{productId}',
        files: [`${WEB}app/products/`, `${API}products/`],
      },
      {
        title: 'Sign up',
        body: 'Create an account (or log in) before paying.',
        path: '/register',
        files: [`${WEB}app/register/`, `${WEB}app/login/`, `${WEB}components/auth-form.tsx`, `${API}auth/`, `${API}users/`],
      },
      {
        title: 'Check out',
        body: 'Review the bag and pay. One order is made per seller.',
        path: '/cart',
        as: 'buyer',
        files: [`${WEB}app/cart/`, `${WEB}app/orders/placed/`, `${WEB}stores/cart.ts`, `${API}orders/`],
      },
      {
        title: 'Track and confirm',
        body: 'Follow the order and press “I got it!” when it arrives.',
        path: '/orders',
        as: 'buyer',
        files: [`${WEB}app/orders/page.tsx`, `${WEB}components/order-card.tsx`, `${API}orders/`],
      },
    ],
  },
  {
    id: 'seller',
    label: 'Seller',
    who: 'Opens a shop, adds products and ships orders.',
    image: '/illustrations/seller.jpg',
    steps: [
      {
        title: 'Open a shop',
        body: 'Sign up and choose “I want to sell”.',
        path: '/register',
        files: [`${WEB}app/register/`, `${WEB}components/auth-form.tsx`, `${API}auth/`],
      },
      {
        title: 'Add products',
        body: 'Upload a photo, set price and stock, publish or hide.',
        path: '/seller/products',
        as: 'seller',
        files: [`${WEB}app/seller/products/`, `${WEB}app/seller/layout.tsx`, `${WEB}components/image-drop.tsx`, `${API}products/`],
      },
      {
        title: 'Ship orders',
        body: 'Mark paid orders as shipped, or cancel them.',
        path: '/seller/orders',
        as: 'seller',
        files: [`${WEB}app/seller/orders/`, `${WEB}components/order-card.tsx`, `${API}orders/`],
      },
    ],
  },
  {
    id: 'affiliate',
    label: 'Affiliate',
    who: 'Shares product links and earns a commission on each order.',
    image: '/illustrations/affiliate.jpg',
    steps: [
      {
        title: 'Join the program',
        body: 'Any buyer or seller applies with a channel and a bank account.',
        path: '/affiliate',
        as: 'buyer',
        files: [`${WEB}app/affiliate/`, `${API}affiliates/`],
      },
      {
        title: 'Create and share links',
        body: 'Once approved, get a link for any product and post it.',
        path: '/affiliate',
        as: 'affiliate',
        files: [`${WEB}app/affiliate/`, `${API}affiliates/`],
      },
      {
        title: 'A friend buys through the link',
        body: 'The ?ref= code is kept until checkout, and the order earns a commission.',
        path: '/products/{productId}',
        files: [`${WEB}app/products/`, `${WEB}stores/referral.ts`, `${API}affiliates/`, `${API}commissions/order-events.listener.ts`, `${API}commissions/commissions.`],
      },
      {
        title: 'Get paid',
        body: 'Earnings move from waiting → approved → paid.',
        path: '/affiliate',
        as: 'affiliate',
        files: [`${WEB}app/affiliate/`, `${WEB}components/commission-table.tsx`, `${API}commissions/`],
      },
    ],
  },
  {
    id: 'admin',
    label: 'Admin',
    who: 'Approves affiliates and commissions, sets rates and pays out.',
    image: '/illustrations/admin.jpg',
    steps: [
      {
        title: 'See what needs attention',
        body: 'Applications and commissions waiting for a decision.',
        path: '/admin',
        as: 'admin',
        files: [`${WEB}app/admin/page.tsx`, `${WEB}app/admin/layout.tsx`],
      },
      {
        title: 'Review affiliates',
        body: 'Approve, reject, suspend or reinstate.',
        path: '/admin/affiliates',
        as: 'admin',
        files: [`${WEB}app/admin/affiliates/`, `${WEB}components/note-action.tsx`, `${API}affiliates/`],
      },
      {
        title: 'Approve commissions',
        body: 'Only after the buyer confirms the order arrived.',
        path: '/admin/commissions',
        as: 'admin',
        files: [`${WEB}app/admin/commissions/`, `${WEB}components/commission-table.tsx`, `${API}commissions/commissions.`, `${API}commissions/admin-commissions`],
      },
      {
        title: 'Set commission rates',
        body: 'A default rate and optional rates per category.',
        path: '/admin/rates',
        as: 'admin',
        files: [`${WEB}app/admin/rates/`, `${API}commissions/commission-rate`, `${API}commissions/admin-commission-rates`],
      },
      {
        title: 'Pay affiliates',
        body: 'Record the bank transfer; approved commissions become paid.',
        path: '/admin/payouts',
        as: 'admin',
        files: [`${WEB}app/admin/payouts/`, `${API}commissions/payout`, `${API}commissions/admin-payouts`],
      },
    ],
  },
];

/** Response of GET /journey/changes (app/journey/changes/route.ts). */
export type ChangeStatus = 'modified' | 'added' | 'deleted' | 'renamed' | 'untracked';
export interface ChangedFile { path: string; status: ChangeStatus; modifiedAt: number | null }
export interface RecentCommit { hash: string; subject: string; when: string; files: string[] }
export interface CodeChanges { branch: string; now: number; files: ChangedFile[]; commits: RecentCommit[] }

export const touches = (changedPath: string, prefixes: string[]) => prefixes.some((p) => changedPath.startsWith(p));
