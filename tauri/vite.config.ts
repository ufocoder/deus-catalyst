import { resolve } from 'node:path';
import { mergeConfig } from 'vite';
import website from '../vite.config';

// Run from the repository root so the game's multi-page plugin sees all locales.
export default mergeConfig({
  ...website,
  plugins: website.plugins?.filter(plugin => !(plugin && 'name' in plugin && plugin.name === 'deus-offline')),
}, {
  base: './',
  build: { outDir: 'tauri/dist' },
  define: {
    'import.meta.env.VITE_PROJECT_URL': JSON.stringify('https://ufocoder.github.io/deus-catalyst/'),
  },
  resolve: {
    alias: [{ find: /^\.\/(ui\/)?InstallGame$/, replacement: resolve('tauri/native.ts') }],
  },
});
