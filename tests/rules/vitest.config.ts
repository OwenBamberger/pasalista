import { defineConfig } from 'vitest/config';

// Tests de las reglas de Firestore contra los emuladores. Usar con `npm run test:rules`.
export default defineConfig({
  test: {
    include: ['tests/rules/**/*.test.ts'],
    environment: 'node',
    testTimeout: 20_000,
  },
});
