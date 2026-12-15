import { Badge, Card, cx } from '@/components/ui';
import { money, pct } from '@/lib/format';
import { ActorBadge } from './actor-badge';

/**
 * How every amount on an order is worked out. Mirrors the API's rules:
 * apps/api/src/modules/fees/fees.rules.ts (platform fees) and
 * apps/api/src/modules/commissions/commissions.rules.ts (affiliate commission).
 */

/** Same rounding as the API: down to the satang, so nobody is charged a fraction more than the rate. */
const applyRate = (satang: number, bps: number) => Math.floor((satang * bps) / 10_000);

/** The demo settings (apps/api/src/database/seeds/demo.seed.ts). Admins can change the fees in Admin → Fees. */
const SETTINGS = { transactionFeeBps: 300, orderFee: 100, vatBps: 700 };

/** One order from Siam Goods Shop, bought through an affiliate link during its Year-end Sale. */
const LINES = [
  { name: 'Thai Herbal Face Serum', category: 'Beauty', unitPrice: 45_000, quantity: 2, gpBps: 1000, campaignBps: 1200 },
  { name: 'Power Bank 20,000 mAh', category: 'Electronics', unitPrice: 69_000, quantity: 1, gpBps: 300, campaignBps: 1000 },
];

const lines = LINES.map((l) => {
  const lineTotal = l.unitPrice * l.quantity;
  return { ...l, lineTotal, gp: applyRate(lineTotal, l.gpBps), commission: applyRate(lineTotal, l.campaignBps) };
});
const total = lines.reduce((s, l) => s + l.lineTotal, 0);
const gp = lines.reduce((s, l) => s + l.gp, 0);
const transactionFee = applyRate(total, SETTINGS.transactionFeeBps);
const vatBase = gp + transactionFee + SETTINGS.orderFee;
const vat = applyRate(vatBase, SETTINGS.vatBps);
const platformFees = gp + transactionFee + SETTINGS.orderFee + vat;
const commission = lines.reduce((s, l) => s + l.commission, 0);
const sellerReceives = total - platformFees - commission;

const FORMULAS = [
  {
    name: 'Order total',
    formula: 'Σ (unit price × quantity)',
    detail: 'What the buyer pays. A bag with items from two shops becomes two orders, and everything below is worked out per order.',
    setBy: null,
  },
  {
    name: 'Commission fee (GP)',
    formula: 'Σ (line total × GP rate of the item’s category)',
    detail: 'The platform’s main fee. Each category can have its own GP; a category without one uses the default GP.',
    setBy: 'Admin → Fees',
  },
  {
    name: 'Transaction fee',
    formula: 'order total × transaction fee rate',
    detail: 'Covers taking the payment, on the whole order total.',
    setBy: 'Admin → Fees',
  },
  {
    name: 'Fee per order',
    formula: 'flat amount',
    detail: 'The same on every order, however big.',
    setBy: 'Admin → Fees',
  },
  {
    name: 'VAT',
    formula: '(GP + transaction fee + fee per order) × VAT rate',
    detail: 'Charged on the platform’s fees only, not on the affiliate commission.',
    setBy: 'Admin → Fees',
  },
  {
    name: 'Platform fees',
    formula: 'GP + transaction fee + fee per order + VAT',
    detail: 'Everything the platform keeps from the order.',
    setBy: null,
  },
  {
    name: 'Affiliate commission',
    formula: 'Σ (line total × campaign rate) for items in a running campaign',
    detail: 'Only when the order came through an approved affiliate’s link. Items not in the seller’s running campaign earn nothing. Paid by the seller.',
    setBy: 'Seller → Affiliate campaigns',
  },
  {
    name: 'Seller receives',
    formula: 'order total − platform fees − affiliate commission',
    detail: 'Shown on every order in Seller center → Orders.',
    setBy: null,
  },
];

const RULES = [
  { when: 'Rounding', then: 'Every amount is in satang (฿0.01) and each fee is rounded down separately, so no one is charged a fraction more than the rate.' },
  { when: 'Rates change later', then: 'Fees and the commission rate are saved on the order when it is placed. Changing GP, fees or a campaign only affects new orders.' },
  { when: 'The order is cancelled', then: 'The buyer is refunded and stock goes back. The affiliate commission is rejected automatically, so the seller pays none.' },
  { when: 'No running campaign', then: 'An order through a link earns no commission if none of its products are in the seller’s running campaign. Platform fees still apply.' },
  { when: 'Self-referral', then: 'An affiliate never earns on their own purchase or on their own shop’s orders.' },
  { when: 'When commission is paid', then: 'It waits until the buyer confirms delivery, then the admin approves it and pays it out to the affiliate’s bank in the next payout.' },
];

export function MoneyGuide() {
  return (
    <div>
      <h2 className="font-display text-3xl font-bold tracking-tight">Money and fees</h2>
      <p className="mt-1 mb-8 max-w-3xl text-ink-2">
        How every amount on an order is worked out: what the buyer pays, what the platform keeps, what the affiliate earns, and what the seller receives.
      </p>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Party badge={<ActorBadge actor="buyer" />} title="Pays the order total" body="The listed price of each item. No fees are added for the buyer." />
        <Party badge={<ActorBadge actor="seller" />} title="Receives the rest" body="The order total, less the platform fees and any affiliate commission from their campaign." />
        <Party badge={<ActorBadge actor="affiliate" />} title="Earns the commission" body="The rate the seller set for each product in a running campaign, on orders through their link." />
        <Party badge={<Badge>Platform</Badge>} title="Keeps the fees" body="GP by category, a transaction fee, a fee per order, and VAT on those fees. Set by the admin." />
      </div>

      <section className="mt-14">
        <h3 className="font-display text-2xl font-bold tracking-tight md:text-[28px]">The formulas</h3>
        <ol className="mt-5 grid gap-4 md:grid-cols-2">
          {FORMULAS.map((f, i) => (
            <li key={f.name}>
              <Card className={cx('h-full py-5', (f.name === 'Seller receives' || f.name === 'Platform fees') && 'bg-sun-soft/60')}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex size-7 items-center justify-center rounded-full bg-ink text-xs font-bold text-white">{i + 1}</span>
                  <span className="font-display text-lg font-bold">{f.name}</span>
                  {f.setBy && <span className="ml-auto"><Badge>Set in {f.setBy}</Badge></span>}
                </div>
                <p className="mt-3 rounded-xl bg-cream px-3 py-2 font-mono text-sm">{f.formula}</p>
                <p className="mt-2 text-sm text-ink-2">{f.detail}</p>
              </Card>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-14">
        <h3 className="font-display text-2xl font-bold tracking-tight md:text-[28px]">Worked example</h3>
        <p className="mt-1 mb-5 max-w-3xl text-ink-2">
          A buyer orders through an affiliate’s link from Siam Goods Shop during its Year-end Sale. Demo settings: GP {pct(1000)} for beauty and {pct(300)} for electronics, transaction fee {pct(SETTINGS.transactionFeeBps)}, fee per order {money(SETTINGS.orderFee)}, VAT {pct(SETTINGS.vatBps)}.
        </p>
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-peach/60 text-xs font-semibold tracking-wide text-ink-3 uppercase">
              <tr>
                <th className="px-5 py-3">Item</th>
                <th className="px-5 py-3">Line total</th>
                <th className="px-5 py-3">GP</th>
                <th className="px-5 py-3">Commission (campaign)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {lines.map((l) => (
                <tr key={l.name}>
                  <td className="px-5 py-3"><span className="font-semibold">{l.name}</span> <span className="text-ink-3">× {l.quantity} · {l.category}</span></td>
                  <td className="px-5 py-3 tabular-nums">{money(l.unitPrice)} × {l.quantity} = <span className="font-semibold">{money(l.lineTotal)}</span></td>
                  <td className="px-5 py-3 tabular-nums">{pct(l.gpBps)} = {money(l.gp)}</td>
                  <td className="px-5 py-3 tabular-nums">{pct(l.campaignBps)} = {money(l.commission)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card className="mt-4">
          <dl className="grid gap-2 text-[15px]">
            <Row label="Order total (buyer pays)" calc={lines.map((l) => money(l.lineTotal)).join(' + ')} amount={money(total)} strong />
            <Row label="Commission fee (GP)" calc={lines.map((l) => money(l.gp)).join(' + ')} amount={`−${money(gp)}`} />
            <Row label="Transaction fee" calc={`${pct(SETTINGS.transactionFeeBps)} × ${money(total)}`} amount={`−${money(transactionFee)}`} />
            <Row label="Fee per order" calc="flat" amount={`−${money(SETTINGS.orderFee)}`} />
            <Row label="VAT" calc={`${pct(SETTINGS.vatBps)} × ${money(vatBase)} (GP + fees), rounded down`} amount={`−${money(vat)}`} />
            <Row label="Platform fees" calc={`${money(gp)} + ${money(transactionFee)} + ${money(SETTINGS.orderFee)} + ${money(vat)}`} amount={money(platformFees)} muted />
            <Row label="Affiliate commission" calc={lines.map((l) => money(l.commission)).join(' + ')} amount={`−${money(commission)}`} />
            <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 rounded-2xl bg-sun-soft px-4 py-3">
              <dt className="font-display text-lg font-bold">Seller receives</dt>
              <dd className="font-mono text-sm text-ink-2">{money(total)} − {money(platformFees)} − {money(commission)}</dd>
              <dd className="font-display text-2xl font-bold tabular-nums">{money(sellerReceives)}</dd>
            </div>
          </dl>
        </Card>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Share label="Platform keeps" amount={platformFees} />
          <Share label="Affiliate earns" amount={commission} />
          <Share label="Seller receives" amount={sellerReceives} />
        </div>
      </section>

      <section className="mt-14">
        <h3 className="font-display text-2xl font-bold tracking-tight md:text-[28px]">Good to know</h3>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {RULES.map((r) => (
            <Card key={r.when} className="py-5">
              <div className="font-semibold">{r.when}</div>
              <p className="mt-2 text-ink-2">{r.then}</p>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}

function Party({ badge, title, body }: { badge: React.ReactNode; title: string; body: string }) {
  return (
    <Card className="py-5">
      {badge}
      <div className="mt-3 font-display text-lg font-bold">{title}</div>
      <p className="mt-1 text-sm text-ink-2">{body}</p>
    </Card>
  );
}

function Row({ label, calc, amount, strong, muted }: { label: string; calc: string; amount: string; strong?: boolean; muted?: boolean }) {
  return (
    <div className={cx('flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-line px-4 pb-2', muted && 'text-ink-3')}>
      <dt className={cx(strong ? 'font-semibold' : 'text-ink-2', muted && '!text-ink-3')}>{label}</dt>
      <dd className="min-w-0 flex-1 text-right font-mono text-xs text-ink-3 sm:text-sm">{calc}</dd>
      <dd className={cx('w-28 text-right tabular-nums', strong && 'font-display text-lg font-bold')}>{amount}</dd>
    </div>
  );
}

function Share({ label, amount }: { label: string; amount: number }) {
  return (
    <Card className="py-4">
      <div className="text-xs font-semibold tracking-wide text-ink-3 uppercase">{label}</div>
      <div className="mt-1 font-display text-2xl font-bold tabular-nums">{money(amount)}</div>
      <div className="text-sm text-ink-2">{pct(Math.round((amount * 10_000) / total))} of the order total</div>
    </Card>
  );
}
