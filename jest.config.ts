import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/src/setupTests.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '\\.css$': 'identity-obj-proxy',
    '\\.(jpg|jpeg|png|svg|gif|ico)$': '<rootDir>/__mocks__/fileMock.ts',
  },
  transform: {
    '^.+\\.tsx?$': ['ts-jest', {
      tsconfig: '<rootDir>/tsconfig.app.json',
      useESM: true,
      // O Vite usa import.meta.env, que o Jest (CommonJS) não entende.
      // Este transformador substitui import.meta pelo objeto abaixo durante os testes.
      astTransformers: {
        before: [
          {
            path: 'ts-jest-mock-import-meta',
            options: {
              metaObjectReplacement: {
                env: {
                  VITE_API_BASE_URL: 'http://localhost:3000',
                  VITE_SUPABASE_URL: 'http://localhost:54321',
                  VITE_SUPABASE_PUBLISHABLE_KEY: 'chave-de-teste',
                },
              },
            },
          },
        ],
      },
    }],
  },
  testMatch: [
    '**/__tests__/**/*.{ts,tsx}',
    '**/*.{spec,test}.{ts,tsx}',
  ],
};

export default config;
