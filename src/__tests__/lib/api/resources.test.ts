import { categoriesApi, profileApi, reservationsApi, unitsApi, setToken } from '@/lib/api';
import { installFetchMock, jsonResponse, lastFetchCall } from '@/test-utils/mockFetch';

describe('APIs de recursos (quadras, categorias, reservas e perfil)', () => {
  let fetchMock: jest.Mock;

  beforeEach(() => {
    localStorage.clear();
    setToken('token-do-usuario');
    fetchMock = installFetchMock();
    fetchMock.mockResolvedValue(jsonResponse([]));
  });

  it('unitsApi.list consulta GET /units com autenticação', async () => {
    await unitsApi.list();

    const [url, options] = lastFetchCall(fetchMock);
    expect(url).toBe('http://localhost:3000/units');
    expect(options.method).toBe('GET');
    expect(options.headers.Authorization).toBe('Bearer token-do-usuario');
  });

  it('unitsApi.get consulta GET /units/:id', async () => {
    await unitsApi.get('u1');

    expect(lastFetchCall(fetchMock)[0]).toBe('http://localhost:3000/units/u1');
  });

  it('categoriesApi.list consulta GET /categories', async () => {
    await categoriesApi.list();

    expect(lastFetchCall(fetchMock)[0]).toBe('http://localhost:3000/categories');
  });

  it('reservationsApi.listMine consulta GET /reservations/mine', async () => {
    await reservationsApi.listMine();

    const [url, options] = lastFetchCall(fetchMock);
    expect(url).toBe('http://localhost:3000/reservations/mine');
    expect(options.method).toBe('GET');
  });

  it('reservationsApi.create envia a reserva por POST /reservations', async () => {
    const reserva = {
      unitId: 'u1',
      startTime: '2026-07-10T18:00:00.000Z',
      endTime: '2026-07-10T19:00:00.000Z',
      totalPrice: 120,
    };

    await reservationsApi.create(reserva);

    const [url, options] = lastFetchCall(fetchMock);
    expect(url).toBe('http://localhost:3000/reservations');
    expect(options.method).toBe('POST');
    expect(JSON.parse(options.body as string)).toEqual(reserva);
  });

  it('reservationsApi.cancel faz PATCH com status CANCELLED (a API não tem DELETE)', async () => {
    await reservationsApi.cancel('r1');

    const [url, options] = lastFetchCall(fetchMock);
    expect(url).toBe('http://localhost:3000/reservations/r1');
    expect(options.method).toBe('PATCH');
    expect(JSON.parse(options.body as string)).toEqual({ status: 'CANCELLED' });
  });

  it('profileApi.customer consulta GET /customers/me', async () => {
    await profileApi.customer();

    expect(lastFetchCall(fetchMock)[0]).toBe('http://localhost:3000/customers/me');
  });
});
