/**
 * Lifecycle classification for producer batches.
 */
export type BatchStatus = 'active' | 'confirmed' | 'completed' | 'expired' | 'cancelled';

/**
 * Closed package presentation belonging to a specific batch (RN-01).
 */
export interface BatchPackage {
  readonly id: number;
  readonly packageName: string;
  readonly content: string;
  readonly unitPrice: number;
  readonly availableQuantity: number;
  readonly reservedQuantity?: number;
}

/**
 * Geographic location summary attached to a batch delivery point (RN-02).
 */
export interface BatchDeliveryLocation {
  readonly id: number;
  readonly name: string;
  readonly addressSummary: string;
  readonly businessHours?: string;
  readonly references?: string | null;
  readonly latitude: number;
  readonly longitude: number;
}

/**
 * Complete domain representation of a producer batch.
 */
export interface ProducerBatch {
  readonly id: number;
  readonly baseProductId: number;
  readonly productName: string;
  readonly productImageUrl: string | null;
  readonly batchName: string;
  readonly description: string;
  readonly producerId?: number;
  readonly producerName?: string;
  readonly producerLocality?: string | null;
  readonly measurementUnit?: string;
  readonly minimumGoalPercentage: number;
  readonly minimumGoalPackages: number;
  readonly currentProgressPercentage: number;
  readonly publicationDate: string;
  readonly startDate: string;
  readonly deadline: string;
  readonly deadlineIso?: string;
  readonly deliveryPoint: BatchDeliveryLocation;
  readonly status: BatchStatus;
  readonly goalReached: boolean;
  readonly packages: readonly BatchPackage[];
}

/**
 * Paginated response contract for producer batch listings.
 */
export interface BatchPageResponse {
  readonly items: readonly ProducerBatch[];
  readonly totalCount: number;
  readonly pageIndex: number;
  readonly pageSize: number;
}

/**
 * Payload for creating a new closed package inside a batch form.
 */
export interface CreateBatchPackagePayload {
  readonly packageId?: number;
  readonly packageName: string;
  readonly content: string;
  readonly price: number;
  readonly availableQuantity: number;
}

/**
 * Payload for creating or updating a producer batch.
 */
export interface SaveBatchPayload {
  readonly baseProductId: number;
  readonly deliveryPointId: number;
  readonly batchName: string;
  readonly description: string;
  readonly minimumGoal: number;
  readonly deadline: string;
  readonly packages: readonly CreateBatchPackagePayload[];
}

/**
 * Public catalog representation of an active batch returned by GET /api/v1/batches.
 */
export interface PublicCatalogBatch {
  readonly id: number;
  readonly batchName: string;
  readonly description: string;
  readonly minimumGoal: number;
  readonly soldQuantity: number;
  readonly goalPercentage: number;
  readonly totalAvailableQuantity: number;
  readonly packageCount: number;
  readonly minPackagePrice: number | null;
  readonly deadline: string;
  readonly publicationDate: string;
  readonly baseProductId: number;
  readonly baseProductName: string;
  readonly baseProductShortDescription: string;
  readonly baseProductImageUrl: string | null;
  readonly measurementUnit: string;
  readonly categoryId: number;
  readonly categoryName: string;
  readonly producerId: number;
  readonly producerName: string;
  readonly deliveryPointId: number;
  readonly deliveryPointName: string;
  readonly deliveryPointCity: string;
  readonly deliveryPointNeighborhood: string;
  readonly currentProgressPercentage: number;
  readonly minimumGoalPercentage: number;
}

/**
 * Filter parameters for querying active public batches.
 */
export interface PublicBatchFilter {
  readonly categoryId?: number;
  readonly search?: string;
  readonly deliveryPointId?: number;
  readonly page?: number;
  readonly pageSize?: number;
}

/**
 * Paginated response contract for public active batch listings.
 */
export interface PublicBatchPageResponse {
  readonly items: readonly PublicCatalogBatch[];
  readonly totalCount: number;
  readonly pageIndex: number;
  readonly pageSize: number;
}