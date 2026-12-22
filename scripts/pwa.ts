import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';

export function offlineGame(): Plugin {
  return {
    name: 'deus-offline',
    apply: 'build',
    writeBundle({ dir }, bundle) {
      if (!dir) return;
      // Include lazy episodes, languages and the fonts copied from public/.
      const files = [...Object.keys(bundle).filter(f => /\.(?:html|css|js|webp|png|woff2?|webmanifest)$/.test(f)),
        'favicon.png', 'icon-180.png', 'icon-192.png', 'icon-512.png'].sort();
      const worker = readFileSync('scripts/worker.js', 'utf8');
      const hash = createHash('sha256').update(worker);
      for (const file of files) hash.update(file).update(readFileSync(resolve(dir, file)));
      const version = hash.digest('hex').slice(0, 20);
      writeFileSync(resolve(dir, 'sw.js'), worker.replace('__VERSION__', version).replace('__FILES__', JSON.stringify(files)));
    },
  };
}
