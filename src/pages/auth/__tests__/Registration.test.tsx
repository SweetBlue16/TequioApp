import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Register from '../Register/Register';

const register = jest.fn();
jest.mock('@/contexts/AuthContext', () => ({ useAuthService: () => ({ register }) }));

function fill(label: RegExp, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function advance() {
  fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
}

describe('Public registration', () => {
  beforeEach(() => register.mockReset());

  it.each([['Comprador', 1], ['Productor', 2]])('verifies the %s role and supports retry after a conflict', async (role, roleId) => {
    const failures = [
      { status: 409, expected: /ya se encuentra registrado/ },
      { status: 429, expected: /Demasiados intentos/ },
      { status: 500, expected: /error con el sistema/ },
      { status: 422, expected: /datos ingresados no son válidos/ },
    ];
    render(<MemoryRouter><Routes>
      <Route path="/" element={<Register />} />
      <Route path="/verificar" element={<h1>Verificación pendiente</h1>} />
    </Routes></MemoryRouter>);

    fireEvent.click(screen.getByRole('button', { name: 'Registrarme como ' + role }));
    fill(/^Nombre/, 'Ana');
    fill(/^Apellido paterno/, 'López');
    fill(/^Apellido materno/, 'Luna');
    advance();
    fill(/Correo electrónico/, 'Ana@example.com');
    fill(/Número de teléfono/, '2281234567');
    fill(/Fecha de nacimiento/, '1990-01-01');
    advance();
    fill(/^Contraseña/, 'CafeSeguro9!');
    fill(/^Confirmación de contraseña/, 'CafeSeguro9!');
    for (const { status, expected } of failures) {
      register.mockRejectedValueOnce({ isAxiosError: true, response: { status, data: { trace: 'private' } } });
      fireEvent.click(screen.getByRole('button', { name: 'Registrarme' }));
      expect(await screen.findByText(expected)).toBeVisible();
      expect(screen.queryByText(/private/)).toBeNull();
    }
    fireEvent.click(screen.getByRole('button', { name: 'Registrarme' }));

    expect(await screen.findByRole('heading', { name: 'Verificación pendiente' })).toBeVisible();
    expect(register).toHaveBeenCalledTimes(failures.length + 1);
    expect(register).toHaveBeenLastCalledWith(expect.objectContaining({
      email: 'ana@example.com', birthDate: '1990-01-01T00:00:00.000Z', roleId,
    }));
  });
});
