import { authApi, ProfileType, getToken, setToken } from '@/lib/api';
import { installFetchMock, jsonResponse, lastFetchCall } from '@/test-utils/mockFetch';

const usuario = {
  id: 'user-1',
  email: 'cliente@email.com',
  role: 'CUSTOMER',
  profileType: 'CUSTOMER',
  companyId: null,
  customerId: 'cust-1',
};

describe('authApi', () => {
  let fetchMock: jest.Mock;

  beforeEach(() => {
    localStorage.clear();
    fetchMock = installFetchMock();
  });

  describe('login', () => {
    it('envia e-mail e senha para POST /auth/login sem Authorization', async () => {
      setToken('token-antigo');
      fetchMock.mockResolvedValue(jsonResponse({ accessToken: 'novo-token', user: usuario }));

      await authApi.login('cliente@email.com', 'senha123');

      const [url, options] = lastFetchCall(fetchMock);
      expect(url).toBe('http://localhost:3000/auth/login');
      expect(options.method).toBe('POST');
      expect(JSON.parse(options.body as string)).toEqual({ email: 'cliente@email.com', password: 'senha123' });
      expect(options.headers.Authorization).toBeUndefined();
    });

    it('salva o accessToken recebido', async () => {
      fetchMock.mockResolvedValue(jsonResponse({ accessToken: 'novo-token', user: usuario }));

      const resposta = await authApi.login('cliente@email.com', 'senha123');

      expect(resposta.user.email).toBe('cliente@email.com');
      expect(getToken()).toBe('novo-token');
    });

    it('não salva token quando as credenciais são inválidas', async () => {
      fetchMock.mockResolvedValue(jsonResponse({ message: 'Credenciais inválidas' }, { status: 401 }));

      await expect(authApi.login('cliente@email.com', 'errada')).rejects.toMatchObject({ status: 401 });
      expect(getToken()).toBeNull();
    });
  });

  describe('register', () => {
    const payload = {
      email: 'novo@email.com',
      password: 'senha123',
      profileType: ProfileType.CUSTOMER as ProfileType.CUSTOMER,
      customer: { name: 'Maria Souza', cpf: '52998224725', phone: '62999991234' },
    };

    it('envia o payload aninhado esperado pela API para POST /auth/register', async () => {
      fetchMock.mockResolvedValue(jsonResponse({ accessToken: 't', user: usuario }));

      await authApi.register(payload);

      const [url, options] = lastFetchCall(fetchMock);
      expect(url).toBe('http://localhost:3000/auth/register');
      expect(options.method).toBe('POST');
      expect(JSON.parse(options.body as string)).toEqual(payload);
    });

    it('salva o token quando a API o devolve', async () => {
      fetchMock.mockResolvedValue(jsonResponse({ accessToken: 'token-do-cadastro', user: usuario }));

      await authApi.register(payload);

      expect(getToken()).toBe('token-do-cadastro');
    });

    it('não grava token quando a resposta não traz accessToken', async () => {
      fetchMock.mockResolvedValue(jsonResponse({ user: usuario }));

      await authApi.register(payload);

      expect(getToken()).toBeNull();
    });

    it('propaga o erro da API (ex.: e-mail já cadastrado)', async () => {
      fetchMock.mockResolvedValue(jsonResponse({ message: 'E-mail já cadastrado' }, { status: 409 }));

      await expect(authApi.register(payload)).rejects.toMatchObject({
        message: 'E-mail já cadastrado',
        status: 409,
      });
    });
  });

  describe('logout e me', () => {
    it('logout remove o token salvo', () => {
      setToken('abc');
      authApi.logout();
      expect(getToken()).toBeNull();
    });

    it('me consulta GET /auth/me com o token do usuário', async () => {
      setToken('abc');
      fetchMock.mockResolvedValue(jsonResponse(usuario));

      const resposta = await authApi.me();

      const [url, options] = lastFetchCall(fetchMock);
      expect(url).toBe('http://localhost:3000/auth/me');
      expect(options.headers.Authorization).toBe('Bearer abc');
      expect(resposta.customerId).toBe('cust-1');
    });
  });
});
