/**
 * The platform's user journeys, step by step, for the /journey page.
 * `files` are repo-relative path prefixes: when one of them has uncommitted changes, the step is
 * marked as changed. Add a step here when you add a page.
 */

import type { DemoAccount } from '@/lib/preview';

export interface JourneyStep {
  title: string;
  body: string;
  /** What the person does on this page. */
  does: string[];
  /** What the platform does as a result. */
  then: string;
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
  /** What this role is responsible for on the platform. */
  duties: string[];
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
    duties: [
      'Choose products and pay for them at checkout',
      'Cancel an order only while it has not shipped yet',
      'Confirm delivery with “I got it!” when the parcel arrives — this completes the order and lets the affiliate get paid',
    ],
    image: '/illustrations/buyer.jpg',
    steps: [
      {
        title: 'Browse the shop',
        body: 'Search and filter products by category on the home page.',
        does: ['Search by name', 'Filter by category', 'Open a product'],
        then: 'Only live products are listed; sold-out items are marked.',
        path: '/',
        files: [`${WEB}app/page.tsx`, `${WEB}app/catalog.tsx`, `${WEB}components/product-card.tsx`, `${API}products/`, `${API}categories/`],
      },
      {
        title: 'Look at a product',
        body: 'Photo, price, stock and description. Add it to the bag.',
        does: ['Pick a quantity', 'Add to bag'],
        then: 'The bag is kept in this browser. Arriving with ?ref=CODE remembers the affiliate for 30 days.',
        path: '/products/{productId}',
        files: [`${WEB}app/products/`, `${API}products/`],
      },
      {
        title: 'Sign up',
        body: 'Create an account (or log in) before paying.',
        does: ['Enter name, email and a password that is not like the name or email', 'Choose “I want to shop”'],
        then: 'The account is created and the buyer is logged in. Each email can register only once.',
        path: '/register',
        files: [`${WEB}app/register/`, `${WEB}app/login/`, `${WEB}components/auth-form.tsx`, `${API}auth/`, `${API}users/`],
      },
      {
        title: 'Check out',
        body: 'Review the bag and pay. One order is made per seller.',
        does: ['Check the quantities', 'Place the order'],
        then: 'Payment is taken and one Paid order per seller is created. Stock goes down. If an affiliate referred the buyer, a commission starts as Pending.',
        path: '/cart',
        as: 'buyer',
        files: [`${WEB}app/cart/`, `${WEB}app/orders/placed/`, `${WEB}stores/cart.ts`, `${API}orders/`],
      },
      {
        title: 'Track and confirm',
        body: 'Follow the order and press “I got it!” when it arrives.',
        does: ['Cancel while the order is Paid', 'Press “I got it!” once it is On the way'],
        then: 'Confirming completes the order so the admin can approve the commission. Cancelling rejects it automatically.',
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
    duties: [
      'Keep products accurate: name (unique in the shop), photo, price and stock',
      'Hide products that should not be sold for now',
      'Ship paid orders promptly, or cancel the ones that cannot be filled',
      'Commission is paid by the platform, never taken from the seller',
    ],
    image: '/illustrations/seller.jpg',
    steps: [
      {
        title: 'Open a shop',
        body: 'Sign up and choose “I want to sell”.',
        does: ['Sign up and choose “I want to sell”'],
        then: 'A seller account is created with its own shop and Seller center.',
        path: '/register',
        files: [`${WEB}app/register/`, `${WEB}components/auth-form.tsx`, `${API}auth/`],
      },
      {
        title: 'Add products',
        body: 'Upload a photo, set price and stock, publish or hide.',
        does: ['Add or edit a product with photo, price and stock', 'Publish or hide it'],
        then: 'Live products appear in the shop straight away. Hidden ones stay in the seller’s list only.',
        path: '/seller/products',
        as: 'seller',
        files: [`${WEB}app/seller/products/`, `${WEB}app/seller/layout.tsx`, `${WEB}components/image-drop.tsx`, `${API}products/`],
      },
      {
        title: 'Ship orders',
        body: 'Mark paid orders as shipped, or cancel them.',
        does: ['Mark a paid order as shipped', 'Or cancel it'],
        then: 'Shipped orders show as On the way to the buyer. Cancelling refunds the buyer and rejects any commission.',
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
    duties: [
      'Apply with a real channel and a bank account only they use',
      'Share honest product links; buying through their own link earns nothing',
      'Stay in good standing: a suspended affiliate’s links stop earning',
    ],
    image: '/illustrations/affiliate.jpg',
    steps: [
      {
        title: 'Join the program',
        body: 'Any buyer or seller applies with a channel and a bank account.',
        does: ['Fill in display name, channel link and followers', 'Add the payout bank account'],
        then: 'The application waits as Pending for admin review. A bank account can belong to only one affiliate.',
        path: '/affiliate',
        as: 'buyer',
        files: [`${WEB}app/affiliate/`, `${API}affiliates/`],
      },
      {
        title: 'Create and share links',
        body: 'Once approved, get a link for any product and post it.',
        does: ['Search a product', 'Get the link (copied automatically)', 'Post it anywhere'],
        then: 'Each product gets one personal code. Opening the link counts a click.',
        path: '/affiliate',
        as: 'affiliate',
        files: [`${WEB}app/affiliate/`, `${API}affiliates/`],
      },
      {
        title: 'A friend buys through the link',
        body: 'The ?ref= code is kept until checkout, and the order earns a commission.',
        does: ['The friend opens the link and checks out'],
        then: 'The order earns a commission per item at its category rate, starting as Pending. Self-referrals and suspended affiliates earn nothing.',
        path: '/products/{productId}',
        files: [`${WEB}app/products/`, `${WEB}stores/referral.ts`, `${API}affiliates/`, `${API}commissions/order-events.listener.ts`, `${API}commissions/commissions.`],
      },
      {
        title: 'Get paid',
        body: 'Earnings move from waiting → approved → paid.',
        does: ['Follow earnings: Waiting, Approved, Paid', 'See each payout with its bank reference'],
        then: 'After the buyer confirms and the admin approves, the money goes out in the next payout.',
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
    duties: [
      'Review affiliate applications: approve, or reject with a reason',
      'Suspend affiliates who break the rules, and reinstate them later',
      'Approve a commission only after the buyer confirmed delivery',
      'Set commission rates (0–50%) and record every bank transfer as a payout',
    ],
    image: '/illustrations/admin.jpg',
    steps: [
      {
        title: 'See what needs attention',
        body: 'Applications and commissions waiting for a decision.',
        does: ['Check the counters', 'Jump to the queue that needs work'],
        then: 'Shows new applications, commissions ready to approve and affiliates waiting to be paid.',
        path: '/admin',
        as: 'admin',
        files: [`${WEB}app/admin/page.tsx`, `${WEB}app/admin/layout.tsx`],
      },
      {
        title: 'Review affiliates',
        body: 'Approve, reject, suspend or reinstate.',
        does: ['Approve, or reject with a reason', 'Suspend or reinstate'],
        then: 'Approved affiliates can create links. The person sees the reason when rejected or suspended.',
        path: '/admin/affiliates',
        as: 'admin',
        files: [`${WEB}app/admin/affiliates/`, `${WEB}components/note-action.tsx`, `${API}affiliates/`],
      },
      {
        title: 'Approve commissions',
        body: 'Only after the buyer confirms the order arrived.',
        does: ['Approve commissions of completed orders', 'Reject with a reason'],
        then: 'Approved commissions join the affiliate’s payable balance. Approval is blocked until the order is Completed.',
        path: '/admin/commissions',
        as: 'admin',
        files: [`${WEB}app/admin/commissions/`, `${WEB}components/commission-table.tsx`, `${API}commissions/commissions.`, `${API}commissions/admin-commissions`],
      },
      {
        title: 'Set commission rates',
        body: 'A default rate and optional rates per category.',
        does: ['Set the default rate', 'Override a category, or go back to the default'],
        then: 'New orders use the new rates; existing commissions keep theirs.',
        path: '/admin/rates',
        as: 'admin',
        files: [`${WEB}app/admin/rates/`, `${API}commissions/commission-rate`, `${API}commissions/admin-commission-rates`],
      },
      {
        title: 'Pay affiliates',
        body: 'Record the bank transfer; approved commissions become paid.',
        does: ['Transfer the money in the bank', 'Record it with the transfer reference'],
        then: 'All approved commissions of that affiliate become Paid. A reference can be used only once.',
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
