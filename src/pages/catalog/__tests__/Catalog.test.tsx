import { deliveryPointService } from '@/services/deliveryPoints/DeliveryPointService';
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { BatchService } from '@/services/batches/BatchService';
import type { PublicCatalogBatch } from '@/types/batch/Batch';
import { Catalog } from '../Catalog';

const mockCoffeeBatch: PublicCatalogBatch = {
  id: 15,
  batchName: 'Café de altura Coatepec',
  description: 'Grano arábica lavado de cosecha reciente.',
  minimumGoal: 20,
  soldQuantity: 14,
  goalPercentage: 70,
  totalAvailableQuantity: 30,
  packageCount: 2,
  minPackagePrice: 180,
  deadline: '2026-12-20T18:00:00Z',
  publicationDate: '2026-12-01T10:00:00Z',
  baseProductId: 5,
  baseProductName: 'Café en grano',
  baseProductShortDescription: 'Tostado medio',
  baseProductImageUrl: null,
  measurementUnit: 'kg',
  categoryId: 6,
  categoryName: 'Café en grano',
  producerId: 102,
  producerName: 'Finca El Mirador',
  deliveryPointId: 3,
  deliveryPointName: 'Parque Hidalgo',
  deliveryPointCity: 'Coatepec, Ver.',
  deliveryPointNeighborhood: 'Centro',
  currentProgressPercentage: 47,
  minimumGoalPercentage: 67,
};

describe('Public categories and batch catalog', () => {
  beforeEach(() => {
    jest.spyOn(deliveryPointService, 'getDeliveryPoints').mockResolvedValue({
      pageSize: 100, pageIndex: 1, totalCount: 0, items: [],
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('combines the delivery point with its category and clears only the point', async () => {
    const point = {
      id: 3, name: 'Parque Hidalgo', street: 'Centro', number: '1', neighborhood: 'Centro',
      zipCode: '91000', city: 'Xalapa', references: null, businessHours: '09–17',
      latitude: 19.5, longitude: -96.9, isActive: true,
    };
    jest.mocked(deliveryPointService.getDeliveryPoints).mockResolvedValue({
      items: [point, { ...point, id: 4, name: 'Punto cerrado', isActive: false }],
      totalCount: 2, pageSize: 100, pageIndex: 1,
    });
    const get = jest.spyOn(BatchService.prototype, 'getPublicActiveBatches').mockResolvedValue({
      items: [mockCoffeeBatch], totalCount: 1, pageIndex: 1, pageSize: 12,
    });
    render(<MemoryRouter><Catalog /></MemoryRouter>);
    await userEvent.click(screen.getByRole('button', { name: 'Explorar categoría Café y Derivados' }));
    await screen.findByRole('option', { name: point.name });
    expect(screen.queryByRole('option', { name: 'Punto cerrado' })).toBeNull();
    const selector = screen.getByRole('combobox', { name: 'Punto de entrega' });
    await userEvent.selectOptions(selector, '3');
    expect(get).toHaveBeenLastCalledWith(expect.objectContaining({
      categoryId: 5, deliveryPointId: 3, page: 1,
    }), expect.any(AbortSignal));
    await userEvent.selectOptions(selector, '');
    expect(get).toHaveBeenLastCalledWith(expect.objectContaining({
      categoryId: 5, deliveryPointId: undefined,
    }), expect.any(AbortSignal));
  });

  it('recovers the pickup directory and reads a later page before presenting available points', async () => {
    const point = {
      id: 8, name: 'Mercado', street: 'Centro', number: '1', neighborhood: 'Centro', zipCode: '91000',
      city: 'Xalapa', references: null, businessHours: '09–17', latitude: 19.5, longitude: -96.9, isActive: true,
    };
    const points = jest.mocked(deliveryPointService.getDeliveryPoints)
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ items: [{ ...point, isActive: false }], totalCount: 2, pageIndex: 1, pageSize: 1 })
      .mockResolvedValueOnce({ items: [point], totalCount: 2, pageIndex: 2, pageSize: 1 });
    jest.spyOn(BatchService.prototype, 'getPublicActiveBatches').mockResolvedValue({
      items: [], totalCount: 0, pageIndex: 1, pageSize: 12,
    });
    render(<MemoryRouter><Catalog /></MemoryRouter>);
    await userEvent.click(screen.getByRole('button', { name: 'Explorar categoría Café y Derivados' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Reintentar puntos' }));
    expect(await screen.findByRole('option', { name: 'Mercado' })).toBeInTheDocument();
    expect(points).toHaveBeenLastCalledWith(2, 100);
    expect(screen.queryByText('No pudimos cargar los puntos de entrega.')).toBeNull();
  });

  it('keeps the category while searching and recovers from an empty result', async () => {
    const get = jest
      .spyOn(BatchService.prototype, 'getPublicActiveBatches')
      .mockImplementation(async filter => {
        const items = filter?.search === 'sin coincidencia' ? [] : [mockCoffeeBatch];
        return { items, totalCount: items.length, pageIndex: 1, pageSize: 12 };
      });
    render(
      <MemoryRouter>
        <Catalog />
      </MemoryRouter>
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Explorar categoría Café y Derivados' })
    );
    const search = await screen.findByPlaceholderText('Buscar lote por nombre');
    fireEvent.change(search, { target: { value: 'sin coincidencia' } });
    expect(await screen.findByText(/No hay lotes activos/)).toBeVisible();
    expect(get).toHaveBeenLastCalledWith(
      expect.objectContaining({ categoryId: 5, search: 'sin coincidencia' }),
      expect.any(AbortSignal)
    );
    fireEvent.change(search, { target: { value: '' } });
    expect(
      await screen.findByRole('button', { name: /Apartar paquetes del lote Café/ })
    ).toBeVisible();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '47');
  });

  it('shows the 8 category cards first and loads active batches when a category is selected', async () => {
    const getPublicBatches = jest
      .spyOn(BatchService.prototype, 'getPublicActiveBatches')
      .mockResolvedValue({
        items: [mockCoffeeBatch],
        totalCount: 1,
        pageIndex: 1,
        pageSize: 12,
      });

    render(
      <MemoryRouter initialEntries={['/catalogo']}>
        <Catalog />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: 'Categorías' })).toBeVisible();

    await userEvent.click(
      screen.getByRole('button', { name: 'Explorar categoría Café y Derivados' })
    );

    expect(
      await screen.findByRole('heading', { name: 'Café y Derivados' })
    ).toBeVisible();
    expect(await screen.findByRole('heading', { name: mockCoffeeBatch.batchName })).toBeVisible();
    expect(getPublicBatches).toHaveBeenCalledWith(
      expect.objectContaining({ categoryId: 5, page: 1, pageSize: 12 }),
      expect.any(AbortSignal)
    );
  });

  it('filters by subcategory pill and allows retrying after a failed fetch', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const getPublicBatches = jest
      .spyOn(BatchService.prototype, 'getPublicActiveBatches')
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({
        items: [mockCoffeeBatch],
        totalCount: 1,
        pageIndex: 1,
        pageSize: 12,
      })
      .mockResolvedValueOnce({
        items: [],
        totalCount: 0,
        pageIndex: 1,
        pageSize: 12,
      });

    render(
      <MemoryRouter initialEntries={['/catalogo?categoria=cafe-y-derivados']}>
        <Catalog />
      </MemoryRouter>
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No pudimos cargar los lotes disponibles.'
    );

    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('heading', { name: mockCoffeeBatch.batchName })).toBeVisible();

    await userEvent.click(screen.getByRole('button', { name: 'Café en grano' }));

    expect(
      await screen.findByText('No hay lotes activos que coincidan con este filtro por el momento.')
    ).toBeVisible();
    expect(getPublicBatches).toHaveBeenLastCalledWith(
      expect.objectContaining({ categoryId: 6 }),
      expect.any(AbortSignal)
    );
  });

  it('returns to the category grid when clicking Todas las categorías', async () => {
    jest.spyOn(BatchService.prototype, 'getPublicActiveBatches').mockResolvedValue({
      items: [],
      totalCount: 0,
      pageIndex: 1,
      pageSize: 12,
    });

    render(
      <MemoryRouter initialEntries={['/catalogo?categoria=cafe-y-derivados']}>
        <Catalog />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole('heading', { name: 'Café y Derivados' })
    ).toBeVisible();

    await userEvent.click(screen.getByRole('button', { name: /todas las categorías/i }));

    expect(await screen.findByRole('heading', { name: 'Categorías' })).toBeVisible();
  });
});