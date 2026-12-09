import { dashboardService } from '@/services/reports/dashboardService';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { batch } from '@/test/fixtures/producerBatch';
import { batchService } from '@/services/batches/BatchService';
import { createClient } from '@/services/api';
import { ROUTES } from '@/constants/routes';
import MyPurchases from '@/pages/buyer/MyPurchases/MyPurchases';
import ValidateDeliveries from '../ValidateDeliveries/ValidateDeliveries';
import BatchDeliveryValidation from '../BatchDeliveryValidation/BatchDeliveryValidation';

jest.mock('@/services/api', () => {
  const http = { get: jest.fn(), post: jest.fn(), patch: jest.fn() };
  return { createClient: jest.fn(() => http) };
});
jest.mock('@/contexts/AuthContext', () => ({
  useSession: () => ({ session: { userId: 4 }, profile: { firstName: 'Ana', paternalLastName: 'Sol' } }),
}));
jest.mock('@/components/common/MapboxPicker', () => ({ MapboxPicker: () => null }));

const http = jest.mocked(createClient).mock.results[0].value;
const confirmed = { ...batch(2, 'Cosecha'), status: 'confirmed' as const };
const delivery = { batchId: 2, buyerId: 7, orderId: 9, buyerFullName: 'Ana Sol', deliveryCode: 'TQ-ABC',
  totalPaid: 40, packages: [{ packageName: 'Bolsa', quantity: 2, unitPrice: 20, subtotal: 40 }] };

function open(path: string) {
  render(<MemoryRouter initialEntries={[path]}><Routes>
    <Route path={ROUTES.BUYER.MY_PURCHASES} element={<MyPurchases />} />
    <Route path={ROUTES.PRODUCER.VALIDATE_DELIVERY} element={<ValidateDeliveries />} />
    <Route path={ROUTES.PRODUCER.VALIDATE_DELIVERY_DETAIL} element={<BatchDeliveryValidation />} />
  </Routes></MemoryRouter>);
}
async function click(name: string | RegExp) {
  fireEvent.click(await screen.findByRole('button', { name }));
}

describe('Delivery and purchase history', () => {
  afterEach(() => { jest.restoreAllMocks(); http.get.mockReset(); http.post.mockReset(); });

  it('offers a retryable manifest download for the selected confirmed batch', async () => {
    jest.spyOn(batchService, 'getBatchById').mockResolvedValue(confirmed);
    http.get.mockResolvedValue({ data: { items: [], totalPaidOrders: 0, deliveredOrders: 0 } });
    const download = jest.spyOn(dashboardService, 'manifest').mockRejectedValueOnce(new Error()).mockResolvedValue();
    open('/panel-vendedor/validar-entrega/2');
    await click('Descargar manifiesto XLSX');
    expect(await screen.findByText('No pudimos descargar el manifiesto de entrega.')).toBeVisible();
    await click('Descargar manifiesto XLSX');
    expect(download).toHaveBeenCalledTimes(2);
    expect(download).toHaveBeenLastCalledWith(2);
  });

  it('previews a delivery and refreshes delivered packages only after confirmation', async () => {
    jest.spyOn(batchService, 'getBatchById').mockResolvedValue(confirmed);
    jest.spyOn(batchService, 'getConfirmedBatchesByProducer').mockResolvedValue({
      items: [confirmed], pageIndex: 1, pageSize: 6, totalCount: 1,
    });
    http.get.mockResolvedValueOnce({ data: { totalPaidOrders: 1, deliveredOrders: 0, items: [] } })
      .mockResolvedValueOnce({ data: { totalPaidOrders: 1, deliveredOrders: 1,
        items: [{ ...delivery, deliveryValidationDate: '2026-03-04T14:00:00Z' }] } });
    http.post.mockRejectedValueOnce({ isAxiosError: true, response: { status: 404 } })
      .mockResolvedValueOnce({ data: delivery }).mockResolvedValueOnce({ data: delivery });
    open(ROUTES.PRODUCER.VALIDATE_DELIVERY);
    await click('Ver detalle del lote Cosecha');
    await click('Validar código');
    expect(await screen.findByText(/Ingresa el código de entrega/)).toBeVisible();
    const input = screen.getByPlaceholderText(/TQ-/);
    fireEvent.change(input, { target: { value: 'tq-abc' } });
    await click('Validar código');
    await screen.findByRole('alert');
    await click('Validar código');
    const preview = await screen.findByRole('dialog', { name: /Confirmar entrega física/ });
    expect(within(preview).getByText(/Ana Sol/)).toBeVisible();
    expect(http.post).toHaveBeenLastCalledWith('/orders/preview-delivery', { deliveryCode: 'TQ-ABC', batchId: 2 });
    fireEvent.click(within(preview).getByRole('button', { name: 'Confirmar entrega' }));
    expect(await screen.findByRole('dialog', { name: /registró correctamente/ })).toBeVisible();
    expect(http.post).toHaveBeenLastCalledWith('/orders/validate-delivery', { deliveryCode: 'TQ-ABC' });
    expect(http.get).toHaveBeenLastCalledWith('/orders/batch/2/deliveries');
    expect(await screen.findByText('Ana Sol')).toBeInTheDocument();
  });

  it('reports a rejected confirmation and leaves the delivered list unchanged', async () => {
    jest.spyOn(batchService, 'getBatchById').mockResolvedValue(confirmed);
    http.get.mockResolvedValue({ data: { totalPaidOrders: 1, deliveredOrders: 0, items: [] } });
    http.post.mockResolvedValueOnce({ data: delivery }).mockRejectedValueOnce({
      isAxiosError: true, response: { status: 403 },
    });
    open(ROUTES.PRODUCER.VALIDATE_DELIVERY_DETAIL.replace(':id', '2'));
    const code = await screen.findByPlaceholderText(/TQ-/);
    fireEvent.change(code, { target: { value: delivery.deliveryCode } });
    await click('Validar código');
    await click('Confirmar entrega');
    expect(await screen.findByText(/No tienes permiso/)).toBeVisible();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(http.get).toHaveBeenCalledTimes(1);
  });

  it('filters purchase history and opens a receipt containing persisted package details', async () => {
    const receipt = { ...delivery, transactionDate: '2026-01-02T18:00:00Z', deliveryStatus: 'Delivered',
      paymentStatus: 'Paid', baseProductName: 'Café', batchName: 'Cosecha', producerName: 'Productor',
      deliveryPointName: 'Mercado', deliveryPointAddress: 'Centro', details: [{ packageName: 'Bolsa',
        quantity: 2, unitPrice: 20, packageId: 3, content: '500 g' }] };
    http.get.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ data: [receipt,
      { ...receipt, orderId: 10, batchName: 'Segunda', deliveryStatus: 'Pending' }] });
    open(ROUTES.BUYER.MY_PURCHASES);
    await click('Reintentar');
    await screen.findByText(/Café — Cosecha/);
    await click('Pendientes de entrega');
    expect(screen.queryByText(/Café — Cosecha/)).toBeNull();
    await click('Entregadas');
    expect(screen.queryByText(/Café — Segunda/)).toBeNull();
    await click('Ver comprobante');
    expect(await screen.findByText('TQ-ABC')).toBeVisible();
    expect(screen.getByText(/Bolsa/)).toBeVisible();
    await click('Volver al listado de mis compras');
    await click(/Todas/);
    expect(screen.getAllByRole('button', { name: 'Ver comprobante' })).toHaveLength(2);
    expect(http.get).toHaveBeenCalledWith('/orders/me');
  });
});
