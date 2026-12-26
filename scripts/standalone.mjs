import { build } from 'vite';
import solid from 'vite-plugin-solid';
import { mkdirSync,writeFileSync } from 'node:fs';
import { dirname,resolve } from 'node:path';

export async function standalone(entry, file, title) {
  const { output } = await build({ configFile:false, plugins:[solid()], logLevel:'error',
    build:{write:false,target:'esnext',assetsInlineLimit:1000000,cssCodeSplit:false,
      rollupOptions:{input:resolve(entry),output:{inlineDynamicImports:true}}}});
  const css = output.filter(x=>x.type==='asset' && x.fileName.endsWith('.css')).map(x=>x.source).join('');
  const js = output.find(x=>x.type==='chunk').code.replace(/<\/script/gi,'<\\/script');
  mkdirSync(dirname(file), {recursive:true});
  writeFileSync(file, `<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><style>${css}</style><body><div id="root"></div><script type="module">${js}</script></body></html>`);
}
