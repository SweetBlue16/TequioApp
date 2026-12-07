import { batchService } from '../BatchService';
import { createClient } from '@/services/api';

jest.mock('@/services/api', () => ({
  createClient: jest.fn(() => ({ get: jest.fn(), post: jest.fn(), put: jest.fn(), patch: jest.fn() })),
}));

const http = jest.mocked(createClient).mock.results[0].value;
const payload = {
  baseProductId: 3, deliveryPointId: 9, batchName: 'Cosecha', description: 'Café',
  deadline: '2099-01-01T09:00:00-06:00', minimumGoal: 3,
  packages: [{ packageName: 'Bolsa', content: '1 kg', availableQuantity: 8, price: 75 }],
};
const detail = {
  ...payload, batchId: 1, status: 'Active', publicationDate: '2026-04-01T01:00:00',
  totalAvailableQuantity: 8, soldQuantity: 2, goalPercentage: 66.67,
  deliveryPointStreet: 'Sol', deliveryPointNumber: '4', deliveryPointNeighborhood: 'Centro',
  deliveryPointCity: 'Xalapa', deliveryPointLatitude: 19, deliveryPointLongitude: -96,
  packages: [{ ...payload.packages[0], packageId: 5 }],
};

describe('Producer batch API', () => {
  it('partitions expired and terminal batches before paginating and preserves goal markers', async () => {
    const items = [detail, { ...detail, deadline: '2000-01-01' }, { ...detail, batchId: 2 },
      ...['Confirmed', 'Completed', 'Cancelled', 'Expired'].map(status => ({ ...detail, status }))];
    http.get.mockResolvedValue({ data: { items } });

    const active = await batchService.getActiveBatchesByProducer(11, 2, 1);
    const past = await batchService.getPastBatchesByProducer(11, 1, 10);

    // Eight remaining packages and two sold make ten offered.
    expect(active).toMatchObject({ totalCount: 2, items: [{ id: 2, minimumGoalPercentage: 30,
      currentProgressPercentage: 20, goalReached: false, publicationDate: '31/03/2026' }] });
    expect(past.items.map(item => item.status)).toEqual(['expired', 'confirmed', 'completed', 'cancelled', 'expired']);
    expect(past.items[1].goalReached).toBe(true);
  });

  it('combines category, search and point and calculates progress from sold plus remaining units', async () => {
    const signal = new AbortController().signal;
    http.get.mockResolvedValueOnce({ data: { items: [detail], totalCount: 1, page: 1, pageSize: 12 } });

    const result = await batchService.getPublicActiveBatches({ search: '  Café ', categoryId: 5, deliveryPointId: 9 }, signal);

    expect(http.get).toHaveBeenLastCalledWith('/batches', { params: {
      search: 'Café', categoryId: 5, deliveryPointId: 9, page: 1, pageSize: 12,
    }, signal });
    expect(result.items).toEqual([expect.objectContaining({
      id: detail.batchId, currentProgressPercentage: 20, minimumGoalPercentage: 30,
      soldQuantity: 2, totalAvailableQuantity: 8,
    })]);
  });

  it('lists only confirmed batches before slicing the delivery queue', async () => {
    http.get.mockResolvedValueOnce({ data: { items: [detail, { ...detail, batchId: 6, status: ' Confirmed ' },
      { ...detail, batchId: 7, status: 'Cancelled' }] } });
    const list = await batchService.getConfirmedBatchesByProducer(4, 1, 6);
    expect(list).toMatchObject({ totalCount: 1, items: [{ id: 6, status: 'confirmed' }] });
  });

  it('publishes in UTC, reloads persisted packages and uses the same identity for mutations', async () => {
    http.post.mockResolvedValue({ data: { batchId: 1 } });
    http.get.mockResolvedValue({ data: detail });
    http.put.mockResolvedValue({ data: { ...detail, batchName: 'Nuevo' } });

    const saved = await batchService.createBatch(payload);
    const edited = await batchService.updateBatch(saved.id, { ...payload, batchName: 'Nuevo' });
    await batchService.cancelBatch(saved.id);

    expect(http.post).toHaveBeenCalledWith('/batches', { ...payload, deadline: '2099-01-01T15:00:00.000Z' });
    expect(saved).toMatchObject({ packages: [{ id: 5, unitPrice: 75 }],
      deliveryPoint: { addressSummary: 'Sol #4, Col. Centro, Xalapa', latitude: 19 } });
    expect(edited.batchName).toBe('Nuevo');
    expect(http.patch).toHaveBeenCalledWith('/batches/1/cancel');
  });
});
