import { act, screen } from '@testing-library/react';
import type { Root } from 'react-dom/client';

let mountedRoot: Root;
jest.mock('react-dom/client', () => {
  const client = jest.requireActual('react-dom/client');
  return { ...client, createRoot: (container: HTMLElement) => {
    mountedRoot = client.createRoot(container);
    return mountedRoot;
  } };
});

describe('Application startup', () => {
  it('opens public registration directly with no authenticated navigation', async () => {
    const container = document.createElement('div');
    container.id = 'root';
    document.body.append(container);
    window.history.replaceState(null, '', '/registro');
    try {
      await act(async () => { await import('../main'); });
      expect(await screen.findByRole('button', { name: /Registrarme como Comprador/ })).toBeVisible();
      expect(screen.queryByRole('navigation')).toBeNull();
    } finally {
      act(() => mountedRoot?.unmount());
      container.remove();
      window.history.replaceState(null, '', '/');
    }
  }, 30000);
});
