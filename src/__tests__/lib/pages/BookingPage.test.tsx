import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import BookingPage from '@/pages/BookingPage';
import { unitsApi, categoriesApi, reservationsApi, ApiError } from '@/lib/api';

const mockToast = jest.fn();

jest.mock('@/hooks/use-toast', () => ({
  useToast: () => ({ toast: mockToast }),
}));

jest.mock('@/lib/api', () => {
  const actual = jest.requireActual('@/lib/api');
  return {
    ...actual,
    unitsApi: { get: jest.fn() },
    categoriesApi: { list: jest.fn() },
    reservationsApi: { create: jest.fn() },
  };
});

const mockUnitGet = jest.mocked(unitsApi.get);
const mockCategoriesList = jest.mocked(categoriesApi.list);
const mockCreate = jest.mocked(reservationsApi.create);

const unidade = {
  id: 'u1',
  companyId: 'co1',
  categoryId: 'c1',
  name: 'Arena Sport Center',
  description: 'Quadra society com grama sintética',
  address: 'Rua das Flores, 123',
  city: 'Anápolis',
  state: 'GO',
  pricePerHour: '120.00',
  requiresConfirmation: false,
  bailValue: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const renderBooking = (url = '/booking?courtId=u1') =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/booking" element={<BookingPage />} />
        <Route path="/reservations" element={<div>Tela Minhas Reservas</div>} />
        <Route path="/search" element={<div>Tela Busca</div>} />
      </Routes>
    </MemoryRouter>
  );

const informarHorario = (horario: string) =>
  fireEvent.change(screen.getByLabelText(/horário de início/i), { target: { value: horario } });

const confirmar = () => userEvent.click(screen.getByRole('button', { name: /confirmar reserva/i }));

describe('Página de Agendamento', () => {
  beforeEach(() => {
    mockUnitGet.mockReset();
    mockCategoriesList.mockReset();
    mockCreate.mockReset();
    mockToast.mockReset();
    mockUnitGet.mockResolvedValue(unidade as never);
    mockCategoriesList.mockResolvedValue([{ id: 'c1', name: 'Futebol' }] as never);
  });

  it('carrega a quadra pelo courtId da URL e mostra seus dados', async () => {
    renderBooking();

    expect(await screen.findByRole('heading', { name: 'Arena Sport Center' })).toBeInTheDocument();
    expect(mockUnitGet).toHaveBeenCalledWith('u1');
    expect(screen.getByText('Futebol')).toBeInTheDocument();
    expect(screen.getByText('Rua das Flores, 123')).toBeInTheDocument();
    expect(screen.getAllByText('R$ 120.00').length).toBeGreaterThan(0);
  });

  it('mostra "Quadra não encontrada" quando a URL não traz courtId', async () => {
    renderBooking('/booking');

    expect(await screen.findByText('Quadra não encontrada.')).toBeInTheDocument();
    expect(mockUnitGet).not.toHaveBeenCalled();
  });

  it('mostra "Quadra não encontrada" e avisa o erro quando a API não encontra a quadra', async () => {
    mockUnitGet.mockRejectedValue(new ApiError('Unit not found', 404));
    renderBooking('/booking?courtId=inexistente');

    expect(await screen.findByText('Quadra não encontrada.')).toBeInTheDocument();
    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({ variant: 'destructive', description: 'Unit not found' })
    );
  });

  it('exige o horário de início antes de reservar', async () => {
    renderBooking();
    await screen.findByRole('heading', { name: 'Arena Sport Center' });

    await confirmar();

    expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({ title: 'Campos obrigatórios' }));
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('cria a reserva com unitId, horários em ISO (1h de duração) e preço total', async () => {
    mockCreate.mockResolvedValue({} as never);
    renderBooking();
    await screen.findByRole('heading', { name: 'Arena Sport Center' });

    informarHorario('18:00');
    await confirmar();

    await waitFor(() => expect(mockCreate).toHaveBeenCalledTimes(1));
    const payload = mockCreate.mock.calls[0][0];
    const inicio = new Date(payload.startTime);
    const fim = new Date(payload.endTime);

    expect(payload.unitId).toBe('u1');
    expect(inicio.getHours()).toBe(18);
    expect(inicio.getMinutes()).toBe(0);
    expect(fim.getTime() - inicio.getTime()).toBe(60 * 60 * 1000);
    expect(payload.totalPrice).toBe(120);
  });

  it('redireciona para "Minhas Reservas" depois de confirmar', async () => {
    mockCreate.mockResolvedValue({} as never);
    renderBooking();
    await screen.findByRole('heading', { name: 'Arena Sport Center' });

    informarHorario('18:00');
    await confirmar();

    expect(await screen.findByText('Tela Minhas Reservas')).toBeInTheDocument();
    expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({ title: 'Reserva confirmada!' }));
  });

  it('mostra o erro da API e permanece na página quando o horário está ocupado', async () => {
    mockCreate.mockRejectedValue(new ApiError('Horário indisponível para esta quadra', 409));
    renderBooking();
    await screen.findByRole('heading', { name: 'Arena Sport Center' });

    informarHorario('18:00');
    await confirmar();

    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({ variant: 'destructive', description: 'Horário indisponível para esta quadra' })
      )
    );
    expect(screen.queryByText('Tela Minhas Reservas')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /confirmar reserva/i })).toBeEnabled();
  });

  it('volta para a busca pelo botão "Voltar"', async () => {
    renderBooking();
    await screen.findByRole('heading', { name: 'Arena Sport Center' });

    await userEvent.click(screen.getByRole('button', { name: /voltar/i }));

    expect(await screen.findByText('Tela Busca')).toBeInTheDocument();
  });
});
