import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Reservations from '@/pages/Reservations';
import { reservationsApi, unitsApi, categoriesApi, ApiError, ReservationStatus } from '@/lib/api';

const mockToast = jest.fn();

jest.mock('@/hooks/use-toast', () => ({
  useToast: () => ({ toast: mockToast }),
}));

jest.mock('@/lib/api', () => {
  const actual = jest.requireActual('@/lib/api');
  return {
    ...actual,
    reservationsApi: { listMine: jest.fn(), cancel: jest.fn() },
    unitsApi: { get: jest.fn() },
    categoriesApi: { list: jest.fn() },
  };
});

const mockListMine = jest.mocked(reservationsApi.listMine);
const mockCancel = jest.mocked(reservationsApi.cancel);
const mockUnitGet = jest.mocked(unitsApi.get);
const mockCategoriesList = jest.mocked(categoriesApi.list);

const DIA = 24 * 60 * 60 * 1000;

const unidade = {
  id: 'u1',
  companyId: 'co1',
  categoryId: 'c1',
  name: 'Arena Sport Center',
  description: null,
  address: 'Rua das Flores, 123',
  city: 'Anápolis',
  state: 'GO',
  pricePerHour: '120.00',
  requiresConfirmation: false,
  bailValue: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const reserva = (id: string, status: ReservationStatus, diasAPartirDeHoje: number) => {
  const inicio = new Date(Date.now() + diasAPartirDeHoje * DIA);
  return {
    id,
    customerId: 'cust1',
    unitId: 'u1',
    startTime: inicio.toISOString(),
    endTime: new Date(inicio.getTime() + 60 * 60 * 1000).toISOString(),
    status,
    totalPrice: '120.00',
    bailPaid: false,
    isSplit: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
};

const renderReservations = () =>
  render(
    <MemoryRouter initialEntries={['/reservations']}>
      <Routes>
        <Route path="/reservations" element={<Reservations />} />
        <Route path="/search" element={<div>Tela Busca</div>} />
      </Routes>
    </MemoryRouter>
  );

describe('Página Minhas Reservas', () => {
  beforeEach(() => {
    mockListMine.mockReset();
    mockCancel.mockReset();
    mockUnitGet.mockReset();
    mockCategoriesList.mockReset();
    mockToast.mockReset();
    mockUnitGet.mockResolvedValue(unidade as never);
    mockCategoriesList.mockResolvedValue([{ id: 'c1', name: 'Futebol' }] as never);
    mockListMine.mockResolvedValue([
      reserva('r1', ReservationStatus.CONFIRMED, 2),
      reserva('r2', ReservationStatus.COMPLETED, -5),
    ] as never);
  });

  it('separa as reservas em "Próximas" e "Histórico" com a contagem de cada uma', async () => {
    renderReservations();

    expect(await screen.findByRole('tab', { name: /próximas \(1\)/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /histórico \(1\)/i })).toBeInTheDocument();
  });

  it('mostra os dados da reserva futura: quadra, endereço, status, valor e categoria', async () => {
    renderReservations();

    expect(await screen.findByRole('heading', { name: 'Arena Sport Center' })).toBeInTheDocument();
    expect(screen.getByText('Rua das Flores, 123')).toBeInTheDocument();
    expect(screen.getByText('Confirmada')).toBeInTheDocument();
    expect(screen.getByText('R$ 120.00')).toBeInTheDocument();
    expect(screen.getByText('Futebol')).toBeInTheDocument();
  });

  it('cancela a reserva e atualiza o status na tela', async () => {
    mockCancel.mockResolvedValue({} as never);
    renderReservations();

    await userEvent.click(await screen.findByRole('button', { name: /cancelar reserva/i }));

    await waitFor(() => expect(mockCancel).toHaveBeenCalledWith('r1'));
    expect(await screen.findByText('Cancelada')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /cancelar reserva/i })).not.toBeInTheDocument();
    expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({ title: 'Reserva cancelada' }));
  });

  it('mantém o status e avisa o erro quando o cancelamento falha', async () => {
    mockCancel.mockRejectedValue(new ApiError('Não é possível cancelar esta reserva', 400));
    renderReservations();

    await userEvent.click(await screen.findByRole('button', { name: /cancelar reserva/i }));

    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({ variant: 'destructive', description: 'Não é possível cancelar esta reserva' })
      )
    );
    expect(screen.getByText('Confirmada')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /cancelar reserva/i })).toBeEnabled();
  });

  it('oferece o cancelamento para reservas pendentes', async () => {
    mockListMine.mockResolvedValue([reserva('r3', ReservationStatus.PENDING, 3)] as never);
    renderReservations();

    expect(await screen.findByText('Pendente')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /cancelar reserva/i })).toBeInTheDocument();
  });

  it.each([
    [ReservationStatus.CANCELLED, 'Cancelada'],
    [ReservationStatus.REJECTED, 'Rejeitada'],
  ])('não oferece cancelamento para reservas %s', async (status, rotulo) => {
    mockListMine.mockResolvedValue([reserva('r4', status, 3)] as never);
    renderReservations();

    expect(await screen.findByText(rotulo)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /cancelar reserva/i })).not.toBeInTheDocument();
  });

  it('mostra as reservas passadas na aba Histórico, sem opção de cancelar', async () => {
    renderReservations();
    await screen.findByRole('heading', { name: 'Arena Sport Center' });

    await userEvent.click(screen.getByRole('tab', { name: /histórico/i }));

    expect(await screen.findByText('Concluída')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /cancelar reserva/i })).not.toBeInTheDocument();
  });

  it('mostra o estado vazio e leva para a busca quando não há reservas', async () => {
    mockListMine.mockResolvedValue([] as never);
    renderReservations();

    expect(await screen.findByText('Nenhuma reserva próxima')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /buscar quadras/i }));
    expect(await screen.findByText('Tela Busca')).toBeInTheDocument();
  });

  it('avisa o erro quando não consegue carregar as reservas', async () => {
    mockListMine.mockRejectedValue(new ApiError('Não foi possível conectar à API.', 0));
    renderReservations();

    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({ variant: 'destructive', description: 'Não foi possível conectar à API.' })
      )
    );
  });
});
