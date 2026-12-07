import axios from 'axios';
import { AuthService } from '../AuthService';
import { TokenStorage } from '../TokenStorage';

const email = 'ana@example.test';
const account = { email, firstName: 'Ana', paternalLastName: 'Sol', birthDate: '1990-01-01', password: 'TestOnly9!' };

function arrange() {
  const client = axios.create();
  const post = jest.spyOn(client, 'post').mockResolvedValue({ data: { mensaje: 'OK' } });
  const store = new TokenStorage();
  return { client, post, store, auth: new AuthService(client, store) };
}

describe('Account HTTP contracts', () => {
  afterEach(() => { localStorage.clear(); });

  it('publishes a session only after the server supplies a token', async () => {
    const { post, store, auth } = arrange();
    const listener = jest.fn();
    const unsubscribe = store.subscribe(listener);
    post.mockResolvedValueOnce({ data: {} }).mockResolvedValueOnce({ data: { token: 'fixture' } });

    await auth.login(account);
    expect(store.getToken()).toBeNull();
    await auth.login(account);
    expect(store.getToken()).toBe('fixture');
    unsubscribe();
    store.clearToken();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('keeps account verification and password recovery codes in distinct request bodies', async () => {
    const { post, auth } = arrange();
    const registration = { ...account, roleId: 2 as const };
    const verification = { email, verificationCode: '000012' };
    const reset = { email, code: '000021', newPassword: 'Changed9!' };

    await auth.register(registration);
    await auth.resendVerificationCode(email);
    await auth.verify(verification);
    await auth.requestPasswordReset({ email });
    await auth.resetPassword(reset);

    expect(post.mock.calls).toEqual([
      ['/auth/register', registration], ['/auth/resend-verification-code', { email }],
      ['/auth/verify', verification], ['/auth/recover', { email }], ['/auth/reset-password', reset],
    ]);
  });

  it('addresses the selected administrator throughout authorization and removal', async () => {
    const { client, post, auth } = arrange();
    const admin = { ...account, roleId: 3 };
    const code = { newAdminEmail: email, verificationCode: '001234' };
    jest.spyOn(client, 'get').mockResolvedValue({ data: [{ id: 6, email }] });
    const remove = jest.spyOn(client, 'delete').mockResolvedValue({ data: { mensaje: 'Eliminado' } });

    await auth.registerAdmin(admin);
    await auth.resendAdminAuthorization(email);
    await auth.authorizeAdmin(code);
    const [user] = await auth.getAdmins();
    expect(await auth.deleteAdmin(user.id)).toEqual({ mensaje: 'Eliminado' });
    expect(remove).toHaveBeenCalledWith('/auth/admins/6');
    expect(post.mock.calls).toEqual([
      ['/auth/register-admin', admin], ['/auth/resend-admin-authorization', { email }], ['/auth/authorize-admin', code],
    ]);
  });
});
