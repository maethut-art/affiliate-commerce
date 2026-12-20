// Mirrors the API's JSON. Money is integer satang, rates are basis points.
export type Role = 'BUYER' | 'SELLER' | 'ADMIN';
export interface User { id: string; email: string; name: string; role: Role }
export interface AuthResult { accessToken: string; user: User }

export interface Category { id: string; name: string }
export interface Product {
  id: string; sellerId: string; categoryId: string; name: string; description: string;
  price: number; stock: number; imageUrl: string | null; active: boolean; createdAt: string;
  /** The shop's name; included in product lists and on the product page. */
  sellerName?: string;
  /** Units sold in orders that weren't cancelled; included on shop pages. */
  sold?: number;
}

/** A shop's public page. */
export interface ShopProfile {
  shop: { id: string; name: string; joinedAt: string };
  stats: { products: number; sold: number };
  products: Product[];
}
/** A shop's orders and money (cancelled orders left out), for admins. */
export interface ShopMoney {
  orders: Record<OrderStatus, number>; sales: number; platformFees: number; affiliateCommission: number;
}
/** What admins see on a shop page: the email, hidden products, orders and money. */
export interface AdminShopProfile {
  shop: { id: string; name: string; email: string; joinedAt: string };
  stats: ShopMoney & { products: number; liveProducts: number; sold: number; sellerReceives: number };
  products: Product[];
}
/** A shop found by the shopper's search: products on sale and units sold. */
export interface ShopSearchItem { id: string; name: string; joinedAt: string; products: number; sold: number }
export type ShopListItem = ShopMoney & { id: string; name: string; email: string; joinedAt: string; products: number; liveProducts: number; sold: number; sellerReceives: number };

export type OrderStatus = 'PAID' | 'SHIPPED' | 'COMPLETED' | 'CANCELLED';
export interface OrderItem { id: string; productId: string; categoryId: string; name: string; unitPrice: number; quantity: number; gpBps: number }
export interface Order {
  id: string; buyerId: string; sellerId: string; status: OrderStatus; items: OrderItem[];
  total: number; refCode: string | null; createdAt: string; updatedAt: string;
  /** Platform fees fixed at checkout, kept from what the seller receives: GP per item, transaction fee on the total, flat order fee, VAT on those three. */
  gpAmount: number; paymentFeeBps: number; paymentFeeAmount: number; orderFeeAmount: number; vatBps: number; vatAmount: number;
}

export type AffiliateStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';
export const CHANNEL_TYPES = ['FACEBOOK', 'TIKTOK', 'YOUTUBE', 'INSTAGRAM', 'LINE', 'WEBSITE', 'OTHER'] as const;
export type ChannelType = (typeof CHANNEL_TYPES)[number];
export interface AffiliateProfile {
  userId: string; status: AffiliateStatus; displayName: string; channelType: ChannelType; channelUrl: string;
  audienceSize: number | null; bankName: string; bankAccountNo: string; bankAccountName: string;
  reviewNote: string | null; reviewedBy: string | null; reviewedAt: string | null; appliedAt: string; updatedAt: string;
}
export type AffiliateListItem = AffiliateProfile & { email: string; userName: string };
export type AffiliateDecision = 'APPROVE' | 'REJECT' | 'SUSPEND' | 'REINSTATE';

export interface AffiliateLink {
  id: string; code: string; affiliateUserId: string; productId: string; createdAt: string;
  productName: string; productPrice: number; clicks: number; orders: number; earned: number;
}

export type CommissionStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'PAID';
export interface CommissionItem { productId: string; productName: string; categoryId: string; baseAmount: number; rateBps: number; amount: number; campaignId: string | null }
export interface Commission {
  id: string; orderId: string; affiliateUserId: string; affiliateName: string; linkId: string; buyerId: string; sellerId: string;
  orderStatus: OrderStatus; orderTotal: number; amount: number; status: CommissionStatus; items: CommissionItem[];
  reviewNote: string | null; reviewedBy: string | null; reviewedAt: string | null; payoutId: string | null;
  createdAt: string; updatedAt: string;
}
export interface AffiliateSummary {
  clicks: number; orders: number; pendingAmount: number; approvedAmount: number; paidAmount: number; rejectedAmount: number;
}
export interface PayableBalance {
  affiliateUserId: string; displayName: string; bankName: string; bankAccountNo: string; bankAccountName: string;
  amount: number; commissionCount: number;
}
export interface Payout {
  id: string; affiliateUserId: string; affiliateName: string; amount: number; commissionCount: number;
  reference: string; paidBy: string; createdAt: string;
}
/** GP: the platform's commission fee on every sale, by category. */
export interface GpRateTable { defaultBps: number; byCategory: Record<string, number> }
/** Per-order platform fees on top of GP. orderFee is satang. */
export interface FeeSettings { paymentFeeBps: number; orderFee: number; vatBps: number }

export type CampaignStatus = 'SCHEDULED' | 'RUNNING' | 'ENDED';
export interface CampaignProduct { productId: string; productName: string; productPrice: number; rateBps: number }
/** A seller's affiliate campaign: the commission each product pays affiliates while it runs. */
export interface Campaign {
  id: string; sellerId: string; name: string; startsAt: string; endsAt: string; status: CampaignStatus;
  products: CampaignProduct[]; createdAt: string; updatedAt: string;
}
/** A product affiliates earn on right now. */
export interface CampaignOffer { productId: string; rateBps: number; campaignId: string; campaignName: string; sellerName: string; endsAt: string }
