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
  readonly minimumGoalPercentage: number;
  readonly minimumGoalPackages: number;
  readonly currentProgressPercentage: number;
  readonly publicationDate: string;
  readonly startDate: string;
  readonly deadline: string;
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