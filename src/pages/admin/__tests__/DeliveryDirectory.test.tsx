import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ROUTES } from '@/constants/routes';
import { createClient } from '@/services/api';
import { reverseGeocodeCoordinates } from '@/utils/deliveryPointGeocoding';
import AddDeliveryPoint from '../AddDeliveryPoint/AddDeliveryPoint';
import EditDeliveryPoint from '../EditDeliveryPoint/EditDeliveryPoint';
import DeliveryPoints from '../DeliveryPoints/DeliveryPoints';

jest.mock('@/services/api', () => ({
  createClient: jest.fn(() => ({ get: jest.fn(), post: jest.fn(), put: jest.fn(), patch: jest.fn() })),
}));
jest.mock('@/components/common/MapboxPicker', () => ({ MapboxPicker: () => null }));
jest.mock('@/config/mapbox', () => ({ getMapboxAccessToken: () => 'test-only' }));

const http = jest.mocked(createClient).mock.results[0].value;
const point = {
  id: 9, name: 'Mercado', street: 'Sol', number: '4', neighborhood: 'Centro',
  zipCode: '91000', city: 'Xalapa', latitude: 19.53, longitude: -96.92,
  businessHours: '08:00 - 16:00', references: null, isActive: true,
};
const originalFetch = globalThis.fetch;
const fetchMap = jest.fn();

function openDirectory() {
  const paths = ROUTES.ADMIN;
  http.get.mockImplementation(async (path: string) => ({
    data: path.endsWith('/9') ? point : { items: [point], totalCount: 1, pageIndex: 1, pageSize: 10 },
  }));
  render(<MemoryRouter initialEntries={[paths.DELIVERY_POINTS]}><Routes>
    <Route path={paths.DELIVERY_POINTS} element={<DeliveryPoints />} />
    <Route path={paths.NEW_DELIVERY_POINT} element={<AddDeliveryPoint />} />
    <Route path={paths.EDIT_DELIVERY_POINT} element={<EditDeliveryPoint />} />
  </Routes></MemoryRouter>);
}

async function click(name: string | RegExp) {
  fireEvent.click(await screen.findByRole('button', { name }));
}

function fill(label: RegExp, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

describe('Delivery point administration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    globalThis.fetch = fetchMap.mockReset();
  });
  afterEach(() => { globalThis.fetch = originalFetch; });

  it('autocompletes a regional address and submits only after confirmation', async () => {
    fetchMap.mockResolvedValue({ ok: true, json: async () => ({ features: [{
      text: 'Juárez', center: [-96.92, 19.53], context: [
        { id: 'postcode.1', text: '91000' }, { id: 'place.1', text: 'Xalapa' },
        { id: 'neighborhood.1', text: 'Centro' },
      ],
    }] }) });
    http.post.mockResolvedValue({ data: { id: 10 } });
    openDirectory();
    await click('Agregar punto de entrega');
    await click('Continuar');
    fill(/Nombre del punto/, 'Parque Central');
    fill(/Hora de apertura/, '08:00');
    fill(/Hora de cierre/, '16:00');
    await click('Continuar');
    fill(/^Calle/, 'Juárez');
    fill(/^Número/, '10');
    await click(/Ubicar/);
    expect(await screen.findByText(/Ubicación encontrada/)).toBeVisible();
    await click('Continuar');
    expect(http.post).not.toHaveBeenCalled();
    await click('Confirmar registro');
    expect(await screen.findByRole('button', { name: 'Editar Mercado' })).toBeVisible();
    expect(http.post).toHaveBeenCalledWith('/delivery-points', expect.objectContaining({
      name: 'Parque Central', number: '10', street: 'Juárez', latitude: 19.53, zipCode: '91000',
    }));
  });

  it('keeps the existing address after map failure and reports a blocked deactivation', async () => {
    fetchMap.mockRejectedValue(new Error('offline'));
    http.patch.mockRejectedValueOnce({ isAxiosError: true, response: { status: 409 } });
    openDirectory();
    await click('Ver detalles de Mercado');
    await click('Regresar');
    await click('Editar Mercado');
    await screen.findByLabelText(/Nombre del punto/);
    fill(/Nombre del punto/, 'Mercado Norte');
    await click('Continuar');
    await click(/Ubicar/);
    expect(await screen.findByText(/No encontramos esa dirección/)).toBeVisible();
    await click('Continuar');
    await click('Guardar cambios');
    await click('Desactivar Mercado');
    expect(http.put).toHaveBeenCalledWith('/delivery-points/9', expect.objectContaining({
      name: 'Mercado Norte', street: 'Sol', longitude: -96.92,
    }));
    await click('Sí');
    expect(await screen.findByText(/lotes vigentes/)).toBeVisible();
    expect(http.patch).toHaveBeenCalledWith('/delivery-points/9/deactive');
  });

  it('rejects out-of-region reverse results and tolerates provider outages', async () => {
    fetchMap.mockResolvedValueOnce({ ok: true, json: async () => ({ features: [{ center: [0, 0] }] }) });
    fetchMap.mockRejectedValueOnce(new Error('offline'));
    expect(await reverseGeocodeCoordinates(point, 'test-only')).toBeNull();
    expect(await reverseGeocodeCoordinates(point, 'test-only')).toBeNull();
    expect(fetchMap).toHaveBeenCalledTimes(2);
  });
});
