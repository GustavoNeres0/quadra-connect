import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Login from '@/pages/Login';
<<<<<<< Updated upstream
import { authApi } from '@/lib/api';

// O cliente HTTP usa import.meta (Vite), que o Jest não suporta: mock da camada de API.
jest.mock('@/lib/api', () => ({
  authApi: { login: jest.fn() },
  ApiError: class ApiError extends Error {},
}));

const mockLogin = authApi.login as jest.Mock;
=======
import { authApi, ApiError } from '@/lib/api';

const mockToast = jest.fn();

jest.mock('@/hooks/use-toast', () => ({
  useToast: () => ({ toast: mockToast }),
}));

jest.mock('@/lib/api', () => {
  const actual = jest.requireActual('@/lib/api');
  return { ...actual, authApi: { login: jest.fn() } };
});

const mockLogin = jest.mocked(authApi.login);
>>>>>>> Stashed changes

const renderLogin = () =>
  render(
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/home" element={<div>Tela Home</div>} />
        <Route path="/register" element={<div>Tela Cadastro</div>} />
        <Route path="/forgot-password" element={<div>Tela Recuperar Senha</div>} />
      </Routes>
    </MemoryRouter>
  );

const preencherEEnviar = async (email = 'user@test.com', senha = 'senha123') => {
  await userEvent.type(screen.getByPlaceholderText(/email/i), email);
  await userEvent.type(screen.getByPlaceholderText(/senha/i), senha);
  await userEvent.click(screen.getByRole('button', { name: /^login$/i }));
};

describe('Página de Login', () => {
  beforeEach(() => {
    mockLogin.mockReset();
    mockToast.mockReset();
  });

  it('renderiza os campos de email e senha', () => {
    renderLogin();
    expect(screen.getByPlaceholderText(/email/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/senha/i)).toBeInTheDocument();
  });

  it('permite digitar no campo de email', async () => {
    renderLogin();
    const emailInput = screen.getByPlaceholderText(/email/i);
    await userEvent.type(emailInput, 'teste@email.com');
    expect(emailInput).toHaveValue('teste@email.com');
  });

<<<<<<< Updated upstream
  it('chama a API de login com email e senha corretos', async () => {
    mockLogin.mockResolvedValueOnce({ accessToken: 'token' });
    renderLogin();

    await userEvent.type(screen.getByPlaceholderText(/email/i), 'user@test.com');
    await userEvent.type(screen.getByPlaceholderText(/senha/i), 'senha123');
    await userEvent.click(screen.getByRole('button', { name: /^login$/i }));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('user@test.com', 'senha123');
    });
  });

=======
  it('exibe erro e não chama a API ao enviar com campos vazios', async () => {
    renderLogin();

    await userEvent.click(screen.getByRole('button', { name: /^login$/i }));

    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({
        variant: 'destructive',
        description: expect.stringMatching(/preencha todos os campos/i),
      })
    );
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it('chama authApi.login com e-mail e senha e redireciona para /home', async () => {
    mockLogin.mockResolvedValue({ accessToken: 'token', user: {} } as never);
    renderLogin();

    await preencherEEnviar('user@test.com', 'senha123');

    await waitFor(() => expect(mockLogin).toHaveBeenCalledWith('user@test.com', 'senha123'));
    expect(await screen.findByText('Tela Home')).toBeInTheDocument();
  });

  it('mostra a mensagem da API e permanece no login quando as credenciais são inválidas', async () => {
    mockLogin.mockRejectedValue(new ApiError('Credenciais inválidas', 401));
    renderLogin();

    await preencherEEnviar('user@test.com', 'errada');

    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({ variant: 'destructive', description: 'Credenciais inválidas' })
      )
    );
    expect(screen.queryByText('Tela Home')).not.toBeInTheDocument();
    expect(screen.getByPlaceholderText(/email/i)).toBeInTheDocument();
  });

  it('desabilita o botão e mostra "Entrando..." enquanto a requisição está em andamento', async () => {
    let resolver: (value: never) => void = () => undefined;
    mockLogin.mockReturnValue(new Promise((resolve) => (resolver = resolve)) as never);
    renderLogin();

    await preencherEEnviar();

    const botao = await screen.findByRole('button', { name: /entrando/i });
    expect(botao).toBeDisabled();

    resolver({ accessToken: 't', user: {} } as never);
    expect(await screen.findByText('Tela Home')).toBeInTheDocument();
  });

  it('navega para o cadastro e para a recuperação de senha pelos links da tela', async () => {
    renderLogin();
    await userEvent.click(screen.getByRole('button', { name: /esqueceu sua senha/i }));
    expect(await screen.findByText('Tela Recuperar Senha')).toBeInTheDocument();
  });

  it('navega para o cadastro ao clicar em "Cadastrar"', async () => {
    renderLogin();
    await userEvent.click(screen.getByRole('button', { name: /cadastrar/i }));
    expect(await screen.findByText('Tela Cadastro')).toBeInTheDocument();
  });
>>>>>>> Stashed changes
});
