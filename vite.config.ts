import { defineConfig } from 'vite';
import solid from 'vite-plugin-solid';

export default defineConfig({
  plugins: [solid()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          // Keep the galaxy's shared noise functions out of the finale bundle.
          startup: ['./src/index.tsx', './src/render/noise.ts'],
          finales: ['./src/render/finale.ts'],
          scenarios: ['./src/scenarios/chemistry.ts', './src/scenarios/evolution.ts'],
        },
      },
    },
  },
});
