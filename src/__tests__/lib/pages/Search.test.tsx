import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import Search from '@/pages/Search';
import { unitsApi, categoriesApi, ApiError } from '@/lib/api';

const mockToast = jest.fn();

jest.mock('@/hooks/use-toast', () => ({
  useToast: () => ({ toast: mockToast }),
}));

jest.mock('@/lib/api', () => {
  const actual = jest.requireActual('@/lib/api');
  return {
    ...actual,
    unitsApi: { list: jest.fn() },
    categoriesApi: { list: jest.fn() },
  };
});

const mockUnitsList = jest.mocked(unitsApi.list);
const mockCategoriesList = jest.mocked(categoriesApi.list);

const base = {
  companyId: 'co1',
  description: null,
  requiresConfirmation: false,
  bailValue: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const unidades = [
  { ...base, id: 'u1', categoryId: 'c1', name: 'Arena Sport Center', address: 'Rua das Flores, 123', city: 'Anápolis', state: 'GO', pricePerHour: '120.00' },
  { ...base, id: 'u2', categoryId: 'c2', name: 'Quadra Central Tênis', address: 'Av. Brasil, 456', city: 'Anápolis', state: 'GO', pricePerHour: '80.00' },
  { ...base, id: 'u3', categoryId: 'c3', name: 'Vôlei Praia Club', address: 'Rua do Esporte, 789', city: 'Goiânia', state: 'GO', pricePerHour: '60.00' },
];

const categorias = [
  { id: 'c1', name: 'Futebol' },
  { id: 'c2', name: 'Tênis' },
  { id: 'c3', name: 'Vôlei de Praia' },
];

const LocalAtual = () => {
  const { pathname, search } = useLocation();
  return <div data-testid="local">{pathname + search}</div>;
};

const renderSearch = () =>
  render(
    <MemoryRouter initialEntries={['/search']}>
      <Routes>
        <Route path="/search" element={<Search />} />
        <Route path="/booking" element={<LocalAtual />} />
        <Route path="/chat" element={<LocalAtual />} />
      </Routes>
    </MemoryRouter>
  );

describe('Página de Busca de Quadras', () => {
  beforeEach(() => {
    mockUnitsList.mockReset();
    mockCategoriesList.mockReset();
    mockToast.mockReset();
    mockUnitsList.mockResolvedValue(unidades as never);
    mockCategoriesList.mockResolvedValue(categorias as never);
  });

  it('mostra o indicador de carregamento e depois a quantidade de quadras encontradas', async () => {
    renderSearch();

    expect(screen.getByText(/carregando quadras/i)).toBeInTheDocument();
    expect(await screen.findByText('Foram encontradas 3 Quadras')).toBeInTheDocument();
  });

  it('lista as quadras vindas da API com preço e categoria', async () => {
    renderSearch();

    expect(await screen.findByRole('heading', { name: 'Arena Sport Center' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Quadra Central Tênis' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Vôlei Praia Club' })).toBeInTheDocument();
    expect(screen.getByText('R$ 120.00')).toBeInTheDocument();
    expect(screen.getByText('R$ 80.00')).toBeInTheDocument();
    expect(screen.getAllByText('Futebol').length).toBeGreaterThan(0);
  });

  it('filtra pelo nome ignorando acentos e maiúsculas', async () => {
    renderSearch();
    await screen.findByText('Foram encontradas 3 Quadras');

    await userEvent.type(screen.getByPlaceholderText('Busque pelo nome'), 'TENIS');

    expect(await screen.findByText('Foram encontradas 1 Quadras')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Quadra Central Tênis' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Arena Sport Center' })).not.toBeInTheDocument();
  });

  it('filtra também pelo endereço', async () => {
    renderSearch();
    await screen.findByText('Foram encontradas 3 Quadras');

    await userEvent.type(screen.getByPlaceholderText('Busque pelo nome'), 'flores');

    expect(await screen.findByText('Foram encontradas 1 Quadras')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Arena Sport Center' })).toBeInTheDocument();
  });

  it('avisa quando nenhuma quadra corresponde à busca', async () => {
    renderSearch();
    await screen.findByText('Foram encontradas 3 Quadras');

    await userEvent.type(screen.getByPlaceholderText('Busque pelo nome'), 'xyzxyz');

    expect(await screen.findByText('Nenhuma quadra encontrada')).toBeInTheDocument();
  });

  it('avisa quando a API não devolve nenhuma quadra', async () => {
    mockUnitsList.mockResolvedValue([] as never);
    renderSearch();

    expect(await screen.findByText('Nenhuma quadra encontrada')).toBeInTheDocument();
  });

  it('exibe a mensagem de erro quando a API falha', async () => {
    mockUnitsList.mockRejectedValue(new ApiError('Não foi possível conectar à API.', 0));
    renderSearch();

    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({ variant: 'destructive', description: 'Não foi possível conectar à API.' })
      )
    );
  });

  it('leva para a página de reserva com o id da quadra ao clicar em "Reservar Quadra"', async () => {
    renderSearch();
    await screen.findByText('Foram encontradas 3 Quadras');

    await userEvent.click(screen.getAllByRole('button', { name: /reservar quadra/i })[1]);

    expect(await screen.findByTestId('local')).toHaveTextContent('/booking?courtId=u2');
  });
});
