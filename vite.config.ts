import { offlineGame } from './scripts/pwa';
import { defineConfig } from 'vite';
import solid from 'vite-plugin-solid';
import { gamePages } from './scripts/pages';

export default defineConfig({
  plugins: [gamePages(), solid(), offlineGame()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          // Keep the galaxy's shared noise functions out of the finale bundle.
          startup: ['./src/index.tsx', './src/render/noise.ts'],
          locale: ['./src/locales/index.ts'],
          finales: ['./src/render/finale.ts'],
          scenarios: ['./src/scenarios/chemistry.ts', './src/scenarios/evolution.ts'],
        },
      },
    },
  },
});
