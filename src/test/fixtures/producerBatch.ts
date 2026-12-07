import type { ProducerBatch } from '@/types/batch/Batch';

export function batch(id: number, batchName: string): ProducerBatch {
  return {
    id, batchName, baseProductId: id, productName: batchName, productImageUrl: null,
    description: '', minimumGoalPercentage: 75, minimumGoalPackages: 3,
    currentProgressPercentage: 25, publicationDate: '2026-01-01', startDate: '2026-01-01',
    deadline: '2099-01-01', status: 'active', goalReached: false,
    deliveryPoint: { id: 1, name: 'Centro', addressSummary: 'Centro', latitude: 19, longitude: -96 },
    packages: [],
  };
}
