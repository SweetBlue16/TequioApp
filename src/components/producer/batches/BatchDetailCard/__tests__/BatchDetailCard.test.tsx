import { render, screen, within } from '@testing-library/react';
import { batch } from '@/test/fixtures/producerBatch';
import { BatchDetailCard } from '../BatchDetailCard';

jest.mock('@/components/common/MapboxPicker', () => ({ MapboxPicker: () => null }));

describe('Producer batch detail card', () => {
  it('shows the package inventory, deadline, goal and progress of the selected batch', () => {
    const selected = {
      ...batch(3, 'Miel de la sierra'),
      packages: [{ id: 1, packageName: 'Frasco', content: '500 g', unitPrice: 50, availableQuantity: 4 }],
    };

    render(<BatchDetailCard batch={selected} />);

    expect(screen.getByRole('heading', { name: selected.batchName })).toBeVisible();
    const row = screen.getByRole('row', { name: /Frasco/ });
    expect(within(row).getByRole('cell', { name: '4' })).toBeVisible();
    expect(screen.getByText(selected.deadline)).toBeVisible();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '25');
    expect(screen.getByTitle('Meta mínima: 75%')).toHaveTextContent('75% (3 paq.)');
  });
});
