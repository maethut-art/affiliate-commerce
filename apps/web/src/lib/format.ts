const thb = new Intl.NumberFormat('th-TH', { style: 'currency', currency: 'THB', minimumFractionDigits: 2 });

/** satang -> "฿1,290.00" */
export const money = (satang: number) => thb.format(satang / 100);
/** basis points -> "5%" / "2.5%" */
export const pct = (bps: number) => `${(bps / 100).toLocaleString('en-US', { maximumFractionDigits: 2 })}%`;
export const date = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
export const shortId = (id: string) => id.slice(0, 8).toUpperCase();

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
export const affiliateUrl = (productId: string, code: string) => `${SITE_URL}/products/${productId}?ref=${code}`;
