import { render, screen } from '@testing-library/react';
import { BatchProgressBar } from '../BatchProgressBar';

describe('BatchProgressBar', () => {
  it.each([
    [-1, 0], [0, 0], [16.67, 16.67], [66.67, 66.67], [100, 100], [125, 100],
  ])('displays %s percent within the accessible range as %s', (percentage, expected) => {
    render(<BatchProgressBar percentage={percentage} />);

    const bar = screen.getByRole('progressbar');
    expect(bar).toHaveAttribute('aria-valuemin', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '100');
    expect(bar).toHaveAttribute('aria-valuenow', String(expected));
    expect(screen.getByText(`${expected}%`)).toBeVisible();
  });

  it('keeps the minimum goal separate from current progress', () => {
    render(<BatchProgressBar percentage={25} goalMarkerPercentage={75} goalMarkerLabel="Meta 75%" />);

    expect(screen.getByText('Meta 75%')).toBeVisible();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '25');
  });
});
