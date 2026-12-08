import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import type { PropsWithChildren } from 'react';
import { batch } from '@/test/fixtures/producerBatch';
import { batchService } from '@/services/batches/BatchService';
import { OrderRequestError, orderService } from '@/services/orders/OrderService';
import { ROUTES } from '@/constants/routes';
import MyPurchases from '@/pages/buyer/MyPurchases/MyPurchases';
import BatchCheckout from '../BatchCheckout';
import BatchDetail from '../BatchDetail';

jest.mock('@/components/common/MapboxPicker', () => ({ MapboxPicker: () => null }));
const profile = { firstName: 'Ana', paternalLastName: 'Sol' };
let identity: number | null = 1;
jest.mock('@/contexts/AuthContext', () => ({
  useSession: () => ({ profile, session: identity ? { userId: identity } : null }),
}));
const confirmCardPayment = jest.fn();
const element = {};
jest.mock('@stripe/react-stripe-js', () => ({
  Elements: ({ children }: PropsWithChildren) => children,
  CardElement: () => <span>Tarjeta de prueba</span>,
  useStripe: () => ({ confirmCardPayment }),
  useElements: () => ({ getElement: () => element }),
}));

const pkg = { id: 3, packageName: 'Bolsa de café', availableQuantity: 1, content: '500 g', unitPrice: 79 };
const coffee = { ...batch(2, 'Cosecha de otoño'), producerId: 4, packages: [pkg] };
const order = {
  orderId: 17,
  deliveryCode: 'TQ-17',
  totalPaid: 79,
  paymentIntentId: 'pi_test',
  clientSecret: 'local_fixture',
  paymentStatus: 'requires_payment_method',
  message: 'OK',
};

function open(path = '/catalogo/lotes/2') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path={ROUTES.PUBLIC.BATCH_DETAIL} element={<BatchDetail />} />
        <Route path={ROUTES.PUBLIC.BATCH_CHECKOUT} element={<BatchCheckout />} />
        <Route path={ROUTES.BUYER.MY_PURCHASES} element={<MyPurchases />} />
        <Route path={ROUTES.AUTH.LOGIN} element={<h1>Acceso requerido</h1>} />
      </Routes>
    </MemoryRouter>
  );
}

async function click(name: string | RegExp) {
  fireEvent.click(await screen.findByRole('button', { name }));
}

describe('Public detail and buyer checkout', () => {
  beforeEach(() => {
    identity = 1;
    confirmCardPayment.mockReset();
    jest.spyOn(batchService, 'getBatchById').mockResolvedValue(coffee);
  });
  afterEach(() => jest.restoreAllMocks());

  it.each(['expired', 'sold out'] as const)('disables reservation when the batch is %s', async condition => {
    jest.spyOn(batchService, 'getBatchById').mockResolvedValue(
      condition === 'expired'
        ? { ...coffee, status: 'expired' }
        : { ...coffee, packages: [{ ...pkg, availableQuantity: 0 }] }
    );
    open();
    expect(await screen.findByRole('button', { name: 'No disponible' })).toBeDisabled();
    expect(screen.getByText(pkg.content)).toBeVisible();
  });

  it('requires a buyer session and preserves retry on connection failure', async () => {
    identity = null;
    jest.spyOn(batchService, 'getBatchById').mockRejectedValueOnce(new Error('offline'));
    open();
    await click('Reintentar');
    await click('Apartar');
    expect(
      await screen.findByRole('heading', { name: 'Únete a Tequio para apartar tu paquete' })
    ).toBeVisible();
    await click('Ya tengo cuenta, iniciar sesión');
    expect(await screen.findByText('Acceso requerido')).toBeVisible();
  });

  it('rejects attempts to reserve an owned batch', async () => {
    identity = coffee.producerId;
    open();
    await click('Apartar');
    expect(await screen.findByText(/Es tu propio producto/)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Continuar al pago' })).toBeNull();
  });

  it('keeps payment controls unavailable when a direct checkout link fails to load', async () => {
    jest.spyOn(batchService, 'getBatchById').mockRejectedValue(new Error('offline'));
    open('/catalogo/lotes/2/apartar');
    expect(await screen.findByText(/No pudimos cargar este lote/)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Continuar al pago' })).toBeNull();
  });

  it('guards the checkout URL for an owner before showing payment controls', async () => {
    identity = coffee.producerId;
    open('/catalogo/lotes/2/apartar');
    expect(await screen.findByText(/propio lote/)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Continuar al pago' })).toBeNull();
  });

  it('refreshes inventory on a checkout conflict and blocks an expired reservation', async () => {
    jest
      .spyOn(batchService, 'getBatchById')
      .mockResolvedValueOnce(coffee)
      .mockResolvedValueOnce({ ...coffee, status: 'expired' });
    const reserve = jest
      .spyOn(orderService, 'createOrder')
      .mockRejectedValueOnce(new OrderRequestError('Lote vencido', 409));
    open('/catalogo/lotes/2/apartar');
    await click(/Aumentar cantidad/);
    await click('Continuar al pago');
    expect(await screen.findByText(/ya no está disponible/)).toBeVisible();
    expect(reserve).toHaveBeenCalledTimes(1);
    expect(confirmCardPayment).not.toHaveBeenCalled();
  });

  it('starts a new reservation only after the API confirms stock release on card decline', async () => {
    const reserve = jest.spyOn(orderService, 'createOrder').mockResolvedValue(order);
    const reconcile = jest.spyOn(orderService, 'confirmOrderPayment')
      .mockRejectedValue(new OrderRequestError('Apartado liberado', 410));
    confirmCardPayment.mockResolvedValue({ error: { payment_intent: { id: 'pi_declined' }, message: 'Rechazada' } });
    open('/catalogo/lotes/2/apartar');
    await click(/Aumentar cantidad/);
    await click('Continuar al pago');
    fireEvent.change(await screen.findByPlaceholderText(/Sofía/), { target: { value: 'Ana Sol' } });

    await click('Validar pago');
    expect(reconcile).toHaveBeenCalledWith(order.orderId, 'pi_declined');
    await click('Continuar al pago');
    expect(reserve).toHaveBeenCalledTimes(2);
  });

  it('offers the downloadable file only for eligible purchases and permits a failed download to be retried', async () => {
    const purchase = {
      orderId: 9, orderFolio: 'TQ-9', batchId: 2, batchName: 'Cosecha', baseProductName: 'Café',
      producerName: 'Ana', deliveryPointName: 'Xalapa', deliveryPointAddress: 'Centro',
      transactionDateIso: '2026-05-03', formattedTransactionDate: '3 de mayo', totalPaid: 40,
      paymentStatus: 'Paid', paymentReference: null, deliveryCode: null, deliveryStatus: 'Delivered',
      deliveryValidationDate: null, details: [], receiptAvailable: true,
    };
    jest.spyOn(orderService, 'getMyOrders').mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue([purchase, { ...purchase, orderId: 10, orderFolio: 'TQ-10', deliveryStatus: 'Pending', receiptAvailable: false }]);
    const download = jest.spyOn(orderService, 'downloadReceipt').mockRejectedValueOnce(new Error('offline')).mockResolvedValue();
    open('/mis-compras');

    await click('Reintentar');
    await screen.findByText('TQ-9');
    await click('Pendientes de entrega');
    expect(screen.queryByText('TQ-9')).toBeNull();
    await click('Ver comprobante');
    expect(screen.queryByRole('button', { name: 'Descargar comprobante PDF' })).toBeNull();
    await click('Volver al listado de mis compras');
    await click('Entregadas');
    await click('Ver comprobante');
    await click('Descargar comprobante PDF');
    expect(await screen.findByText('No pudimos descargar el comprobante.')).toBeVisible();
    await click('Descargar comprobante PDF');
    expect(download).toHaveBeenCalledTimes(2);
    expect(download).toHaveBeenLastCalledWith(9);
  });

  it('enforces inventory, retries payment and issues one receipt after the server confirms', async () => {
    const reserve = jest.spyOn(orderService, 'createOrder').mockResolvedValue(order);
    const confirm = jest.spyOn(orderService, 'confirmOrderPayment').mockResolvedValue();
    let resolvePayment!: (result: unknown) => void;
    confirmCardPayment
      .mockResolvedValueOnce({ error: { message: 'Pago rechazado' } })
      .mockResolvedValueOnce({ paymentIntent: { status: 'processing' } })
      .mockRejectedValueOnce(new Error('offline'))
      .mockImplementationOnce(
        () =>
          new Promise(resolve => {
            resolvePayment = resolve;
          })
      );
    open();
    await click('Apartar');
    expect(await screen.findByRole('button', { name: 'Continuar al pago' })).toBeDisabled();
    await click(/Aumentar cantidad/);
    expect(screen.getByRole('button', { name: /Aumentar cantidad/ })).toBeDisabled();
    await click(/Disminuir cantidad/);
    await click(/Aumentar cantidad/);
    await click('Continuar al pago');
    expect(reserve).toHaveBeenCalledWith({ batchId: 2, packages: [{ packageId: 3, quantity: 1 }] });
    await click('Regresar al paso anterior');
    await click('Continuar al pago');
    await click('Validar pago');
    expect(await screen.findByText(/Ingresa el nombre/)).toBeVisible();
    fireEvent.change(await screen.findByPlaceholderText(/Sofía/), { target: { value: 'Ana Sol' } });
    await click('Validar pago');
    expect(await screen.findByText('Pago rechazado')).toBeVisible();
    await click('Validar pago');
    expect(await screen.findByText(/El pago no pudo completarse/)).toBeVisible();
    await click('Validar pago');
    expect(await screen.findByText(/Ocurrió un error al procesar/)).toBeVisible();
    expect(confirm).not.toHaveBeenCalled();
    await click('Validar pago');
    expect(screen.getByRole('button', { name: /Confirmando pago/ })).toBeDisabled();
    resolvePayment({ paymentIntent: { status: 'succeeded', id: 'pi_test' } });
    expect(await screen.findByRole('region', { name: 'Comprobante de compra confirmada' })).toBeVisible();
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(confirm).toHaveBeenCalledWith(17, 'pi_test');
    expect(reserve).toHaveBeenCalledTimes(1);
    expect(confirmCardPayment).toHaveBeenLastCalledWith('local_fixture', {
      payment_method: { card: element, billing_details: { name: 'Ana Sol' } },
    });
    jest.spyOn(orderService, 'getMyOrders').mockResolvedValue([]);
    await click('Ver mis compras');
    expect(await screen.findByText(/Aún no tienes apartados/)).toBeVisible();
  });
});