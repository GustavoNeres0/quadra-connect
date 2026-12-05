import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Register from '@/pages/Register';
import { authApi, ApiError, ProfileType } from '@/lib/api';

const mockToast = jest.fn();

jest.mock('@/hooks/use-toast', () => ({
  useToast: () => ({ toast: mockToast }),
}));

jest.mock('@/lib/api', () => {
  const actual = jest.requireActual('@/lib/api');
  return { ...actual, authApi: { register: jest.fn() } };
});

const mockRegister = jest.mocked(authApi.register);

const renderRegister = () =>
  render(
    <MemoryRouter initialEntries={['/register']}>
      <Routes>
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<div>Tela Login</div>} />
      </Routes>
    </MemoryRouter>
  );

const preencherFormulario = async ({ senha = 'senha123', confirmacao = 'senha123' } = {}) => {
  await userEvent.type(screen.getByPlaceholderText('Digite seu nome completo'), 'Maria Souza');
  await userEvent.type(screen.getByPlaceholderText('seu@email.com'), 'maria@email.com');
  await userEvent.type(screen.getByPlaceholderText('000.000.000-00'), '52998224725');
  await userEvent.type(screen.getByPlaceholderText('(00) 00000-0000'), '62999991234');
  await userEvent.type(screen.getByPlaceholderText('Mínimo 6 caracteres'), senha);
  await userEvent.type(screen.getByPlaceholderText('Digite a senha novamente'), confirmacao);
};

const enviar = () => userEvent.click(screen.getByRole('button', { name: /criar conta/i }));

describe('Página de Cadastro', () => {
  beforeEach(() => {
    mockRegister.mockReset();
    mockToast.mockReset();
  });

  it('aplica a máscara de CPF e de telefone enquanto o usuário digita', async () => {
    renderRegister();

    await userEvent.type(screen.getByPlaceholderText('000.000.000-00'), '52998224725');
    await userEvent.type(screen.getByPlaceholderText('(00) 00000-0000'), '62999991234');

    expect(screen.getByPlaceholderText('000.000.000-00')).toHaveValue('529.982.247-25');
    expect(screen.getByPlaceholderText('(00) 00000-0000')).toHaveValue('(62) 99999-1234');
  });

  it('bloqueia o envio quando as senhas não coincidem', async () => {
    renderRegister();

    await preencherFormulario({ senha: 'senha123', confirmacao: 'outra123' });
    await enviar();

    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({ variant: 'destructive', description: expect.stringMatching(/senhas não coincidem/i) })
    );
    expect(mockRegister).not.toHaveBeenCalled();
  });

  it('bloqueia o envio quando a senha tem menos de 6 caracteres', async () => {
    renderRegister();

    await preencherFormulario({ senha: '12345', confirmacao: '12345' });
    await enviar();

    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({ variant: 'destructive', description: expect.stringMatching(/pelo menos 6 caracteres/i) })
    );
    expect(mockRegister).not.toHaveBeenCalled();
  });

  it('envia o payload aninhado da API, com CPF e telefone só com números, e redireciona para o login', async () => {
    mockRegister.mockResolvedValue({ accessToken: 't', user: {} } as never);
    renderRegister();

    await preencherFormulario();
    await enviar();

    await waitFor(() =>
      expect(mockRegister).toHaveBeenCalledWith({
        email: 'maria@email.com',
        password: 'senha123',
        profileType: ProfileType.CUSTOMER,
        customer: { name: 'Maria Souza', cpf: '52998224725', phone: '62999991234' },
      })
    );
    expect(await screen.findByText('Tela Login')).toBeInTheDocument();
    expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({ title: 'Cadastro realizado!' }));
  });

  it('mostra a mensagem da API e permanece no cadastro quando o e-mail já existe', async () => {
    mockRegister.mockRejectedValue(new ApiError('E-mail já cadastrado', 409));
    renderRegister();

    await preencherFormulario();
    await enviar();

    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({ variant: 'destructive', description: 'E-mail já cadastrado' })
      )
    );
    expect(screen.queryByText('Tela Login')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /criar conta/i })).toBeEnabled();
  });

  it('volta para o login pelo botão "Já tenho conta"', async () => {
    renderRegister();

    await userEvent.click(screen.getByRole('button', { name: /já tenho conta/i }));

    expect(await screen.findByText('Tela Login')).toBeInTheDocument();
  });
});
