import { createClient } from '@/services/api';
import { dashboardService } from '@/services/reports/dashboardService';
import { orderService } from '@/services/orders/OrderService';

jest.mock('@/services/api', () => ({ createClient: jest.fn(() => ({ get: jest.fn() })) }));
const [dashboard, orders] = jest.mocked(createClient).mock.results.map(result => result.value);

describe('Dashboard HTTP contracts', () => {
  it('queries the entire last day and forwards cancellation to the authenticated endpoint', async () => {
    const signal = new AbortController().signal;
    const response = { summary: { soldPackageCount: 5 }, breakdown: [] };
    dashboard.get.mockResolvedValue({ data: response });

    const result = await dashboardService.metrics('admin', { startDate: '2031-06-01', endDate: '2031-06-15' }, signal);

    expect(result).toEqual(response);
    expect(dashboard.get).toHaveBeenCalledWith('/metrics/admin', {
      params: { startDate: '2031-06-01', endDate: '2031-06-15T23:59:59.997' }, signal,
    });
  });

  it.each(['sales', 'receipt'])('saves the %s PDF and releases its temporary URL', async kind => {
    const blob = new Blob(['%PDF-'], { type: 'application/pdf' });
    const client = kind === 'sales' ? dashboard : orders;
    client.get.mockResolvedValue({ data: blob });
    const create = Object.getOwnPropertyDescriptor(URL, 'createObjectURL');
    const revoke = Object.getOwnPropertyDescriptor(URL, 'revokeObjectURL');
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: jest.fn(() => 'blob:test-pdf') });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: jest.fn() });
    let filename = '';
    const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      filename = this.download;
    });
    jest.useFakeTimers();
    try {
      if (kind === 'sales') {
        await dashboardService.sales({ endDate: '2031-06-15' });
        expect(client.get).toHaveBeenCalledWith('/reports/sales', {
          params: { endDate: '2031-06-15T23:59:59.997' }, responseType: 'blob',
        });
      } else {
        await orderService.downloadReceipt(42);
        expect(client.get).toHaveBeenCalledWith('/reports/receipts/42', { responseType: 'blob' });
      }

      expect(URL.createObjectURL).toHaveBeenCalledWith(blob);
      expect(filename).toBe(kind === 'sales' ? 'reporte-ventas.pdf' : 'comprobante-42.pdf');
      jest.runOnlyPendingTimers();
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:test-pdf');
    } finally {
      click.mockRestore();
      jest.useRealTimers();
      if (create) Object.defineProperty(URL, 'createObjectURL', create);
      else Reflect.deleteProperty(URL, 'createObjectURL');
      if (revoke) Object.defineProperty(URL, 'revokeObjectURL', revoke);
      else Reflect.deleteProperty(URL, 'revokeObjectURL');
    }
  });
});
