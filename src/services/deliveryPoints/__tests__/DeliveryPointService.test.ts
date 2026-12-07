import axios from 'axios';
import { DeliveryPointService, MockDeliveryPointService } from '../DeliveryPointService';

const point = {
  name: 'Parque Central', street: 'Sol', number: '1', city: 'Xalapa', neighborhood: 'Centro',
  zipCode: '91000', businessHours: '08:00 - 16:00', latitude: 19.53, longitude: -96.92,
};

describe('Delivery point adapters', () => {
  it('keeps server diagnostics out of public errors for all operations', async () => {
    const client = axios.create();
    const failure = (status: number) => ({ isAxiosError: true, response: { status, data: 'internal' } });
    jest.spyOn(client, 'get').mockRejectedValueOnce(failure(401)).mockRejectedValueOnce(failure(404));
    jest.spyOn(client, 'post').mockRejectedValue(failure(400));
    jest.spyOn(client, 'put').mockRejectedValue(failure(403));
    jest.spyOn(client, 'patch').mockRejectedValue(new Error('internal'));
    const service = new DeliveryPointService(client);

    await expect(service.getDeliveryPoints(1, 10)).rejects.toThrow(/^Inicia sesión/);
    await expect(service.getDeliveryPointById(4)).rejects.toThrow(/^No se encontró/);
    await expect(service.createDeliveryPoint(point)).rejects.toThrow(/^Verifica/);
    await expect(service.updateDeliveryPoint({ ...point, id: 4 })).rejects.toThrow(/^Solo un administrador/);
    await expect(service.toggleDeliveryPointStatus(4, true)).rejects.toThrow(/^No se pudo completar/);
    expect(client.patch).toHaveBeenCalledWith('/delivery-points/4/active');
  });

  it('isolates in-memory catalogs and preserves identity through edits and status changes', async () => {
    jest.useFakeTimers();
    async function complete<T>(operation: Promise<T>) {
      jest.runAllTimers();
      return operation;
    }
    try {
      const catalog = new MockDeliveryPointService();
      const id = await complete(catalog.createDeliveryPoint(point));
      await complete(catalog.updateDeliveryPoint({ ...point, name: 'Parque Norte', id }));
      await complete(catalog.toggleDeliveryPointStatus(id, false));
      const saved = await complete(catalog.getDeliveryPointById(id));
      expect(saved).toMatchObject({ id, name: 'Parque Norte', references: null, isActive: false });
      expect((await complete(catalog.getDeliveryPoints(1, 1))).items).toEqual([saved]);
      await expect(complete(new MockDeliveryPointService().getDeliveryPointById(id))).rejects.toThrow(/No se encontró/);
    } finally {
      jest.useRealTimers();
    }
  });
});
