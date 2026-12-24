import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Separate from vite.config.ts: the API tests don't need the React Router
// plugin, so the page build it provides is replaced with an empty stub.
export default defineConfig({
  resolve: {
    alias: {
      'virtual:react-router/server-build': fileURLToPath(
        new URL('./server/test/serverBuildStub.ts', import.meta.url),
      ),
    },
  },
  test: { include: ['server/**/*.test.ts'] },
});
