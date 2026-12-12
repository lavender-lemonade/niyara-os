import {defineConfig} from 'vitest/config';

export default defineConfig({
  test:{include:['tests/unit/**/*.test.mjs'],hookTimeout:30000,testTimeout:30000}
});
