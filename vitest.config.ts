import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      include: ['src/**/*.ts'],
    },
    include: ['tests/**/*.test.ts', 'holdout/**/*.holdout.test.ts'],
  },
});