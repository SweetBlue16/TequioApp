import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { ROUTES } from '@/constants/routes';
import { batchService } from '@/services/batches/BatchService';
import { ProductService } from '@/services/products/ProductService';
import { batch } from '@/test/fixtures/producerBatch';
import Products from '../Products/Products';
import BatchDetail from '../BatchDetail/BatchDetail';
import { Batches } from '../Batches/Batches';

jest.mock('@/contexts/AuthContext', () => ({ useSession: () => ({ session: { userId: 42 } }) }));
jest.mock('@/components/common/MapboxPicker', () => ({ MapboxPicker: () => null }));

function click(name: string) {
  fireEvent.click(screen.getByRole('button', { name }));
}

function inventory(path: string) {
  const routes = ROUTES.PRODUCER;
  render(<MemoryRouter initialEntries={[path]}><Routes>
    <Route path={routes.BATCHES} element={<Batches />} />
    <Route path={routes.BATCH_DETAIL} element={<BatchDetail />} />
    <Route path={routes.PRODUCTS} element={<Products />} />
  </Routes></MemoryRouter>);
}

describe('Producer inventory', () => {
  afterEach(() => jest.restoreAllMocks());

  it('sorts and pages products and refreshes the list only after a confirmed removal', async () => {
    const products = [{ id: 2, name: 'Miel', categoryId: 1 }, { id: 3, name: 'Café', categoryId: 2 }];
    const load = jest.spyOn(ProductService.prototype, 'getProductsByProducer')
      .mockResolvedValue({ products, totalCount: 100 });
    const remove = jest.spyOn(ProductService.prototype, 'deactivateProduct').mockResolvedValue();
    inventory(ROUTES.PRODUCER.PRODUCTS);
    await screen.findByText('Café');
    click('Ir a la página siguiente');
    await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
    const sort = screen.getByRole('combobox');
    for (const [value, first] of [['name_asc', 'Café'], ['name_desc', 'Miel']]) {
      fireEvent.change(sort, { target: { value } });
      expect(screen.getAllByRole('button', { name: /Dar de baja/ })[0]).toHaveAccessibleName('Dar de baja ' + first);
    }
    fireEvent.change(screen.getByPlaceholderText(/Buscar/), { target: { value: 'miel' } });
    expect(screen.queryByText('Café')).toBeNull();
    click('Dar de baja Miel');
    click('No');
    expect(remove).not.toHaveBeenCalled();
    load.mockResolvedValue({ products: [products[1]] });
    click('Dar de baja Miel');
    click('Sí');
    await waitFor(() => expect(screen.queryByText('Miel')).toBeNull());
    expect(remove).toHaveBeenCalledWith(2);
  });

  it('opens a batch by keyboard and refreshes both lists after cancellation', async () => {
    const honey = batch(1, 'Miel');
    const coffee = { ...batch(2, 'Café'), currentProgressPercentage: 80, minimumGoalPercentage: 90 };
    const page = { pageSize: 6, pageIndex: 1, items: [honey, coffee], totalCount: 2 };
    const active = jest.spyOn(batchService, 'getActiveBatchesByProducer').mockResolvedValue(page);
    const past = jest.spyOn(batchService, 'getPastBatchesByProducer').mockResolvedValue({ ...page, items: [] });
    const detail = jest.spyOn(batchService, 'getBatchById').mockResolvedValue(honey);
    const cancel = jest.spyOn(batchService, 'cancelBatch').mockResolvedValue();
    inventory(ROUTES.PRODUCER.BATCHES);
    const row = await screen.findByRole('button', { name: 'Ver detalle del lote Miel' });
    fireEvent.keyDown(row, { key: 'Enter' });
    expect(await screen.findByText('Detalle lote')).toBeVisible();
    expect(detail).toHaveBeenCalledWith(1);
    click('Volver a Mis lotes');
    await screen.findByText('Miel');
    const current = within(screen.getByRole('region', { name: 'Lotes actuales' }));
    for (const value of ['name_desc', 'name_asc', 'progress_desc', 'goal_desc']) {
      fireEvent.change(current.getByRole('combobox'), { target: { value } });
      expect(current.getAllByRole('button', { name: /Eliminar/ })[0])
        .toHaveAccessibleName(value === 'name_desc' ? 'Eliminar Miel' : 'Eliminar Café');
    }
    click('Eliminar Miel');
    click('No');
    expect(cancel).not.toHaveBeenCalled();
    active.mockResolvedValue({ ...page, items: [coffee] });
    past.mockResolvedValue({ ...page, items: [{ ...honey, status: 'cancelled' }] });
    click('Eliminar Miel');
    click('Sí');
    expect(await screen.findByText(/El lote ha sido eliminado/)).toBeVisible();
    expect(cancel).toHaveBeenCalledWith(1);
    expect(current.queryByText('Miel')).toBeNull();
    expect(screen.getByText('Miel')).toBeInTheDocument();
  });

  it('rejects malformed detail links before requesting protected data', () => {
    const load = jest.spyOn(batchService, 'getBatchById');
    inventory(ROUTES.PRODUCER.BATCH_DETAIL.replace(':id', 'invalid'));
    expect(screen.getByText(/identificador del lote no es válido/)).toBeVisible();
    expect(load).not.toHaveBeenCalled();
  });
});
