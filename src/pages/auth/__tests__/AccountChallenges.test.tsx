import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { VerifyAccount } from '../VerifyAccount';
import { RecoverAccount } from '../RecoverAccount';

const mockService = {
  verify: jest.fn(), resendVerificationCode: jest.fn(),
  requestPasswordReset: jest.fn(), resetPassword: jest.fn(),
};
jest.mock('@/contexts/AuthContext', () => ({ useAuthService: () => mockService }));

beforeEach(() => jest.resetAllMocks());

describe('Account verification', () => {
  it('requires an email and complete code, reports rejection and allows correction', async () => {
    const user = userEvent.setup();
    mockService.verify.mockRejectedValueOnce(new Error('expired')).mockResolvedValueOnce(undefined);
    render(<MemoryRouter><VerifyAccount /></MemoryRouter>);
    const submit = screen.getByRole('button', { name: 'Verificar cuenta' });

    await user.click(submit);
    expect(mockService.verify).not.toHaveBeenCalled();
    await user.type(screen.getByLabelText(/Correo electrónico/), 'Ana@Example.test');
    await user.click(submit);
    expect(screen.getByText(/Ingresa los 6 dígitos/)).toBeVisible();
    await user.click(screen.getByLabelText('Dígito 1 de 6'));
    await user.paste('123456');
    await user.click(submit);
    expect(await screen.findByText('El código es incorrecto o ha expirado.')).toBeVisible();
    await user.click(screen.getByLabelText('Dígito 1 de 6'));
    await user.paste('654321');
    await user.click(submit);
    expect(await screen.findByText(/Tu cuenta ha sido creada con éxito/)).toBeVisible();
    expect(mockService.verify).toHaveBeenLastCalledWith({
      email: 'ana@example.test', verificationCode: '654321',
    });
  });

  it('retains the account address on a rate-limited resend and displays the retry result', async () => {
    const user = userEvent.setup();
    mockService.resendVerificationCode.mockRejectedValueOnce({
      isAxiosError: true, response: { data: { error: 'Espera antes de solicitar otro código.' } },
    }).mockResolvedValueOnce(undefined);
    render(<MemoryRouter initialEntries={[{ pathname: '/verificar', state: { email: 'ANA@example.test' } }]}>
      <VerifyAccount />
    </MemoryRouter>);

    const resend = screen.getByRole('button', { name: /Solicita un nuevo código/ });
    await user.click(resend);
    expect(await screen.findByRole('alert')).toHaveTextContent('Espera antes');
    await user.click(resend);
    expect(await screen.findByText(/Si tu cuenta existe/)).toBeVisible();
    expect(mockService.resendVerificationCode).toHaveBeenLastCalledWith('ana@example.test');
  });
});

describe('Password recovery', () => {
  it('keeps the form after a request error and checks the code and passwords before resetting', async () => {
    const user = userEvent.setup();
    const email = 'ana@example.test';
    const newPassword = 'NuevaClave123!';
    mockService.requestPasswordReset.mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined);
    mockService.resetPassword.mockRejectedValueOnce(new Error('expired')).mockResolvedValueOnce(undefined);
    render(<MemoryRouter><RecoverAccount /></MemoryRouter>);

    const request = screen.getByRole('button', { name: 'Recuperar cuenta' });
    await user.click(request);
    expect(mockService.requestPasswordReset).not.toHaveBeenCalled();
    await user.type(screen.getByRole('textbox', { name: /correo/ }), email);
    await user.click(request);
    expect(await screen.findByText(/No fue posible procesar/)).toBeVisible();
    await user.click(request);
    const reset = await screen.findByRole('button', { name: 'Reestablecer contraseña' });
    await user.click(reset);
    expect(mockService.resetPassword).not.toHaveBeenCalled();
    await user.type(screen.getByPlaceholderText('Ingresa tu contraseña'), newPassword);
    await user.type(screen.getByPlaceholderText('Ingresa de nuevo tu contraseña'), newPassword);
    await user.click(screen.getByLabelText('Dígito 1 de 6'));
    await user.paste('123456');
    await user.click(reset);
    expect(await screen.findByText('El código es incorrecto o ha expirado.')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Reenviar código' }));
    expect(mockService.requestPasswordReset).toHaveBeenLastCalledWith({ email });
    await user.click(screen.getByLabelText('Dígito 1 de 6'));
    await user.paste('654321');
    await user.click(reset);
    expect(await screen.findByRole('button', { name: 'Volver a Login' })).toBeVisible();
    expect(mockService.resetPassword).toHaveBeenLastCalledWith({ email, code: '654321', newPassword });
  });
});
