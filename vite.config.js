import { defineConfig } from 'vite';

export default defineConfig({
  base: '/dnd-rpg/', // Update to match your GitHub repository name
  server: { port: 3000, open: true },
  build: { target: 'esnext' },
  optimizeDeps: { esbuildOptions: { target: 'esnext' } },
});
