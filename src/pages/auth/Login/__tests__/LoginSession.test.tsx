import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthServiceProvider } from '@/contexts/AuthServiceContext';
import type { AuthServiceInterface } from '@/services/auth/AuthServiceInterface';
import { Login } from '../Login';

test('login válido guarda sesión y navega al destino protegido', async () => {
  localStorage.clear();
  const token = `h.${btoa(JSON.stringify({ sub: '7', roleId: '2', exp: Math.floor(Date.now() / 1000) + 3600 }))}.s`;
  const authService: AuthServiceInterface = {
    login: jest.fn().mockResolvedValue({ token, mensaje: 'ok' }),
    register: jest.fn(), 
    verify: jest.fn(),
    resendVerificationCode: jest.fn(), 
    requestPasswordReset: jest.fn(), 
    resetPassword: jest.fn(),
    getAdmins: jest.fn(),
    registerAdmin: jest.fn(),
    authorizeAdmin: jest.fn(),
    resendAdminAuthorization: jest.fn(),
    deleteAdmin: jest.fn(),
  };
  render(
    <AuthServiceProvider authService={authService}>
      <MemoryRouter initialEntries={[{ pathname: '/login', state: { from: '/mis-productos' } }]}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/mis-productos" element={<h1>Destino privado</h1>} />
        </Routes>
      </MemoryRouter>
    </AuthServiceProvider>,
  );
  await userEvent.type(screen.getByPlaceholderText('Correo electrónico'), 'ana@example.test');
  await userEvent.type(screen.getByPlaceholderText('Contraseña'), 'password123');
  await userEvent.click(screen.getByRole('button', { name: 'Iniciar Sesión' }));
  expect(await screen.findByText('Destino privado')).toBeInTheDocument();
  expect(localStorage.getItem('token')).toBe(token);
  expect(authService.login).toHaveBeenCalledWith({ email: 'ana@example.test', password: 'password123' });
});

it('requires the master login challenge before storing the administrator session', async () => {
  localStorage.clear();
  const token = `h.${btoa(JSON.stringify({ sub: '4', roleId: '4', exp: Math.floor(Date.now() / 1000) + 3600 }))}.s`;
  const authService: AuthServiceInterface = {
    login: jest.fn().mockResolvedValueOnce({ challengeId: 'first', mensaje: 'Código' })
      .mockResolvedValueOnce({ challengeId: 'second', mensaje: 'Código' })
      .mockRejectedValueOnce(new Error('Invalid code'))
      .mockResolvedValueOnce({ token, mensaje: 'ok' }),
    register: jest.fn(),
    verify: jest.fn(),
    resendVerificationCode: jest.fn(),
    requestPasswordReset: jest.fn(),
    resetPassword: jest.fn(),
    getAdmins: jest.fn(),
    registerAdmin: jest.fn(),
    authorizeAdmin: jest.fn(),
    resendAdminAuthorization: jest.fn(),
    deleteAdmin: jest.fn(),
  };
  render(
    <AuthServiceProvider authService={authService}>
      <MemoryRouter initialEntries={[{ pathname: '/login', state: { from: '/mis-productos' } }]}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/mis-productos" element={<h1>Destino privado</h1>} />
        </Routes>
      </MemoryRouter>
    </AuthServiceProvider>,
  );
  await userEvent.type(screen.getByPlaceholderText('Correo electrónico'), 'ana@example.test');
  await userEvent.type(screen.getByPlaceholderText('Contraseña'), 'password123');
  await userEvent.click(screen.getByRole('button', { name: 'Iniciar Sesión' }));
  expect(await screen.findByLabelText('Código de acceso')).toBeVisible();
  expect(localStorage.getItem('token')).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: /Volver a iniciar/ }));
  await userEvent.click(screen.getByRole('button', { name: 'Iniciar Sesión' }));
  await userEvent.type(await screen.findByLabelText('Código de acceso'), '123456');
  await userEvent.click(screen.getByRole('button', { name: 'Verificar código' }));
  expect(await screen.findByText(/Verifica el código/)).toBeVisible();
  expect(localStorage.getItem('token')).toBeNull();
  await userEvent.clear(screen.getByLabelText('Código de acceso'));
  await userEvent.type(screen.getByLabelText('Código de acceso'), '654321');
  await userEvent.click(screen.getByRole('button', { name: 'Verificar código' }));
  expect(authService.login).toHaveBeenLastCalledWith({
    email: 'ana@example.test', password: 'password123', challengeId: 'second', verificationCode: '654321',
  });
  expect(await screen.findByText('Destino privado')).toBeVisible();
  expect(localStorage.getItem('token')).toBe(token);
});
