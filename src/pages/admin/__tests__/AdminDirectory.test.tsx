import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AddAdmin } from '../AddAdmin/AddAdmin';
import { ManageAdmins } from '../ManageAdmins/ManageAdmins';

const mockService = {
  getAdmins: jest.fn(), registerAdmin: jest.fn(), authorizeAdmin: jest.fn(),
  resendAdminAuthorization: jest.fn(), deleteAdmin: jest.fn(),
};
jest.mock('@/contexts/AuthContext', () => ({ useAuthService: () => mockService }));

const pending = {
  id: 5, firstName: 'Ana', paternalLastName: 'Ruiz', email: 'ana@example.test',
  isVerified: false, registrationDate: '2026-01-01', phoneNumber: null,
};
const button = (name: string | RegExp) => screen.getByRole('button', { name });

function directory() {
  return render(<MemoryRouter initialEntries={['/admin/administradores']}>
    <Routes>
      <Route path="/admin/administradores" element={<ManageAdmins />} />
      <Route path="/admin/administradores/nuevo" element={<AddAdmin />} />
    </Routes>
  </MemoryRouter>);
}

beforeEach(() => jest.resetAllMocks());

describe('Master administrator directory', () => {
  it('registers an administrator and authorizes the pending account with a fresh code', async () => {
    const user = userEvent.setup();
    mockService.getAdmins.mockResolvedValueOnce([]).mockResolvedValueOnce([pending])
      .mockResolvedValue([{ ...pending, isVerified: true }]);
    mockService.registerAdmin.mockResolvedValue({});
    mockService.authorizeAdmin.mockRejectedValueOnce(new Error('expired')).mockResolvedValue({});
    mockService.resendAdminAuthorization.mockResolvedValue({});
    directory();

    await user.click(button('Registrar administrador'));
    await user.click(button('Continuar'));
    expect(mockService.registerAdmin).not.toHaveBeenCalled();
    await user.type(screen.getByPlaceholderText('Ej. Laura'), pending.firstName);
    await user.type(screen.getByPlaceholderText('Ej. Méndez'), pending.paternalLastName);
    await user.click(button('Continuar'));
    await user.type(screen.getByPlaceholderText('admin@tequio.mx'), pending.email);
    fireEvent.change(screen.getByLabelText(/Fecha de nacimiento/), { target: { value: '1995-02-01' } });
    await user.click(button('Continuar'));
    await user.type(screen.getByPlaceholderText('Crea una contraseña temporal'), 'Inicio-12345!');
    await user.type(screen.getByPlaceholderText('Repite la contraseña'), 'Inicio-12345!');
    await user.click(button('Registrar y enviar código'));
    const modal = within(await screen.findByRole('dialog'));
    expect(mockService.registerAdmin).toHaveBeenCalledWith(expect.objectContaining({ email: pending.email }));
    await user.click(modal.getByRole('button', { name: 'Autorizar cuenta' }));
    expect(mockService.authorizeAdmin).not.toHaveBeenCalled();
    const otp = modal.getByLabelText(/Código de autorización/);
    await user.type(otp, '123456');
    await user.click(modal.getByRole('button', { name: 'Autorizar cuenta' }));
    expect(await screen.findByText(/Código inválido o expirado/)).toBeVisible();
    await user.click(modal.getByRole('button', { name: 'Reenviar código' }));
    expect(mockService.resendAdminAuthorization).toHaveBeenCalledWith(pending.email);
    await user.clear(otp);
    await user.type(otp, '654321');
    await user.click(modal.getByRole('button', { name: 'Autorizar cuenta' }));
    expect(await screen.findByText('Verificado')).toBeVisible();
    expect(mockService.authorizeAdmin).toHaveBeenLastCalledWith({
      newAdminEmail: pending.email, verificationCode: '654321',
    });
  });

  it('filters pending records and requires confirmation before deleting the selected account', async () => {
    const user = userEvent.setup();
    mockService.getAdmins.mockResolvedValueOnce([pending]).mockResolvedValue([]);
    mockService.deleteAdmin.mockResolvedValue({});
    directory();
    await screen.findByText(pending.email);

    await user.selectOptions(screen.getByRole('combobox'), 'verified');
    expect(screen.queryByText(pending.email)).not.toBeInTheDocument();
    await user.selectOptions(screen.getByRole('combobox'), 'pending');
    await user.type(screen.getByPlaceholderText(/Buscar por nombre/), 'RUIZ');
    await user.click(button(/Eliminar cuenta de Ana/));
    await user.click(button('Cancelar'));
    expect(mockService.deleteAdmin).not.toHaveBeenCalled();
    await user.click(button(/Eliminar cuenta de Ana/));
    await user.click(button('Sí, eliminar'));
    expect(mockService.deleteAdmin).toHaveBeenCalledWith(pending.id);
    expect(await screen.findByText(/No se encontraron administradores/)).toBeVisible();
  });
});
