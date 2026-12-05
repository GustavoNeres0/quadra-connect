import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { setToken } from '@/lib/api';

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<div>Tela de Login</div>} />
        <Route
          path="/home"
          element={
            <ProtectedRoute>
              <div>Área Protegida</div>
            </ProtectedRoute>
          }
        />
      </Routes>
    </MemoryRouter>
  );

describe('ProtectedRoute', () => {
  beforeEach(() => localStorage.clear());

  it('redireciona para /login quando o usuário não está autenticado', () => {
    renderAt('/home');

    expect(screen.getByText('Tela de Login')).toBeInTheDocument();
    expect(screen.queryByText('Área Protegida')).not.toBeInTheDocument();
  });

  it('exibe a página protegida quando há token', () => {
    setToken('abc');

    renderAt('/home');

    expect(screen.getByText('Área Protegida')).toBeInTheDocument();
    expect(screen.queryByText('Tela de Login')).not.toBeInTheDocument();
  });

  it('volta a bloquear o acesso depois que o token é removido (logout)', () => {
    setToken('abc');
    setToken(null);

    renderAt('/home');

    expect(screen.getByText('Tela de Login')).toBeInTheDocument();
  });
});
