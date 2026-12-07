import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Producer from '../Producer';

const becomeProducer = jest.fn();
const refreshProfile = jest.fn();
jest.mock('@/contexts/AuthContext', () => ({
  useSession: () => ({ session: { roleId: 1 }, profileService: { becomeProducer }, refreshProfile }),
}));

describe('Seller activation', () => {
  it('requires consent and a successful upgrade before displaying seller tools', async () => {
    becomeProducer.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(undefined);
    render(<MemoryRouter><Routes>
      <Route element={<Producer />}><Route index element={<h1>Inventario privado</h1>} /></Route>
    </Routes></MemoryRouter>);

    fireEvent.click(screen.getByRole('button', { name: /Darme de alta/ }));
    const confirm = screen.getByRole('button', { name: /Activar panel/ });
    expect(confirm).toBeDisabled();
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(confirm);
    expect(await screen.findByText(/error al activar/)).toBeVisible();
    expect(screen.queryByText('Inventario privado')).toBeNull();
    expect(refreshProfile).not.toHaveBeenCalled();
    fireEvent.click(confirm);

    expect(await screen.findByText('Inventario privado')).toBeVisible();
    expect(refreshProfile).toHaveBeenCalledTimes(1);
  });
});
