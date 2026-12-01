import type {
  ProducerBatch,
  BatchPageResponse,
  SaveBatchPayload,
} from '@/types/batch/Batch';
import type { BatchServiceInterface } from './BatchService';
import { INITIAL_MOCK_BATCHES } from './mockBatchesData';

/**
 * In-memory mock implementation allowing full UI testing before backend integration.
 */
export class MockBatchService implements BatchServiceInterface {
  private batches: ProducerBatch[] = [...INITIAL_MOCK_BATCHES];

  private simulateDelay(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, 250));
  }

  private paginate(
    items: readonly ProducerBatch[],
    pageIndex: number,
    pageSize: number
  ): BatchPageResponse {
    const startIndex = (pageIndex - 1) * pageSize;
    return {
      items: items.slice(startIndex, startIndex + pageSize),
      totalCount: items.length,
      pageIndex,
      pageSize,
    };
  }

  async getActiveBatchesByProducer(
    _producerId: number,
    pageIndex: number,
    pageSize: number
  ): Promise<BatchPageResponse> {
    await this.simulateDelay();
    const active = this.batches.filter(
      (b) => b.status === 'active' || b.status === 'confirmed'
    );
    return this.paginate(active, pageIndex, pageSize);
  }

  async getPastBatchesByProducer(
    _producerId: number,
    pageIndex: number,
    pageSize: number
  ): Promise<BatchPageResponse> {
    await this.simulateDelay();
    const past = this.batches.filter(
      (b) => b.status === 'completed' || b.status === 'expired' || b.status === 'cancelled'
    );
    return this.paginate(past, pageIndex, pageSize);
  }

  async getBatchById(batchId: number): Promise<ProducerBatch> {
    await this.simulateDelay();
    const found = this.batches.find((b) => b.id === batchId);
    if (!found) {
      throw new Error('No se encontró el lote solicitado.');
    }
    return found;
  }

  async createBatch(payload: SaveBatchPayload): Promise<number> {
    await this.simulateDelay();
    const nextId = this.batches.length > 0 ? Math.max(...this.batches.map((b) => b.id)) + 1 : 1;
    const totalCapacity = payload.packages.reduce((acc, pkg) => acc + pkg.availableQuantity, 0);
    const goalPercentage = totalCapacity > 0
      ? Math.round((payload.minimumGoal / totalCapacity) * 100)
      : 100;

    const created: ProducerBatch = {
      id: nextId,
      baseProductId: payload.baseProductId,
      productName: payload.batchName,
      productImageUrl: null,
      batchName: payload.batchName,
      description: payload.description,
      minimumGoalPercentage: goalPercentage,
      minimumGoalPackages: payload.minimumGoal,
      currentProgressPercentage: 0,
      publicationDate: new Date().toLocaleDateString('es-MX'),
      startDate: new Date().toLocaleDateString('es-MX'),
      deadline: payload.deadline,
      deliveryPoint: {
        id: payload.deliveryPointId,
        name: 'Punto de entrega autorizado',
        addressSummary: 'Xalapa, Ver.',
        latitude: 19.5274,
        longitude: -96.9234,
      },
      status: 'active',
      goalReached: false,
      packages: payload.packages.map((pkg, index) => ({
        id: index + 1,
        packageName: pkg.packageName,
        content: pkg.content,
        unitPrice: pkg.price,
        availableQuantity: pkg.availableQuantity,
        reservedQuantity: 0,
      })),
    };

    this.batches = [created, ...this.batches];
    return nextId;
  }

  async updateBatch(batchId: number, payload: SaveBatchPayload): Promise<void> {
    await this.simulateDelay();
    this.batches = this.batches.map((b) =>
      b.id === batchId
        ? {
            ...b,
            batchName: payload.batchName,
            productName: payload.batchName,
            description: payload.description,
            minimumGoalPackages: payload.minimumGoal,
            deadline: payload.deadline,
            deliveryPoint: { ...b.deliveryPoint, id: payload.deliveryPointId },
          }
        : b
    );
  }

  async cancelBatch(batchId: number): Promise<void> {
    await this.simulateDelay();
    this.batches = this.batches.map((b) =>
      b.id === batchId ? { ...b, status: 'cancelled', goalReached: false } : b
    );
  }
}