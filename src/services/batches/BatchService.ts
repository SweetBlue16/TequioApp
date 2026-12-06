import { createClient } from '@/services/api';
import { TokenStorage } from '@/services/auth/TokenStorage';
import type {
  BatchStatus,
  ProducerBatch,
  BatchPackage,
  BatchPageResponse,
  SaveBatchPayload,
  PublicCatalogBatch,
  PublicBatchFilter,
  PublicBatchPageResponse,
} from '@/types/batch/Batch';

/**
 * Contract defining batch persistence and query operations for producer and public views.
 */
export interface BatchServiceInterface {
  getActiveBatchesByProducer(
    producerId: number,
    page: number,
    pageSize: number
  ): Promise<BatchPageResponse>;
  getPastBatchesByProducer(
    producerId: number,
    page: number,
    pageSize: number
  ): Promise<BatchPageResponse>;
  getConfirmedBatchesByProducer(
    producerId: number,
    page: number,
    pageSize: number
  ): Promise<BatchPageResponse>;
  getPublicActiveBatches(
    filter: PublicBatchFilter,
    signal?: AbortSignal
  ): Promise<PublicBatchPageResponse>;
  getBatchById(batchId: number): Promise<ProducerBatch>;
  createBatch(payload: SaveBatchPayload): Promise<ProducerBatch>;
  updateBatch(batchId: number, payload: SaveBatchPayload): Promise<ProducerBatch>;
  cancelBatch(batchId: number): Promise<void>;
}

interface BackendBatchSummaryDto {
  readonly batchId: number;
  readonly batchName: string;
  readonly description: string;
  readonly minimumGoal: number;
  readonly soldQuantity: number;
  readonly goalPercentage: number;
  readonly totalAvailableQuantity: number;
  readonly packageCount: number;
  readonly minPackagePrice: number | null;
  readonly deadline: string;
  readonly status: string;
  readonly publicationDate: string;
  readonly baseProductId: number;
  readonly baseProductName: string;
  readonly baseProductShortDescription?: string;
  readonly baseProductImageUrl: string | null;
  readonly measurementUnit: string;
  readonly categoryId?: number;
  readonly categoryName?: string;
  readonly producerId?: number;
  readonly producerName?: string;
  readonly deliveryPointId: number;
  readonly deliveryPointName: string;
  readonly deliveryPointCity: string;
  readonly deliveryPointNeighborhood: string;
}

interface BackendBatchPageDto {
  readonly page: number;
  readonly pageSize: number;
  readonly totalCount: number;
  readonly items: readonly BackendBatchSummaryDto[];
}

interface BackendBatchPackageDto {
  readonly packageId: number;
  readonly batchId: number;
  readonly packageName: string;
  readonly content: string;
  readonly price: number;
  readonly availableQuantity: number;
}

interface BackendBatchDetailDto extends BackendBatchSummaryDto {
  readonly producerLocality?: string | null;
  readonly deliveryPointStreet: string;
  readonly deliveryPointNumber: string;
  readonly deliveryPointZipCode: string;
  readonly deliveryPointReferences: string | null;
  readonly deliveryPointBusinessHours: string;
  readonly deliveryPointLatitude: number;
  readonly deliveryPointLongitude: number;
  readonly packages: readonly BackendBatchPackageDto[];
}

const parseBackendUtcDate = (isoDate: string): Date => {
  const trimmed = isoDate.trim();
  const hasZone = /([zZ]|[+-]\d{2}:\d{2})$/.test(trimmed);
  return new Date(hasZone ? trimmed : `${trimmed}Z`);
};

const formatDisplayDate = (isoDate: string): string => {
  const parsed = parseBackendUtcDate(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  return parsed.toLocaleDateString('es-MX', {
    timeZone: 'America/Mexico_City',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

const formatDisplayDateTime = (isoDate: string): string => {
  const parsed = parseBackendUtcDate(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  return parsed.toLocaleString('es-MX', {
    timeZone: 'America/Mexico_City',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

const isActiveAndNotExpired = (item: BackendBatchSummaryDto): boolean => {
  const isStatusActive = item.status.trim().toLowerCase() === 'active';
  const deadlineTime = parseBackendUtcDate(item.deadline).getTime();
  return isStatusActive && (Number.isNaN(deadlineTime) || deadlineTime > Date.now());
};

const resolveBatchStatus = (item: BackendBatchSummaryDto): BatchStatus => {
  const normalized = item.status.trim().toLowerCase();
  if (normalized === 'confirmed') return 'confirmed';
  if (normalized === 'completed') return 'completed';
  if (normalized === 'cancelled') return 'cancelled';
  if (normalized === 'expired') return 'expired';

  const deadlineTime = parseBackendUtcDate(item.deadline).getTime();
  if (!Number.isNaN(deadlineTime) && deadlineTime <= Date.now()) {
    return 'expired';
  }
  return 'active';
};

const mapSummaryToPublicCatalogBatch = (dto: BackendBatchSummaryDto): PublicCatalogBatch => {
  const soldCount = Math.max(0, Number(dto.soldQuantity) || 0);
  const remainingCount = Math.max(0, Number(dto.totalAvailableQuantity) || 0);
  const totalOffered = Math.max(remainingCount + soldCount, dto.minimumGoal, 1);
  const minGoalPct = Math.min(100, Math.round((dto.minimumGoal / totalOffered) * 100));
  const soldPctOfTotal = Math.min(100, Math.round((soldCount / totalOffered) * 100));

  return {
    id: dto.batchId,
    batchName: dto.batchName,
    description: dto.description,
    minimumGoal: dto.minimumGoal,
    soldQuantity: dto.soldQuantity,
    goalPercentage: Number(dto.goalPercentage) || 0,
    totalAvailableQuantity: dto.totalAvailableQuantity,
    packageCount: dto.packageCount,
    minPackagePrice: dto.minPackagePrice !== null ? Number(dto.minPackagePrice) : null,
    deadline: dto.deadline,
    publicationDate: dto.publicationDate,
    baseProductId: dto.baseProductId,
    baseProductName: dto.baseProductName,
    baseProductShortDescription: dto.baseProductShortDescription ?? dto.description,
    baseProductImageUrl: dto.baseProductImageUrl,
    measurementUnit: dto.measurementUnit,
    categoryId: dto.categoryId ?? 0,
    categoryName: dto.categoryName ?? '',
    producerId: dto.producerId ?? 0,
    producerName: dto.producerName ?? 'Productor local',
    deliveryPointId: dto.deliveryPointId,
    deliveryPointName: dto.deliveryPointName,
    deliveryPointCity: dto.deliveryPointCity,
    deliveryPointNeighborhood: dto.deliveryPointNeighborhood,
    currentProgressPercentage: soldPctOfTotal,
    minimumGoalPercentage: minGoalPct,
  };
};

const mapSummaryToProducerBatch = (dto: BackendBatchSummaryDto): ProducerBatch => {
  const resolvedStatus = resolveBatchStatus(dto);
  const soldCount = Math.max(0, Number(dto.soldQuantity) || 0);
  const remainingCount = Math.max(0, Number(dto.totalAvailableQuantity) || 0);
  const totalOffered = Math.max(remainingCount + soldCount, dto.minimumGoal, 1);
  const minGoalPct = Math.min(100, Math.round((dto.minimumGoal / totalOffered) * 100));
  const soldPctOfTotal = Math.min(100, Math.round((soldCount / totalOffered) * 100));
  const isGoalReached =
    resolvedStatus === 'confirmed' ||
    resolvedStatus === 'completed' ||
    Number(dto.goalPercentage) >= 100;

  return {
    id: dto.batchId,
    baseProductId: dto.baseProductId,
    productName: dto.baseProductName,
    batchName: dto.batchName,
    description: dto.description,
    productImageUrl: dto.baseProductImageUrl,
    producerId: dto.producerId,
    producerName: dto.producerName ?? 'Productor local',
    measurementUnit: dto.measurementUnit,
    currentProgressPercentage: soldPctOfTotal,
    minimumGoalPercentage: minGoalPct,
    minimumGoalPackages: dto.minimumGoal,
    startDate: formatDisplayDate(dto.publicationDate),
    publicationDate: formatDisplayDate(dto.publicationDate),
    deadline: formatDisplayDateTime(dto.deadline),
    deadlineIso: dto.deadline,
    status: resolvedStatus,
    goalReached: isGoalReached,
    deliveryPoint: {
      id: dto.deliveryPointId,
      name: dto.deliveryPointName,
      addressSummary: `Col. ${dto.deliveryPointNeighborhood}, ${dto.deliveryPointCity}`,
      latitude: 19.5438,
      longitude: -96.9102,
    },
    packages: [],
  };
};

const mapDetailToProducerBatch = (dto: BackendBatchDetailDto): ProducerBatch => {
  const base = mapSummaryToProducerBatch(dto);
  const mappedPackages: readonly BatchPackage[] = dto.packages.map((pkg) => ({
    id: pkg.packageId,
    packageName: pkg.packageName,
    content: pkg.content,
    availableQuantity: pkg.availableQuantity,
    unitPrice: Number(pkg.price),
  }));

  return {
    ...base,
    producerLocality: dto.producerLocality ?? null,
    deliveryPoint: {
      id: dto.deliveryPointId,
      name: dto.deliveryPointName,
      addressSummary: `${dto.deliveryPointStreet} #${dto.deliveryPointNumber}, Col. ${dto.deliveryPointNeighborhood}, ${dto.deliveryPointCity}`,
      businessHours: dto.deliveryPointBusinessHours,
      references: dto.deliveryPointReferences,
      latitude: Number(dto.deliveryPointLatitude),
      longitude: Number(dto.deliveryPointLongitude),
    },
    packages: mappedPackages,
  };
};

/**
 * HTTP implementation of BatchServiceInterface communicating with Tequio.Api (/api/v1/batches).
 */
export class BatchService implements BatchServiceInterface {
  private readonly apiClient = createClient(new TokenStorage());

  public async getPublicActiveBatches(
    filter: PublicBatchFilter,
    signal?: AbortSignal
  ): Promise<PublicBatchPageResponse> {
    const response = await this.apiClient.get<BackendBatchPageDto>('/batches', {
      params: {
        categoryId: filter.categoryId,
        search: filter.search?.trim() || undefined,
        deliveryPointId: filter.deliveryPointId,
        page: filter.page ?? 1,
        pageSize: filter.pageSize ?? 12,
      },
      signal,
    });

    return {
      items: response.data.items.map(mapSummaryToPublicCatalogBatch),
      totalCount: response.data.totalCount,
      pageIndex: response.data.page,
      pageSize: response.data.pageSize,
    };
  }

  public async getActiveBatchesByProducer(
    _producerId: number,
    page: number,
    pageSize: number
  ): Promise<BatchPageResponse> {
    const response = await this.apiClient.get<BackendBatchPageDto>('/batches/producer', {
      params: { page: 1, pageSize: 100 },
    });

    const activeItems = response.data.items
      .filter(isActiveAndNotExpired)
      .map(mapSummaryToProducerBatch);

    const startIndex = (page - 1) * pageSize;
    return {
      items: activeItems.slice(startIndex, startIndex + pageSize),
      totalCount: activeItems.length,
      pageIndex: page,
      pageSize,
    };
  }

  public async getPastBatchesByProducer(
    _producerId: number,
    page: number,
    pageSize: number
  ): Promise<BatchPageResponse> {
    const response = await this.apiClient.get<BackendBatchPageDto>('/batches/producer', {
      params: { page: 1, pageSize: 100 },
    });

    const pastItems = response.data.items
      .filter((item) => !isActiveAndNotExpired(item))
      .map(mapSummaryToProducerBatch);

    const startIndex = (page - 1) * pageSize;
    return {
      items: pastItems.slice(startIndex, startIndex + pageSize),
      totalCount: pastItems.length,
      pageIndex: page,
      pageSize,
    };
  }

  public async getConfirmedBatchesByProducer(
    _producerId: number,
    page: number,
    pageSize: number
  ): Promise<BatchPageResponse> {
    const response = await this.apiClient.get<BackendBatchPageDto>('/batches/producer', {
      params: { page: 1, pageSize: 100 },
    });

    const confirmedItems = response.data.items
      .filter((item) => item.status.trim().toLowerCase() === 'confirmed')
      .map(mapSummaryToProducerBatch);

    const startIndex = (page - 1) * pageSize;
    return {
      items: confirmedItems.slice(startIndex, startIndex + pageSize),
      totalCount: confirmedItems.length,
      pageIndex: page,
      pageSize,
    };
  }

  public async getBatchById(batchId: number): Promise<ProducerBatch> {
    const response = await this.apiClient.get<BackendBatchDetailDto>(`/batches/${batchId}`);
    return mapDetailToProducerBatch(response.data);
  }

  public async createBatch(payload: SaveBatchPayload): Promise<ProducerBatch> {
    const requestBody = {
      baseProductId: payload.baseProductId,
      deliveryPointId: payload.deliveryPointId,
      batchName: payload.batchName,
      description: payload.description,
      minimumGoal: payload.minimumGoal,
      deadline: new Date(payload.deadline).toISOString(),
      packages: payload.packages.map((pkg) => ({
        packageName: pkg.packageName,
        content: pkg.content,
        price: pkg.price,
        availableQuantity: pkg.availableQuantity,
      })),
    };

    const response = await this.apiClient.post<{ batchId: number }>('/batches', requestBody);
    return this.getBatchById(response.data.batchId);
  }

  public async updateBatch(batchId: number, payload: SaveBatchPayload): Promise<ProducerBatch> {
    const requestBody = {
      baseProductId: payload.baseProductId,
      deliveryPointId: payload.deliveryPointId,
      batchName: payload.batchName,
      description: payload.description,
      minimumGoal: payload.minimumGoal,
      deadline: new Date(payload.deadline).toISOString(),
      packages: payload.packages.map((pkg) => ({
        packageId: pkg.packageId ?? null,
        packageName: pkg.packageName,
        content: pkg.content,
        price: pkg.price,
        availableQuantity: pkg.availableQuantity,
      })),
    };

    const response = await this.apiClient.put<BackendBatchDetailDto>(
      `/batches/${batchId}`,
      requestBody
    );
    return mapDetailToProducerBatch(response.data);
  }

  public async cancelBatch(batchId: number): Promise<void> {
    await this.apiClient.patch(`/batches/${batchId}/cancel`);
  }
}

export const batchService: BatchServiceInterface = new BatchService();
export default BatchService;
