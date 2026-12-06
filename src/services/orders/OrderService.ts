import axios from 'axios';
import { createClient } from '@/services/api';
import { TokenStorage } from '@/services/auth/TokenStorage';
import type {
  CreateOrderPayload,
  CreateOrderResult,
  BuyerOrderReceipt,
  BuyerOrderPackageDetail,
} from '@/types/order/Order';

/**
 * Contract defining checkout and purchase history operations for buyers.
 */
export interface OrderServiceInterface {
  createOrder(payload: CreateOrderPayload): Promise<CreateOrderResult>;
  confirmOrderPayment(orderId: number, paymentIntentId: string): Promise<void>;
  getMyOrders(): Promise<readonly BuyerOrderReceipt[]>;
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
      typeof error.response?.data?.detail === 'string'
        ? error.response.data.detail
        : typeof error.response?.data?.message === 'string'
          ? error.response.data.message
          : typeof error.response?.data?.mensaje === 'string'
            ? error.response.data.mensaje
            : null;

    if (serverMessage) {
      return { message: serverMessage, statusCode: status };
    }

    if (status === 409) {
      return {
        message: 'Uno o más paquetes ya no cuentan con suficiente inventario disponible.',
        statusCode: 409,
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
        message: 'Solo las cuentas autorizadas pueden apartar lotes.',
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

  public async getMyOrders(): Promise<readonly BuyerOrderReceipt[]> {
    try {
      const response = await this.apiClient.get<readonly BackendBuyerOrderHistoryDto[]>('/orders/me');
      return response.data.map(mapBuyerOrderReceipt);
    } catch (error) {
      const resolved = resolveOrderErrorMessage(error);
      throw new OrderRequestError(resolved.message, resolved.statusCode);
    }
  }
}

export const orderService: OrderServiceInterface = new OrderService();
export default OrderService;