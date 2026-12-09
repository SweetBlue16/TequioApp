import axios from 'axios';
import { downloadBlob } from '@/utils/downloadBlob';
import { createClient } from '@/services/api';
import { TokenStorage } from '@/services/auth/TokenStorage';
import type {
  CreateOrderPayload,
  CreateOrderResult,
  BuyerOrderReceipt,
  BuyerOrderPackageDetail,
  DeliveryPackageSummary,
  DeliveryPreviewResult,
  ConfirmedBatchDeliveryItem,
  BatchDeliveriesSummary,
  ConfirmDeliveryResult,
} from '@/types/order/Order';

/**
 * Contract defining checkout, purchase history, and physical delivery operations.
 */
export interface OrderServiceInterface {
  createOrder(payload: CreateOrderPayload): Promise<CreateOrderResult>;
  confirmOrderPayment(orderId: number, paymentIntentId: string): Promise<void>;
  downloadReceipt(orderId: number): Promise<void>;
  getMyOrders(): Promise<readonly BuyerOrderReceipt[]>;
  getBatchConfirmedDeliveries(batchId: number): Promise<BatchDeliveriesSummary>;
  previewDeliveryCode(deliveryCode: string, batchId?: number): Promise<DeliveryPreviewResult>;
  confirmPhysicalDelivery(deliveryCode: string): Promise<ConfirmDeliveryResult>;
}

interface BackendCreateOrderResponseDto {
  readonly orderId: number;
  readonly deliveryCode: string;
  readonly totalPaid: number;
  readonly paymentIntentId: string;
  readonly clientSecret: string;
  readonly paymentStatus: string;
  readonly message: string;
}

interface BackendOrderDetailDto {
  readonly orderDetailId?: number;
  readonly id?: number;
  readonly packageId: number;
  readonly packageName?: string;
  readonly content?: string;
  readonly quantity: number;
  readonly unitPrice: number;
  readonly subtotal?: number;
}

interface BackendBuyerOrderHistoryDto {
  readonly receiptAvailable?: boolean;
  readonly orderId: number;
  readonly batchId: number;
  readonly batchName: string;
  readonly baseProductName: string;
  readonly producerName: string;
  readonly deliveryPointName: string;
  readonly deliveryPointAddress: string;
  readonly deliveryPointBusinessHours?: string;
  readonly transactionDate: string;
  readonly totalPaid: number;
  readonly paymentStatus: string;
  readonly paymentReference: string | null;
  readonly deliveryCode: string | null;
  readonly deliveryStatus: string;
  readonly deliveryValidationDate: string | null;
  readonly details: readonly BackendOrderDetailDto[];
}

interface BackendDeliveryPackageSummaryDto {
  readonly packageName: string;
  readonly quantity: number;
  readonly unitPrice: number;
  readonly subtotal: number;
}

interface BackendPreviewDeliveryResponseDto {
  readonly orderId: number;
  readonly batchId: number;
  readonly buyerId: number;
  readonly buyerFullName: string;
  readonly deliveryCode: string;
  readonly totalPaid: number;
  readonly packages: readonly BackendDeliveryPackageSummaryDto[];
}

interface BackendConfirmedDeliveryItemDto {
  readonly orderId: number;
  readonly buyerId: number;
  readonly buyerFullName: string;
  readonly totalPaid: number;
  readonly deliveryValidationDate: string;
  readonly packages: readonly BackendDeliveryPackageSummaryDto[];
}

interface BackendBatchDeliveriesResponseDto {
  readonly totalPaidOrders: number;
  readonly deliveredOrders: number;
  readonly items: readonly BackendConfirmedDeliveryItemDto[];
}

interface BackendValidateDeliveryResponseDto {
  readonly orderId: number;
  readonly batchId: number;
  readonly buyerId: number;
  readonly deliveryCode: string;
  readonly deliveryStatus: string;
  readonly deliveryValidationDate: string;
  readonly message: string;
}

const parseBackendUtcDate = (isoDate: string): Date => {
  const trimmed = isoDate.trim();
  const hasZone = /([zZ]|[+-]\d{2}:\d{2})$/.test(trimmed);
  return new Date(hasZone ? trimmed : `${trimmed}Z`);
};

const formatSpanishReceiptDate = (isoDate: string): string => {
  const parsed = parseBackendUtcDate(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  return parsed.toLocaleDateString('es-MX', {
    timeZone: 'America/Mexico_City',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

const formatDeliveryDateTime = (isoDate: string): string => {
  const parsed = parseBackendUtcDate(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  const datePart = parsed.toLocaleDateString('es-MX', {
    timeZone: 'America/Mexico_City',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const timePart = parsed.toLocaleTimeString('es-MX', {
    timeZone: 'America/Mexico_City',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  return `${datePart}\n${timePart}`;
};

const buildOrderFolio = (orderId: number, isoDate: string): string => {
  const parsed = parseBackendUtcDate(isoDate);
  const year = Number.isNaN(parsed.getTime()) ? new Date().getFullYear() : parsed.getFullYear();
  const month = String((Number.isNaN(parsed.getTime()) ? new Date().getMonth() : parsed.getMonth()) + 1).padStart(2, '0');
  const day = String(Number.isNaN(parsed.getTime()) ? new Date().getDate() : parsed.getDate()).padStart(2, '0');
  const paddedId = String(orderId).padStart(4, '0');
  return `TQ-${year}${month}${day}-${paddedId}`;
};

const mapOrderDetail = (dto: BackendOrderDetailDto): BuyerOrderPackageDetail => {
  const unitPrice = Number(dto.unitPrice) || 0;
  const quantity = Number(dto.quantity) || 0;
  const subtotal = dto.subtotal !== undefined ? Number(dto.subtotal) : unitPrice * quantity;

  return {
    orderDetailId: dto.orderDetailId ?? dto.id,
    packageId: dto.packageId,
    packageName: dto.packageName?.trim() || `Paquete #${dto.packageId}`,
    content: dto.content,
    quantity,
    unitPrice,
    subtotal,
  };
};

const mapBuyerOrderReceipt = (dto: BackendBuyerOrderHistoryDto): BuyerOrderReceipt => ({
  orderId: dto.orderId,
  receiptAvailable: dto.receiptAvailable === true,
  orderFolio: buildOrderFolio(dto.orderId, dto.transactionDate),
  batchId: dto.batchId,
  batchName: dto.batchName,
  baseProductName: dto.baseProductName,
  producerName: dto.producerName?.trim() || 'Productor local de Tequio',
  deliveryPointName: dto.deliveryPointName,
  deliveryPointAddress: dto.deliveryPointAddress,
  deliveryPointBusinessHours: dto.deliveryPointBusinessHours,
  transactionDateIso: dto.transactionDate,
  formattedTransactionDate: formatSpanishReceiptDate(dto.transactionDate),
  totalPaid: Number(dto.totalPaid) || 0,
  paymentStatus: dto.paymentStatus,
  paymentReference: dto.paymentReference,
  deliveryCode: dto.deliveryCode,
  deliveryStatus: dto.deliveryStatus,
  deliveryValidationDate: dto.deliveryValidationDate,
  details: (dto.details ?? []).map(mapOrderDetail),
});

const mapDeliveryPackageSummary = (dto: BackendDeliveryPackageSummaryDto): DeliveryPackageSummary => ({
  packageName: dto.packageName,
  quantity: Number(dto.quantity) || 0,
  unitPrice: Number(dto.unitPrice) || 0,
  subtotal: Number(dto.subtotal) || 0,
});

const mapConfirmedBatchDeliveryItem = (dto: BackendConfirmedDeliveryItemDto): ConfirmedBatchDeliveryItem => ({
  orderId: dto.orderId,
  buyerId: dto.buyerId,
  buyerFullName: dto.buyerFullName,
  totalPaid: Number(dto.totalPaid) || 0,
  deliveryValidationDateIso: dto.deliveryValidationDate,
  formattedValidationDate: formatDeliveryDateTime(dto.deliveryValidationDate),
  packages: (dto.packages ?? []).map(mapDeliveryPackageSummary),
});

export class OrderRequestError extends Error {
  public readonly statusCode?: number;

  constructor(message: string, statusCode?: number) {
    super(message);
    this.name = 'OrderRequestError';
    this.statusCode = statusCode;
  }
}

const resolveOrderErrorMessage = (error: unknown): { message: string; statusCode?: number } => {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const serverMessage =
      typeof error.response?.data?.error === 'string' ? error.response.data.error :
      typeof error.response?.data?.detail === 'string'
        ? error.response.data.detail
        : typeof error.response?.data?.message === 'string'
          ? error.response.data.message
          : typeof error.response?.data?.mensaje === 'string'
            ? error.response.data.mensaje
            : null;

    if (status && status >= 400 && status < 500 && serverMessage) {
      return { message: serverMessage, statusCode: status };
    }

    if (status === 410) {
      return { message: 'El pago fue rechazado y los paquetes quedaron disponibles.', statusCode: status };
    }
    if (status === 409) {
      return {
        message: 'Este código de entrega ya fue utilizado o no se puede procesar.',
        statusCode: 409,
      };
    }
    if (status === 404) {
      return {
        message: 'El código de entrega no existe o no corresponde a este lote.',
        statusCode: 404,
      };
    }
    if (status === 402) {
      return {
        message: 'No se pudo procesar el pago con Stripe Sandbox. Verifica la tarjeta e intenta de nuevo.',
        statusCode: 402,
      };
    }
    if (status === 403) {
      return {
        message: 'No tienes permiso para realizar esta operación.',
        statusCode: 403,
      };
    }
    if (status === 401) {
      return {
        message: 'Tu sesión expiró. Inicia sesión nuevamente para continuar.',
        statusCode: 401,
      };
    }
  }

  return {
    message: 'No pudimos completar tu solicitud en este momento. Intenta de nuevo.',
  };
};

/**
 * HTTP implementation communicating with Tequio.Api (/api/v1/orders).
 */
export class OrderService implements OrderServiceInterface {
  private readonly apiClient = createClient(new TokenStorage());

  public async createOrder(payload: CreateOrderPayload): Promise<CreateOrderResult> {
    try {
      const response = await this.apiClient.post<BackendCreateOrderResponseDto>('/orders', {
        batchId: payload.batchId,
        packages: payload.packages.map((item) => ({
          packageId: item.packageId,
          quantity: item.quantity,
        })),
        paymentReference: payload.paymentReference ?? null,
      });

      return {
        orderId: response.data.orderId,
        deliveryCode: response.data.deliveryCode,
        totalPaid: Number(response.data.totalPaid),
        paymentIntentId: response.data.paymentIntentId,
        clientSecret: response.data.clientSecret,
        paymentStatus: response.data.paymentStatus,
        message: response.data.message || 'Tu apartado se registró correctamente.',
      };
    } catch (error) {
      const resolved = resolveOrderErrorMessage(error);
      throw new OrderRequestError(resolved.message, resolved.statusCode);
    }
  }

  public async confirmOrderPayment(orderId: number, paymentIntentId: string): Promise<void> {
    try {
      await this.apiClient.patch(`/orders/${orderId}/confirm-payment`, {
        paymentIntentId,
      });
    } catch (error) {
      const resolved = resolveOrderErrorMessage(error);
      throw new OrderRequestError(resolved.message, resolved.statusCode);
    }
  }

  public async downloadReceipt(orderId: number): Promise<void> {
    const response = await this.apiClient.get<Blob>(`/reports/receipts/${orderId}`, { responseType: 'blob' });
    downloadBlob(response.data, `comprobante-${orderId}.pdf`);
  }

  public async getMyOrders(): Promise<readonly BuyerOrderReceipt[]> {
    try {
      const response = await this.apiClient.get<readonly BackendBuyerOrderHistoryDto[]>('/orders/me');
      return response.data.map(mapBuyerOrderReceipt);
    } catch (error) {
      const resolved = resolveOrderErrorMessage(error);
      throw new OrderRequestError(resolved.message, resolved.statusCode);
    }
  }

  public async getBatchConfirmedDeliveries(batchId: number): Promise<BatchDeliveriesSummary> {
    try {
      const response = await this.apiClient.get<BackendBatchDeliveriesResponseDto>(
        `/orders/batch/${batchId}/deliveries`
      );
      return {
        totalPaidOrders: Number(response.data.totalPaidOrders) || 0,
        deliveredOrders: Number(response.data.deliveredOrders) || 0,
        items: (response.data.items ?? []).map(mapConfirmedBatchDeliveryItem),
      };
    } catch (error) {
      const resolved = resolveOrderErrorMessage(error);
      throw new OrderRequestError(resolved.message, resolved.statusCode);
    }
  }

  public async previewDeliveryCode(
    deliveryCode: string,
    batchId?: number
  ): Promise<DeliveryPreviewResult> {
    try {
      const response = await this.apiClient.post<BackendPreviewDeliveryResponseDto>(
        '/orders/preview-delivery',
        {
          deliveryCode: deliveryCode.trim(),
          batchId: batchId ?? null,
        }
      );
      return {
        orderId: response.data.orderId,
        batchId: response.data.batchId,
        buyerId: response.data.buyerId,
        buyerFullName: response.data.buyerFullName,
        deliveryCode: response.data.deliveryCode,
        totalPaid: Number(response.data.totalPaid) || 0,
        packages: (response.data.packages ?? []).map(mapDeliveryPackageSummary),
      };
    } catch (error) {
      const resolved = resolveOrderErrorMessage(error);
      throw new OrderRequestError(resolved.message, resolved.statusCode);
    }
  }

  public async confirmPhysicalDelivery(deliveryCode: string): Promise<ConfirmDeliveryResult> {
    try {
      const response = await this.apiClient.post<BackendValidateDeliveryResponseDto>(
        '/orders/validate-delivery',
        {
          deliveryCode: deliveryCode.trim(),
        }
      );
      return {
        orderId: response.data.orderId,
        batchId: response.data.batchId,
        buyerId: response.data.buyerId,
        deliveryCode: response.data.deliveryCode,
        deliveryStatus: response.data.deliveryStatus,
        deliveryValidationDate: response.data.deliveryValidationDate,
        message: response.data.message || 'La entrega se registró correctamente',
      };
    } catch (error) {
      const resolved = resolveOrderErrorMessage(error);
      throw new OrderRequestError(resolved.message, resolved.statusCode);
    }
  }
}

export const orderService: OrderServiceInterface = new OrderService();
export default OrderService;
