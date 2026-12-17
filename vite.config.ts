import { defineConfig } from 'vite';
import solid from 'vite-plugin-solid';

export default defineConfig({
  plugins: [solid()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          scenarios: ['./src/scenarios/chemistry.ts', './src/scenarios/evolution.ts'],
        },
      },
    },
  },
});
