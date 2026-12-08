/**
 * Package line item selected by the buyer during checkout.
 */
export interface OrderPackageSelectionItem {
  readonly packageId: number;
  readonly quantity: number;
}

/**
 * Payload sent to POST /api/v1/orders to reserve batch inventory atomically.
 */
export interface CreateOrderPayload {
  readonly batchId: number;
  readonly packages: readonly OrderPackageSelectionItem[];
  readonly paymentReference?: string | null;
}

/**
 * Response returned by POST /api/v1/orders upon successful stock reservation.
 */
export interface CreateOrderResult {
  readonly orderId: number;
  readonly deliveryCode: string;
  readonly totalPaid: number;
  readonly paymentIntentId: string;
  readonly clientSecret: string;
  readonly paymentStatus: string;
  readonly message: string;
}

/**
 * Package line item returned inside a buyer's order history / digital receipt.
 */
export interface BuyerOrderPackageDetail {
  readonly orderDetailId?: number;
  readonly packageId: number;
  readonly packageName: string;
  readonly content?: string;
  readonly quantity: number;
  readonly unitPrice: number;
  readonly subtotal: number;
}

/**
 * Complete order and receipt representation returned by GET /api/v1/orders/me.
 */
export interface BuyerOrderReceipt {
  readonly receiptAvailable?: boolean;
  readonly orderId: number;
  readonly orderFolio: string;
  readonly batchId: number;
  readonly batchName: string;
  readonly baseProductName: string;
  readonly producerName: string;
  readonly deliveryPointName: string;
  readonly deliveryPointAddress: string;
  readonly deliveryPointBusinessHours?: string;
  readonly transactionDateIso: string;
  readonly formattedTransactionDate: string;
  readonly totalPaid: number;
  readonly paymentStatus: string;
  readonly paymentReference: string | null;
  readonly deliveryCode: string | null;
  readonly deliveryStatus: string;
  readonly deliveryValidationDate: string | null;
  readonly details: readonly BuyerOrderPackageDetail[];
}

/**
 * Closed package line item returned during delivery preview or confirmed handover.
 */
export interface DeliveryPackageSummary {
  readonly packageName: string;
  readonly quantity: number;
  readonly unitPrice: number;
  readonly subtotal: number;
}

/**
 * Buyer and package breakdown returned by POST /api/v1/orders/preview-delivery.
 */
export interface DeliveryPreviewResult {
  readonly orderId: number;
  readonly batchId: number;
  readonly buyerId: number;
  readonly buyerFullName: string;
  readonly deliveryCode: string;
  readonly totalPaid: number;
  readonly packages: readonly DeliveryPackageSummary[];
}

/**
 * Single confirmed physical delivery entry for a producer's batch.
 */
export interface ConfirmedBatchDeliveryItem {
  readonly orderId: number;
  readonly buyerId: number;
  readonly buyerFullName: string;
  readonly totalPaid: number;
  readonly deliveryValidationDateIso: string;
  readonly formattedValidationDate: string;
  readonly packages: readonly DeliveryPackageSummary[];
}

/**
 * Aggregated confirmed physical deliveries and completion counters for a batch.
 */
export interface BatchDeliveriesSummary {
  readonly totalPaidOrders: number;
  readonly deliveredOrders: number;
  readonly items: readonly ConfirmedBatchDeliveryItem[];
}

/**
 * Confirmation payload returned by POST /api/v1/orders/validate-delivery.
 */
export interface ConfirmDeliveryResult {
  readonly orderId: number;
  readonly batchId: number;
  readonly buyerId: number;
  readonly deliveryCode: string;
  readonly deliveryStatus: string;
  readonly deliveryValidationDate: string;
  readonly message: string;
}