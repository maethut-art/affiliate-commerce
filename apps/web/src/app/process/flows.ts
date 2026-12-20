/**
 * The platform's processes, each from start to finish across every role, for the /process page.
 * `as` is the account whose screen is previewed (mock data, see lib/preview-mock.ts).
 */
import type { DemoAccount } from '@/lib/preview';

export type Actor = 'buyer' | 'seller' | 'affiliate' | 'admin';

/** A status shown as a coloured badge (any status StatusBadge knows), optionally relabelled, or plain text. */
export type StateValue = { status: string; label?: string } | string;
const s = (status: string, label?: string): StateValue => ({ status, label });
const LIVE = s('APPROVED', 'Live');
const ACTIVE = s('APPROVED', 'Active');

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
  /** The flow's trackers after this step; a missing one shows as "not yet". */
  state?: Record<string, StateValue>;
}

export interface Flow {
  id: string;
  label: string;
  title: string;
  summary: string;
  /** Names of the things whose status the flow follows, e.g. Order and Commission. */
  trackers: string[];
  steps: ProcessStep[];
  /** Other ways the flow can go. */
  branches: { actor: Actor; when: string; then: string }[];
}

export const ACTORS: Record<Actor, { label: string; tone: 'brand' | 'teal' | 'sun' | 'gray'; dot: string }> = {
  buyer: { label: 'Buyer', tone: 'brand', dot: 'bg-brand' },
  seller: { label: 'Seller', tone: 'teal', dot: 'bg-teal' },
  affiliate: { label: 'Affiliate', tone: 'sun', dot: 'bg-sun' },
  admin: { label: 'Admin', tone: 'gray', dot: 'bg-ink' },
};

export const FLOWS: Flow[] = [
  {
    id: 'order',
    label: 'Normal order',
    title: 'A normal order, without an affiliate',
    summary: 'A shopper finds a product, pays for it, the seller ships it and the shopper confirms it arrived. No affiliate link is involved, so no commission is created; the platform keeps its fees (GP, transaction fee, order fee and VAT) and the seller gets the rest.',
    trackers: ['Order', 'Stock'],
    steps: [
      {
        actor: 'buyer',
        title: 'Find a product',
        action: 'Searches by product or shop name, or picks a category, on the home page. Shops whose name matches show first, above the products; opens a product or a shop.',
        result: 'The product page shows the photo, price, how many are in stock, and Add to bag. “Sold by … · Visit shop” opens the seller’s shop page with everything they sell and how many of each have sold.',
        path: '/',
        state: { Stock: '80' },
      },
      {
        actor: 'buyer',
        title: 'Add to bag',
        action: 'Chooses a quantity and presses Add to bag. Can keep shopping from other sellers.',
        result: 'The bag is kept in this browser. Nothing is reserved yet.',
        path: '/products/{productId}',
        state: { Stock: '80' },
      },
      {
        actor: 'buyer',
        title: 'Place the order',
        action: 'Logs in if needed (“Log in to check out”), checks the bag and presses Place order.',
        result: 'Payment is taken and one order per seller is created. Stock goes down straight away, so two people can’t buy the last item. The platform’s fees are fixed on the order: GP per item by category, a transaction fee on the total, a flat fee per order, and VAT on those. No ref code, so no commission.',
        path: '/cart',
        as: 'buyer',
        state: { Order: s('PAID'), Stock: '79' },
      },
      {
        actor: 'seller',
        title: 'Mark as shipped',
        action: 'Packs the parcel and presses Mark shipped in Seller center → Orders.',
        result: 'The buyer sees the order as On the way. It can no longer be cancelled. The order shows each platform fee and what the seller receives.',
        path: '/seller/orders',
        as: 'seller',
        state: { Order: s('SHIPPED'), Stock: '79' },
      },
      {
        actor: 'buyer',
        title: 'Confirm delivery',
        action: 'Receives the parcel and presses “I got it!” in My orders.',
        result: 'The order is completed and moves to the Done tab for both buyer and seller.',
        path: '/orders',
        as: 'buyer',
        state: { Order: s('COMPLETED'), Stock: '79' },
      },
    ],
    branches: [
      { actor: 'buyer', when: 'The buyer cancels before it ships', then: 'Order → Cancelled, the buyer is refunded and the items go back into stock.' },
      { actor: 'seller', when: 'The seller can’t fill the order', then: 'The seller cancels it while it is Paid: same result, refund and stock back.' },
      { actor: 'buyer', when: 'Someone else bought the last item first', then: 'Checkout stops with “… just sold out” and nothing is charged.' },
      { actor: 'buyer', when: 'The bag has items from two sellers', then: 'Two separate orders are created, each shipped and confirmed on its own.' },
    ],
  },
  {
    id: 'affiliate-order',
    label: 'Order with affiliate link',
    title: 'From an affiliate link to a paid commission',
    summary: 'One order from start to finish: the affiliate shares a link to a product in the seller’s campaign, the buyer orders, the seller ships, and the admin approves and pays the commission the seller set.',
    trackers: ['Order', 'Commission'],
    steps: [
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
    action: 'Picks a product under Top commissions (Face Serum earns 12% in the shop’s Year-end Sale), presses Get link (code NOKDEMO1) and posts it on TikTok.',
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
    result: 'Payment is taken, stock goes down and one order per seller is created. A commission for Nok is created at the seller’s campaign rate for each campaign product in the order. The platform’s fees are charged as usual.',
    path: '/cart',
    as: 'buyer',
    state: { Order: s('PAID'), Commission: s('PENDING') },
  },
  {
    actor: 'seller',
    title: 'Mark as shipped',
    action: 'Packs the parcel and presses Mark shipped in Seller center → Orders.',
    result: 'The buyer sees the order as On the way. The seller sees the platform fees, Nok’s commission and what they receive.',
    path: '/seller/orders',
    as: 'seller',
    state: { Order: s('SHIPPED'), Commission: s('PENDING') },
  },
  {
    actor: 'buyer',
    title: 'Confirm delivery',
    action: 'Receives the parcel and presses “I got it!” in My orders.',
    result: 'The order is completed, so the commission is ready for the admin to approve.',
    path: '/orders',
    as: 'buyer',
    state: { Order: s('COMPLETED'), Commission: s('PENDING') },
  },
  {
    actor: 'admin',
    title: 'Approve the commission',
    action: 'Checks the completed order in Commissions and presses Approve.',
    result: 'The amount is added to Nok’s balance, ready to be paid.',
    path: '/admin/commissions',
    as: 'admin',
    state: { Order: s('COMPLETED'), Commission: s('APPROVED') },
  },
  {
    actor: 'admin',
    title: 'Pay the affiliate',
    action: 'Transfers the money to Nok’s bank, then records it in Payouts with the transfer reference.',
    result: 'All of Nok’s approved commissions become Paid in one payout.',
    path: '/admin/payouts',
    as: 'admin',
    state: { Order: s('COMPLETED'), Commission: s('PAID') },
  },
  {
    actor: 'affiliate',
    title: 'See the money arrive',
    action: 'Opens the affiliate dashboard and checks Earnings and Payouts.',
    result: 'The commission shows as Paid, with the payout and its bank reference.',
    path: '/affiliate',
    as: 'affiliate',
    state: { Order: s('COMPLETED'), Commission: s('PAID') },
  },
],
    branches: [
  { actor: 'buyer', when: 'The buyer cancels before the order ships', then: 'Order → Cancelled and the buyer is refunded. The commission is rejected automatically.' },
  { actor: 'seller', when: 'The seller cancels a paid order', then: 'Same as above: order Cancelled, commission rejected automatically.' },
  { actor: 'admin', when: 'The admin rejects a commission', then: 'A reason is required, and the affiliate sees it in Earnings.' },
  { actor: 'admin', when: 'The admin suspends the affiliate', then: 'The affiliate’s links stop counting clicks and new orders earn nothing.' },
  { actor: 'buyer', when: 'The buyer uses their own affiliate link', then: 'No commission: self-referrals never earn.' },
  { actor: 'seller', when: 'No product in the order is in a running campaign', then: 'No commission is created; the order is like a normal one.' },
],
  },
  {
    id: 'campaign',
    label: 'Affiliate campaign',
    title: 'A seller pays creators to promote products',
    summary: 'The seller opens a campaign with dates, picks products and sets the commission on each. Affiliates see the rate, share links, and earn it on orders while the campaign runs. The seller pays the commission; the platform’s fees are separate.',
    trackers: ['Campaign', 'Commission'],
    steps: [
      {
        actor: 'seller',
        title: 'Open Affiliate campaigns',
        action: 'Goes to Seller center → Affiliate campaigns.',
        result: 'Sees running, scheduled and ended campaigns, and how much commission is owed to affiliates.',
        path: '/seller/campaigns',
        as: 'seller',
      },
      {
        actor: 'seller',
        title: 'Create a campaign',
        action: 'Presses + New campaign, names it, picks when it starts and ends, ticks products and sets a commission on each (e.g. Power Bank 10%).',
        result: 'Checked: a name, an end after the start and in the future, 1–50% per product, only the seller’s own products, and no product in two campaigns at the same time.',
        path: '/seller/campaigns?preview_open=new-campaign',
        as: 'seller',
        state: { Campaign: s('RUNNING') },
      },
      {
        actor: 'affiliate',
        title: 'See the commission and share',
        action: 'Finds the product under Top commissions with “Earn 10%”, presses Get link and posts it.',
        result: 'Search results and My links show what each product pays right now, or “No commission now”.',
        path: '/affiliate',
        as: 'affiliate',
        state: { Campaign: s('RUNNING') },
      },
      {
        actor: 'buyer',
        title: 'Order through the link',
        action: 'Opens the affiliate’s link and places the order.',
        result: 'A commission is created at the campaign’s rate for each campaign product in the order; other items earn nothing. The rate is kept with the commission, so later changes don’t affect it.',
        path: '/cart',
        as: 'buyer',
        state: { Campaign: s('RUNNING'), Commission: s('PENDING') },
      },
      {
        actor: 'seller',
        title: 'See the cost on the order',
        action: 'Opens Orders.',
        result: 'Each order shows the platform fees (GP, transaction fee, order fee, VAT), the affiliate commission and what the seller receives.',
        path: '/seller/orders',
        as: 'seller',
        state: { Campaign: s('RUNNING'), Commission: s('PENDING') },
      },
      {
        actor: 'seller',
        title: 'End the campaign',
        action: 'Presses End now (or Call off for one that hasn’t started).',
        result: 'Orders from now on earn no commission. Commissions on earlier orders still go on to approval and payout.',
        path: '/seller/campaigns',
        as: 'seller',
        state: { Campaign: s('ENDED'), Commission: s('PENDING') },
      },
    ],
    branches: [
      { actor: 'seller', when: 'A product is already in another campaign for those dates', then: 'Saving is refused: “Power Bank is already in Year-end Sale for some of these dates”.' },
      { actor: 'seller', when: 'The seller edits a running campaign', then: 'New rates apply to new orders only; earlier commissions keep the rate from when the order was placed.' },
      { actor: 'buyer', when: 'The order is cancelled', then: 'The commission is rejected automatically, so the seller pays nothing.' },
      { actor: 'admin', when: 'The admin changes platform fees', then: 'GP per category, the transaction fee, the fee per order and VAT are set in Admin → Fees, separate from affiliate commission. Changes apply to new orders only.' },
    ],
  },
  {
    id: 'affiliate',
    label: 'Become an affiliate',
    title: 'Enrolling in the affiliate program',
    summary: 'A buyer or seller applies with their channel and bank account, the admin reviews it, and once approved they can create links.',
    trackers: ['Application', 'Links'],
    steps: [
      {
        actor: 'buyer',
        title: 'Find the program',
        action: 'Opens “Earn with links” in the menu and presses Apply now.',
        result: 'The two-step application form opens: Your channel, then Payout bank.',
        path: '/affiliate',
        as: 'buyer',
      },
      {
        actor: 'buyer',
        title: 'Send the application',
        action: 'Enters display name, main channel, channel link and followers; then bank, account number and account name; presses Send application.',
        result: 'Checked first: every field filled in, link starts with https://, account number has 10–15 digits and isn’t used by another affiliate. Saved as Pending.',
        path: '/affiliate?preview_open=apply',
        as: 'buyer',
        state: { Application: s('PENDING') },
      },
      {
        actor: 'buyer',
        title: 'Wait for review',
        action: 'Sees “Almost there!” with the review timeline, and can browse products to plan links.',
        result: 'Links can’t be created yet. Review usually takes 1–2 days.',
        path: '/affiliate',
        as: 'applicant',
        state: { Application: s('PENDING') },
      },
      {
        actor: 'admin',
        title: 'Review the application',
        action: 'Checks the channel and bank details in Admin → Affiliates, then presses Approve (or Reject with a reason).',
        result: 'Approved: the person is now an affiliate. Rejected: they see the reason and can fix the details and apply again.',
        path: '/admin/affiliates',
        as: 'admin',
        state: { Application: s('APPROVED') },
      },
      {
        actor: 'affiliate',
        title: 'Create the first link',
        action: 'Searches a product and presses Get link; the link is copied and ready to post.',
        result: 'The affiliate dashboard opens with clicks, orders and earnings. Each product gets one personal code.',
        path: '/affiliate',
        as: 'affiliate',
        state: { Application: s('APPROVED'), Links: ACTIVE },
      },
    ],
    branches: [
      { actor: 'admin', when: 'The admin rejects the application', then: 'A reason is required. The person sees it and can send an updated application.' },
      { actor: 'admin', when: 'The admin suspends an affiliate', then: 'Their links stop counting clicks and new orders earn nothing, until the admin reinstates them.' },
      { actor: 'buyer', when: 'The bank account is already used by another affiliate', then: 'The application is refused with “This bank account is already used by another affiliate”.' },
      { actor: 'seller', when: 'A seller wants to earn with links', then: 'Sellers can apply too, but never earn on orders from their own shop.' },
      { actor: 'admin', when: 'An admin tries to apply', then: 'Not allowed: admins can’t be affiliates.' },
    ],
  },
  {
    id: 'buyer',
    label: 'Sign up as a buyer',
    title: 'Registering as a buyer',
    summary: 'A visitor browses as a guest, creates an account when they want to pay, and can then shop and earn with links.',
    trackers: ['Account'],
    steps: [
      {
        actor: 'buyer',
        title: 'Browse as a guest',
        action: 'Looks around the shop, searches and fills the bag without an account.',
        result: 'Everything works except checkout, which asks the visitor to log in.',
        path: '/',
      },
      {
        actor: 'buyer',
        title: 'Create an account',
        action: 'Chooses “I want to shop”, enters name, email and a password, and types the password again.',
        result: 'Checked: email valid and not registered yet; password at least 8 characters, not like the name or email, and both passwords match. The account is created and logged in.',
        path: '/register',
        state: { Account: ACTIVE },
      },
      {
        actor: 'buyer',
        title: 'Log in next time',
        action: 'Enters email and password on the Log in page.',
        result: 'Wrong details show “Invalid email or password”. After logging in, the buyer goes back to the page they came from.',
        path: '/login',
        state: { Account: ACTIVE },
      },
      {
        actor: 'buyer',
        title: 'Shop and check out',
        action: 'Places the order from the bag and follows it in My orders.',
        result: 'Orders, the bag and “Earn with links” are now in the menu.',
        path: '/cart',
        as: 'buyer',
        state: { Account: ACTIVE },
      },
    ],
    branches: [
      { actor: 'buyer', when: 'The email is already registered', then: '“Email is already registered” is shown under the email field (upper/lower case doesn’t matter).' },
      { actor: 'buyer', when: 'The password is too easy to guess', then: 'Shown under the password: it must not contain the name or the first part of the email.' },
      { actor: 'buyer', when: 'The buyer logs out', then: 'The session is cleared from this browser; the bag stays.' },
    ],
  },
  {
    id: 'seller',
    label: 'Sign up as a seller',
    title: 'Registering as a seller',
    summary: 'A seller creates an account for their shop, gets the Seller center, adds products and starts shipping orders.',
    trackers: ['Account', 'Products live'],
    steps: [
      {
        actor: 'seller',
        title: 'Create a seller account',
        action: 'Chooses “I want to sell”, enters the shop name, email and a password, and types the password again.',
        result: 'Same checks as for buyers. The account is created as a seller, and Seller center appears in the menu.',
        path: '/register',
        state: { Account: ACTIVE, 'Products live': '0' },
      },
      {
        actor: 'seller',
        title: 'Open Seller center',
        action: 'Lands on My shop: orders to ship, sales in the last 7 days, products live and low stock.',
        result: 'An empty shop shows “Add your first product”.',
        path: '/seller/products',
        as: 'seller',
        state: { Account: ACTIVE, 'Products live': '0' },
      },
      {
        actor: 'seller',
        title: 'Add products',
        action: 'Presses + Add product and fills in photo, name, category, price and stock (see the “List a product” flow).',
        result: 'Live products appear in the shop straight away.',
        path: '/seller/products',
        as: 'seller',
        state: { Account: ACTIVE, 'Products live': '5' },
      },
      {
        actor: 'seller',
        title: 'Ship orders',
        action: 'Opens Orders, packs paid orders and presses Mark shipped.',
        result: 'The buyer sees the order as On the way and confirms when it arrives.',
        path: '/seller/orders',
        as: 'seller',
        state: { Account: ACTIVE, 'Products live': '5' },
      },
    ],
    branches: [
      { actor: 'seller', when: 'The seller tries to buy their own product', then: 'Checkout refuses it: “You cannot buy your own product”.' },
      { actor: 'seller', when: 'The seller cancels an order', then: 'The buyer is refunded and any affiliate commission is rejected automatically.' },
      { actor: 'admin', when: 'Someone wants an admin account', then: 'Admins can’t sign up; only buyer and seller accounts can be created from the sign-up page.' },
    ],
  },
  {
    id: 'product',
    label: 'List a product',
    title: 'Registering a product',
    summary: 'A seller adds a product with a photo, price and stock; it goes live in the shop, affiliates can promote it, and the seller keeps it up to date.',
    trackers: ['Product'],
    steps: [
      {
        actor: 'seller',
        title: 'Start a new product',
        action: 'Presses + Add product in Seller center → My shop.',
        result: 'The product form opens on the side.',
        path: '/seller/products',
        as: 'seller',
      },
      {
        actor: 'seller',
        title: 'Fill in and publish',
        action: 'Drops a photo (JPG, PNG or WebP, resized automatically), enters name, category, price in THB and stock, adds a description, and presses Publish product.',
        result: 'Checked: name not used by another product in the shop, price ฿0.01–฿1,000,000 with up to 2 decimals, stock 0–100,000. The photo is stored with the product.',
        path: '/seller/products?preview_open=new-product',
        as: 'seller',
        state: { Product: LIVE },
      },
      {
        actor: 'buyer',
        title: 'Shoppers find it',
        action: 'A shopper finds the product by search or category and opens it.',
        result: 'The product page shows the photo, price, stock and description, with Add to bag.',
        path: '/products/{productId}',
        state: { Product: LIVE },
      },
      {
        actor: 'affiliate',
        title: 'Affiliates promote it',
        action: 'An affiliate searches the product and presses Get link.',
        result: 'Orders through the link earn the commission the seller set in a running campaign; with no campaign they earn nothing.',
        path: '/affiliate',
        as: 'affiliate',
        state: { Product: LIVE },
      },
      {
        actor: 'seller',
        title: 'Edit, restock or hide',
        action: 'Changes the price, stock or photo with Edit, or presses Hide.',
        result: 'Hidden products disappear from the shop but stay in the seller’s list. Stock 0 shows Sold out.',
        path: '/seller/products',
        as: 'seller',
        state: { Product: s('SUSPENDED', 'Hidden') },
      },
    ],
    branches: [
      { actor: 'seller', when: 'The name is already used in the shop', then: '“You already have a product with this name” is shown under the name (case and spaces ignored).' },
      { actor: 'buyer', when: 'Stock runs out', then: 'The product shows Sold out and checkout refuses quantities above the stock.' },
      { actor: 'seller', when: 'The photo is too large or not an image', then: 'Only JPG, PNG or WebP up to 10 MB are accepted; big photos are resized before saving.' },
    ],
  },
];
