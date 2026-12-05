/**
 * Utilitários para simular o fetch nos testes da camada de API.
 * Fica fora de src/__tests__ de propósito: tudo que está dentro dessa pasta
 * é tratado pelo Jest como arquivo de teste.
 */

interface ResponseInit {
  status?: number;
  statusText?: string;
}

export const jsonResponse = (body: unknown, init: ResponseInit = {}): Response => {
  const status = init.status ?? 200;
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: init.statusText ?? '',
    headers: { get: (name: string) => (name.toLowerCase() === 'content-type' ? 'application/json' : null) },
    json: async () => body,
    text: async () => JSON.stringify(body),
  } as unknown as Response;
};

export const textResponse = (body: string, init: ResponseInit = {}): Response => {
  const status = init.status ?? 200;
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: init.statusText ?? '',
    headers: { get: (name: string) => (name.toLowerCase() === 'content-type' ? 'text/plain' : null) },
    json: async () => {
      throw new Error('not json');
    },
    text: async () => body,
  } as unknown as Response;
};

/** Substitui o fetch global por um jest.fn() e o devolve. */
export const installFetchMock = (): jest.Mock => {
  const fn = jest.fn();
  (global as unknown as { fetch: jest.Mock }).fetch = fn;
  return fn;
};

/** Devolve [url, opções] da última chamada ao fetch. */
export const lastFetchCall = (fn: jest.Mock): [string, RequestInit & { headers: Record<string, string> }] => {
  const calls = fn.mock.calls;
  return calls[calls.length - 1];
};
