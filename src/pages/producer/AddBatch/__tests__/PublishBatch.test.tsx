import { render, screen, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ProductService } from '@/services/products/ProductService';
import { batchService } from '@/services/batches/BatchService';
import { deliveryPointService } from '@/services/deliveryPoints/DeliveryPointService';
import { batch } from '@/test/fixtures/producerBatch';
import { AddBatch } from '../AddBatch';

jest.mock('@/contexts/AuthContext', () => ({ useSession: () => ({ session: { userId: 21 } }) }));
jest.mock('@/components/common/MapboxPicker', () => ({ MapboxPicker: () => null }));

describe('Producer batch publication', () => {
  afterEach(() => jest.restoreAllMocks());

  it('publishes only after a closed package and an active point have been selected', async () => {
    const user = userEvent.setup();
    jest.spyOn(ProductService.prototype, 'getProductsByProducer').mockResolvedValue({
      products: [{ id: 3, name: 'Café' }, { id: 4, name: 'Retirado', isActive: false }],
    });
    const location = {
      id: 6, name: 'Mercado', street: 'Juárez', number: '1', neighborhood: 'Centro',
      zipCode: '91000', city: 'Xalapa', latitude: 19.53, longitude: -96.92, isActive: true,
      businessHours: '09:00 - 17:00', references: null,
    };
    jest.spyOn(deliveryPointService, 'getDeliveryPoints').mockResolvedValue({
      items: [location, { ...location, id: 7, name: 'Cerrado', isActive: false }],
      totalCount: 2, pageIndex: 1, pageSize: 100,
    });
    const publish = jest.spyOn(batchService, 'createBatch').mockResolvedValue(batch(8, 'Cosecha'));
    render(<MemoryRouter><AddBatch /></MemoryRouter>);

    await user.click(await screen.findByRole('button', { name: 'Elegir Café' }));
    await user.type(screen.getByLabelText(/Nombre descriptivo/), 'Cosecha');
    await user.type(screen.getByLabelText(/Descripción del lote/), 'Café de temporada');
    fireEvent.change(screen.getByLabelText(/Meta mínima comunitaria/), { target: { value: '3' } });
    fireEvent.change(screen.getByLabelText(/Fecha y hora límite/), { target: { value: '2099-04-01T14:00' } });
    await user.click(screen.getByRole('button', { name: 'Aceptar' }));
    await user.click(screen.getByRole('button', { name: 'Aceptar' }));
    expect(publish).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: /Agregar paquete/ }));
    const dialog = within(screen.getByRole('dialog'));
    await user.type(dialog.getByLabelText(/Nombre del paquete/), 'Bolsa');
    await user.type(dialog.getByLabelText(/Contenido del empaque/), '500 g');
    fireEvent.change(dialog.getByLabelText(/Precio unitario/), { target: { value: '75.50' } });
    fireEvent.change(dialog.getByLabelText(/Cantidad disponible/), { target: { value: '5' } });
    await user.click(dialog.getByRole('button', { name: 'Agregar' }));
    await user.click(screen.getByRole('button', { name: 'Aceptar' }));
    expect(screen.queryByRole('option', { name: /Cerrado/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(publish).not.toHaveBeenCalled();
    await user.selectOptions(screen.getByLabelText(/Punto de entrega autorizado/), '6');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(await screen.findByRole('dialog', { name: /se publicó correctamente/ })).toBeVisible();
    expect(publish).toHaveBeenCalledWith(expect.objectContaining({
      baseProductId: 3, deliveryPointId: 6, minimumGoal: 3,
      packages: [{ packageName: 'Bolsa', content: '500 g', price: 75.5, availableQuantity: 5 }],
    }));
  });
});
