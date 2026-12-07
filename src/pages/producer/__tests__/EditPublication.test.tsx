import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ROUTES } from '@/constants/routes';
import { batch } from '@/test/fixtures/producerBatch';
import { ProductService } from '@/services/products/ProductService';
import { batchService } from '@/services/batches/BatchService';
import { deliveryPointService } from '@/services/deliveryPoints/DeliveryPointService';
import EditBatch from '../EditBatch/EditBatch';

jest.mock('@/contexts/AuthContext', () => ({ useSession: () => ({ session: { userId: 7 } }) }));
jest.mock('@/components/common/MapboxPicker', () => ({ MapboxPicker: () => null }));

const lot = { ...batch(6, 'Cosecha'), description: 'Café regional', deadline: '28/11/2099, 04:30 p. m.',
  packages: [{ id: 10, packageName: 'Bolsa', unitPrice: 50, content: '500 g', availableQuantity: 8 }] };
const point = { id: 1, name: 'Mercado', street: 'Sol', number: '12', neighborhood: 'Centro',
  zipCode: '91000', city: 'Xalapa', references: null, businessHours: '09:00 - 16:00',
  latitude: 19.53, longitude: -96.92, isActive: true };
function open(id = '6') {
  render(<MemoryRouter initialEntries={[ROUTES.PRODUCER.EDIT_BATCH.replace(':id', id)]}><Routes>
    <Route path={ROUTES.PRODUCER.EDIT_BATCH} element={<EditBatch />} />
    <Route path={ROUTES.PRODUCER.BATCHES} element={<h1>Mis lotes</h1>} />
  </Routes></MemoryRouter>);
}
async function click(name: string) {
  fireEvent.click(await screen.findByRole('button', { name }));
}

describe('Producer batch editor', () => {
  beforeEach(() => {
    jest.spyOn(batchService, 'getBatchById').mockResolvedValue(lot);
    jest.spyOn(ProductService.prototype, 'getProductsByProducer').mockResolvedValue({
      products: [{ id: 6, name: 'Café', measurementUnit: 'kg' }],
    });
    jest.spyOn(deliveryPointService, 'getDeliveryPoints').mockResolvedValue({
      items: [point], totalCount: 1, pageIndex: 1, pageSize: 100,
    });
  });
  afterEach(() => jest.restoreAllMocks());

  it('keeps persisted package identifiers and the edited deadline through validation and retry', async () => {
    const save = jest.spyOn(batchService, 'updateBatch').mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(lot);
    open();
    await screen.findByDisplayValue('Cosecha');
    await click('Volver al paso anterior');
    await click('Elegir Café');
    const name = await screen.findByLabelText(/Nombre descriptivo/);
    expect(name).toHaveValue('Cosecha');
    expect(screen.getByLabelText(/Fecha y hora límite/)).toHaveValue('2099-11-28T16:30');
    fireEvent.change(name, { target: { value: 'Segunda cosecha' } });
    await click('Aceptar');
    expect(await screen.findByText('Bolsa')).toBeVisible();
    await click('Volver al paso anterior');
    expect(screen.getByLabelText(/Nombre descriptivo/)).toHaveValue('Segunda cosecha');
    await click('Aceptar');
    await click('Aceptar');
    await click('Guardar');
    expect(await screen.findByRole('alert')).toBeVisible();
    await click('Guardar');
    expect(await screen.findByText(/se guardaron correctamente/)).toBeVisible();
    expect(save).toHaveBeenLastCalledWith(6, expect.objectContaining({
      batchName: 'Segunda cosecha', deliveryPointId: 1,
      packages: [{ packageId: 10, packageName: 'Bolsa', content: '500 g', price: 50, availableQuantity: 8 }],
    }));
  });

  it('preserves an ISO deadline and reports a failed pickup-point lookup', async () => {
    jest.spyOn(batchService, 'getBatchById').mockResolvedValue({ ...lot, deadline: '2099-11-28T22:30:00Z' });
    jest.spyOn(deliveryPointService, 'getDeliveryPoints').mockRejectedValue(new Error('offline'));
    open();
    expect(await screen.findByDisplayValue('Cosecha')).toBeVisible();
    expect(screen.getByLabelText(/Fecha y hora límite/)).toHaveValue('2099-11-28T16:30');
    expect(await screen.findByText(/No se pudieron cargar los puntos/)).toBeVisible();
  });

  it('returns invalid edit links to inventory without requesting a batch', async () => {
    open('invalid');
    expect(await screen.findByText('Mis lotes')).toBeVisible();
    expect(batchService.getBatchById).not.toHaveBeenCalled();
  });
});
