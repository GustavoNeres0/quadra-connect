import '@testing-library/jest-dom';

// Silencia apenas os avisos de "future flags" do React Router v6,
// que poluem a saída dos testes e não indicam erro no sistema.
const originalWarn = console.warn;
console.warn = (...args: unknown[]) => {
  if (typeof args[0] === 'string' && args[0].includes('React Router Future Flag Warning')) return;
  originalWarn(...args);
};
