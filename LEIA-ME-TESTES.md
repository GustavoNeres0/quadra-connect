# Testes do front-end (consumidor) — Quadra Connect

## Como instalar
1. Extraia este .zip na RAIZ do projeto (a pasta que contém o package.json), aceitando substituir:
   - jest.config.ts
   - src/setupTests.ts
   - src/__tests__/lib/pages/Login.test.tsx
2. Instale a única dependência nova:

       npm install -D ts-jest-mock-import-meta

3. Apague o arquivo solto (não é um teste válido, só lixo de copiar/colar):

       src\__tests__\lib\pages\Login.test.tsx  com mock do Supabase

   Se existir a pasta duplicada src\src\, apague também.

## Como rodar
    npm test                 # roda tudo
    npm run test:coverage    # roda tudo e mostra a cobertura
    npx jest src/__tests__/lib/pages/Login   # roda só um arquivo

## O que é coberto (89 testes)
| Área | Arquivo de teste | O que valida |
|---|---|---|
| Cliente HTTP | lib/api/client.test.ts | Token JWT, headers, query string, erros da API, backend fora do ar |
| Autenticação | lib/api/auth.test.ts | Login, cadastro (payload aninhado), logout, /auth/me |
| Recursos | lib/api/resources.test.ts | Quadras, categorias, reservas (cancelar = PATCH), perfil |
| Proteção de rotas | hooks/use-auth.test.tsx, components/ProtectedRoute.test.tsx | Bloqueia sem login, libera com token |
| Login | pages/Login.test.tsx | Validação, sucesso, erro da API, botão em carregamento |
| Cadastro | pages/Register.test.tsx | Máscaras, senhas, payload enviado, e-mail duplicado |
| Busca | pages/Search.test.tsx | Listagem, filtro por texto/acento, vazio, erro, navegação |
| Agendamento | pages/BookingPage.test.tsx | Carregar quadra, validação, horários ISO, conflito de horário |
| Minhas Reservas | pages/Reservations.test.tsx | Próximas/Histórico, cancelar, status que não permitem cancelar |

## Por que o jest.config.ts mudou
O Vite usa import.meta.env, que o Jest não entende ("Cannot use 'import.meta' outside a module").
Sem o transformador ts-jest-mock-import-meta, qualquer teste que importe @/lib/api quebra,
inclusive o Login.test.tsx antigo. O código do sistema NÃO foi alterado.

## Fora do escopo desta suíte
Home, Profile, Onboarding, ForgotPassword/ResetPassword e ChatPage (mockada).
