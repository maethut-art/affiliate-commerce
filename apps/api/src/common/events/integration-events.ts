/**
 * Published contracts between modules (would become Kafka topic schemas).
 * Keep these stable and versioned; never import another module's domain types here.
 */
export interface OrderPlacedEvent {
  type: 'order.placed';
  orderId: string;
  buyerId: string;
  sellerId: string;
  refCode: string | null;
  total: number;
  items: Array<{
    productId: string;
    productName: string;
    categoryId: string;
    unitPrice: number;
    quantity: number;
  }>;
  occurredAt: string;
}

export interface OrderStatusChangedEvent {
  type: 'order.status_changed';
  orderId: string;
  status: 'PAID' | 'SHIPPED' | 'COMPLETED' | 'CANCELLED';
  occurredAt: string;
}

export type IntegrationEvent = OrderPlacedEvent | OrderStatusChangedEvent;
