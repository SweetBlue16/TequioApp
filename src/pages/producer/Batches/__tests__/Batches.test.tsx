import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { batchService } from '@/services/batches/BatchService';
import type { ProducerBatch } from '@/types/batch/Batch';
import { batch } from '@/test/fixtures/producerBatch';
import { Batches } from '../Batches';

jest.mock('@/contexts/AuthContext', () => ({
  useSession: () => ({ session: { userId: 42 } }),
}));

function page(items: ProducerBatch[]) {
  return { items, totalCount: items.length, pageIndex: 1, pageSize: 6 };
}

describe('Producer active batches', () => {
  beforeEach(() => {
    jest.spyOn(batchService, 'getPastBatchesByProducer').mockResolvedValue(page([]));
  });

  afterEach(() => jest.restoreAllMocks());

  it('filters the loaded batches by name and restores them when the search is cleared', async () => {
    const user = userEvent.setup();
    const load = jest.spyOn(batchService, 'getActiveBatchesByProducer')
      .mockResolvedValue(page([batch(1, 'Café'), batch(2, 'Miel')]));

    render(<MemoryRouter><Batches /></MemoryRouter>);

    const list = within(screen.getByRole('region', { name: 'Lotes actuales' }));
    expect(await list.findByText('Café')).toBeVisible();
    expect(list.getByText('Miel')).toBeVisible();
    expect(load).toHaveBeenCalledWith(42, 1, 6);
    const search = list.getByPlaceholderText('Buscar por nombre');
    await user.type(search, 'MIEL');
    expect(list.queryByText('Café')).not.toBeInTheDocument();
    expect(list.getByText('Miel')).toBeVisible();
    expect(list.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '25');
    await user.type(search, ' xyz');
    expect(list.getByText('Aún no tienes lotes activos publicados.')).toBeVisible();
    await user.clear(search);
    expect(list.getByText('Café')).toBeVisible();
    expect(list.getByText('Miel')).toBeVisible();
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('shows an empty state when the active list is empty', async () => {
    jest.spyOn(batchService, 'getActiveBatchesByProducer').mockResolvedValue(page([]));

    render(<MemoryRouter><Batches /></MemoryRouter>);

    expect(await screen.findByText('Aún no tienes lotes activos publicados.')).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('announces a failed active request through a dismissible error toast', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    jest.spyOn(batchService, 'getActiveBatchesByProducer').mockRejectedValue(new Error('offline'));

    render(<MemoryRouter><Batches /></MemoryRouter>);

    const toast = await screen.findByRole('alert');
    expect(toast).toHaveTextContent('No se pudieron cargar los lotes actuales.');
    await userEvent.click(within(toast).getByRole('button', { name: 'Cerrar notificación' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
