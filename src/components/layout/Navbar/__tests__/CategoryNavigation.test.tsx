import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { Navbar } from '../Navbar';

jest.mock('@/contexts/AuthContext', () => ({ useSession: () => ({ session: null, profile: null }) }));

describe('Keyboard category navigation', () => {
  it('opens on focus, allows tabbing into category links and restores focus on Escape', async () => {
    const user = userEvent.setup();
    render(<MemoryRouter><Navbar /></MemoryRouter>);
    const category = screen.getByRole('link', { name: 'Categorías' });
    await user.tab();
    await user.tab();
    expect(category).toHaveFocus();
    const menu = screen.getByRole('region', { name: 'Lista rápida de categorías' });
    const links = within(menu).getAllByRole('link');
    expect(links).toHaveLength(8);
    await user.tab();
    expect(links[0]).toHaveFocus();
    expect(links[0]).toHaveAttribute('href', expect.stringMatching(/catalogo\?categoria=/));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('region', { name: 'Lista rápida de categorías' })).toBeNull();
    expect(category).toHaveFocus();
  });
});
