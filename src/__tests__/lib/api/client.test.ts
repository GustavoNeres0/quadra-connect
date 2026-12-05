import { api, apiRequest, ApiError, getToken, setToken } from '@/lib/api/client';
import { installFetchMock, jsonResponse, textResponse, lastFetchCall } from '@/test-utils/mockFetch';

describe('Cliente HTTP (lib/api/client)', () => {
  let fetchMock: jest.Mock;

  beforeEach(() => {
    localStorage.clear();
    fetchMock = installFetchMock();
  });

  describe('token JWT', () => {
    it('salva o token e permite lê-lo de volta', () => {
      setToken('abc123');
      expect(getToken()).toBe('abc123');
    });

    it('remove o token quando recebe null', () => {
      setToken('abc123');
      setToken(null);
      expect(getToken()).toBeNull();
    });
  });

  describe('montagem da requisição', () => {
    it('envia o header Authorization quando há token salvo', async () => {
      setToken('abc123');
      fetchMock.mockResolvedValue(jsonResponse([]));

      await api.get('/units');

      const [url, options] = lastFetchCall(fetchMock);
      expect(url).toBe('http://localhost:3000/units');
      expect(options.method).toBe('GET');
      expect(options.headers.Authorization).toBe('Bearer abc123');
    });

    it('não envia Authorization quando auth é false (login e cadastro)', async () => {
      setToken('abc123');
      fetchMock.mockResolvedValue(jsonResponse({}));

      await api.post('/auth/login', { email: 'a@b.com' }, { auth: false });

      const [, options] = lastFetchCall(fetchMock);
      expect(options.headers.Authorization).toBeUndefined();
    });

    it('não envia Authorization quando não há token', async () => {
      fetchMock.mockResolvedValue(jsonResponse([]));

      await api.get('/units');

      const [, options] = lastFetchCall(fetchMock);
      expect(options.headers.Authorization).toBeUndefined();
    });

    it('serializa o body em JSON e define o Content-Type no POST', async () => {
      fetchMock.mockResolvedValue(jsonResponse({}));

      await api.post('/reservations', { unitId: 'u1' });

      const [, options] = lastFetchCall(fetchMock);
      expect(options.method).toBe('POST');
      expect(options.headers['Content-Type']).toBe('application/json');
      expect(options.body).toBe(JSON.stringify({ unitId: 'u1' }));
    });

    it('usa o método PATCH em api.patch', async () => {
      fetchMock.mockResolvedValue(jsonResponse({}));

      await api.patch('/reservations/r1', { status: 'CANCELLED' });

      const [url, options] = lastFetchCall(fetchMock);
      expect(url).toBe('http://localhost:3000/reservations/r1');
      expect(options.method).toBe('PATCH');
    });

    it('monta a query string ignorando valores vazios, nulos e indefinidos', async () => {
      fetchMock.mockResolvedValue(jsonResponse([]));

      await apiRequest('/units', { query: { city: 'Anapolis', state: '', page: undefined, owner: null, limit: 2 } });

      const [url] = lastFetchCall(fetchMock);
      expect(url).toBe('http://localhost:3000/units?city=Anapolis&limit=2');
    });

    it('gera a mesma URL com ou sem barra inicial no caminho', async () => {
      fetchMock.mockResolvedValue(jsonResponse([]));

      await api.get('units');
      await api.get('/units');

      expect(fetchMock.mock.calls[0][0]).toBe(fetchMock.mock.calls[1][0]);
    });
  });

  describe('tratamento de respostas', () => {
    it('devolve o corpo JSON em caso de sucesso', async () => {
      fetchMock.mockResolvedValue(jsonResponse([{ id: 'u1' }]));

      await expect(api.get('/units')).resolves.toEqual([{ id: 'u1' }]);
    });

    it('lança ApiError com a mensagem e o status devolvidos pela API', async () => {
      fetchMock.mockResolvedValue(jsonResponse({ message: 'Credenciais inválidas' }, { status: 401 }));

      const error = await api.post('/auth/login', {}).catch((e) => e);

      expect(error).toBeInstanceOf(ApiError);
      expect(error.message).toBe('Credenciais inválidas');
      expect(error.status).toBe(401);
    });

    it('junta em uma frase as mensagens de validação enviadas como array', async () => {
      fetchMock.mockResolvedValue(
        jsonResponse({ message: ['email must be an email', 'password is too short'] }, { status: 400 })
      );

      await expect(api.post('/auth/register', {})).rejects.toMatchObject({
        message: 'email must be an email, password is too short',
        status: 400,
      });
    });

    it('usa o status HTTP como mensagem quando o erro não vem em JSON', async () => {
      fetchMock.mockResolvedValue(textResponse('boom', { status: 500, statusText: 'Internal Server Error' }));

      await expect(api.get('/units')).rejects.toMatchObject({
        message: 'Erro 500: Internal Server Error',
        status: 500,
      });
    });

    it('lança ApiError com status 0 quando o backend está inacessível', async () => {
      fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

      const error = await api.get('/units').catch((e) => e);

      expect(error).toBeInstanceOf(ApiError);
      expect(error.status).toBe(0);
      expect(error.message).toMatch(/não foi possível conectar à api/i);
    });
  });
});
