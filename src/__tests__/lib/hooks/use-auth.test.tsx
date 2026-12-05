import { renderHook } from '@testing-library/react';
import { useAuth } from '@/hooks/use-auth';
import { setToken } from '@/lib/api';

describe('useAuth', () => {
  beforeEach(() => localStorage.clear());

  it('indica não autenticado quando não há token', () => {
    const { result } = renderHook(() => useAuth());
    expect(result.current.isAuthenticated).toBe(false);
  });

  it('indica autenticado quando há token salvo', () => {
    setToken('abc');
    const { result } = renderHook(() => useAuth());
    expect(result.current.isAuthenticated).toBe(true);
  });
});
