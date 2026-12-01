import type { AxiosInstance } from 'axios';
import type {
  ProducerBatch,
  BatchPageResponse,
  SaveBatchPayload,
} from '@/types/batch/Batch';
import { MockBatchService } from './MockBatchService';

/**
 * Contract defining producer batch management and query operations.
 */
export interface BatchServiceInterface {
  getActiveBatchesByProducer(
    producerId: number,
    pageIndex: number,
    pageSize: number
  ): Promise<BatchPageResponse>;
  getPastBatchesByProducer(
    producerId: number,
    pageIndex: number,
    pageSize: number
  ): Promise<BatchPageResponse>;
  getBatchById(batchId: number): Promise<ProducerBatch>;
  createBatch(payload: SaveBatchPayload): Promise<number>;
  updateBatch(batchId: number, payload: SaveBatchPayload): Promise<void>;
  cancelBatch(batchId: number): Promise<void>;
}

/**
 * HTTP client implementation ready to connect with the REST API backend.
 */
export class BatchService implements BatchServiceInterface {
  private readonly client: AxiosInstance;

  constructor(client: AxiosInstance) {
    this.client = client;
  }

  async getActiveBatchesByProducer(
    producerId: number,
    pageIndex: number,
    pageSize: number
  ): Promise<BatchPageResponse> {
    const response = await this.client.get<BatchPageResponse>(
      `/batches/producers/${producerId}/active`,
      { params: { pageIndex, pageSize } }
    );
    return response.data;
  }

  async getPastBatchesByProducer(
    producerId: number,
    pageIndex: number,
    pageSize: number
  ): Promise<BatchPageResponse> {
    const response = await this.client.get<BatchPageResponse>(
      `/batches/producers/${producerId}/past`,
      { params: { pageIndex, pageSize } }
    );
    return response.data;
  }

  async getBatchById(batchId: number): Promise<ProducerBatch> {
    const response = await this.client.get<ProducerBatch>(`/batches/${batchId}`);
    return response.data;
  }

  async createBatch(payload: SaveBatchPayload): Promise<number> {
    const response = await this.client.post<{ batchId: number }>('/batches', payload);
    return response.data.batchId;
  }

  async updateBatch(batchId: number, payload: SaveBatchPayload): Promise<void> {
    await this.client.put(`/batches/${batchId}`, payload);
  }

  async cancelBatch(batchId: number): Promise<void> {
    await this.client.patch(`/batches/${batchId}/cancel`);
  }
}

export const batchService: BatchServiceInterface = new MockBatchService();