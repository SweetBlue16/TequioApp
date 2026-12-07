import { createClient } from '@/services/api';
import { orderService } from '../OrderService';

jest.mock('@/services/api', () => ({
  createClient: jest.fn(() => ({ get: jest.fn(), post: jest.fn(), patch: jest.fn() })),
}));
const http = jest.mocked(createClient).mock.results[0].value;
const request = { batchId: 8, packages: [{ packageId: 2, quantity: 1 }] };

describe('Order HTTP contracts', () => {
  it('sends only the selected quantities and confirms the reserved identity', async () => {
    http.post.mockResolvedValue({ data: { orderId: 12, deliveryCode: 'TQ-12', totalPaid: '40.50',
      clientSecret: 'fixture', paymentIntentId: 'pi_order', paymentStatus: 'requires_payment_method' } });

    const pending = await orderService.createOrder(request);
    await orderService.confirmOrderPayment(pending.orderId, pending.paymentIntentId);

    expect(http.post).toHaveBeenCalledWith('/orders', { ...request, paymentReference: null });
    expect(pending.totalPaid).toBe(40.5);
    expect(http.patch).toHaveBeenCalledWith('/orders/12/confirm-payment', { paymentIntentId: 'pi_order' });
  });

  it.each([
    [401, 'sesión'], [403, 'permiso'], [409, ''], [402, 'pago'], [404, 'código'],
  ] as const)('preserves status %i for actionable checkout errors', async (status, fragment) => {
    http.post.mockRejectedValueOnce({ isAxiosError: true, response: { status } });
    await expect(orderService.createOrder(request)).rejects.toMatchObject({
      statusCode: status, message: expect.stringContaining(fragment),
    });
  });

  it('keeps internal server diagnostics out of receipts and buyer-facing errors', async () => {
    http.patch.mockRejectedValueOnce({ isAxiosError: true, response: { status: 500, data: { detail: 'private diagnostic' } } });
    await expect(orderService.confirmOrderPayment(4, 'pi_local')).rejects.toThrow(/^No pudimos completar/);
  });

  it('returns a controlled message after an unreachable delivery or payment service', async () => {
    http.get.mockRejectedValueOnce(new Error('private diagnostic'));
    http.post.mockRejectedValueOnce(new Error('private diagnostic'));
    http.patch.mockRejectedValueOnce(new Error('private diagnostic'));
    for (const operation of [
      () => orderService.getBatchConfirmedDeliveries(1), () => orderService.confirmPhysicalDelivery('TQ-123'),
      () => orderService.confirmOrderPayment(1, 'pi_local'),
    ]) {
      await expect(operation()).rejects.toThrow(/^No pudimos completar/);
    }
  });
});
