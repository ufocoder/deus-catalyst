import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import type { HtmlTagDescriptor, Plugin } from 'vite';
import type ru from '../src/locales/ru.json';
import { policies } from './privacy';

const fallback = 'en';
const preview = 'launch.png';
type Metadata = typeof ru.meta;

function escapeHtml(text: string) {
  return text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function pageMetadata(site: string, lang: string, translations: Record<string, Metadata>, game: boolean): HtmlTagDescriptor[] {
  const url = game ? `${site}/${lang}/` : site + '/';
  const image = `${site}/${preview}`;
  const { title, description, numberLocale, imageAlt, genre } = translations[lang];
  const properties = {
    'og:type': 'website',
    'og:title': title,
    'og:description': description,
    'og:locale': numberLocale.replace('-', '_'),
    'og:url': url,
    'og:image': image,
    'og:image:width': '1200',
    'og:image:height': '540',
    'og:image:alt': imageAlt,
  };
  const tags: HtmlTagDescriptor[] = [
    { tag: 'link', attrs: { rel: 'canonical', href: url } },
    { tag: 'link', attrs: { rel: 'alternate', hreflang: 'x-default', href: site + '/' } },
    { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
    { tag: 'meta', attrs: { name: 'twitter:title', content: title } },
    { tag: 'meta', attrs: { name: 'twitter:description', content: description } },
    { tag: 'meta', attrs: { name: 'twitter:image', content: image } },
    { tag: 'meta', attrs: { name: 'twitter:image:alt', content: imageAlt } },
    ...Object.entries(properties).map(([property, content]) => ({ tag: 'meta', attrs: { property, content } })),
  ];
  for (const [code, meta] of Object.entries(translations)) {
    tags.push({ tag: 'link', attrs: { rel: 'alternate', hreflang: code, href: `${site}/${code}/` } });
    if (code !== lang) tags.push({
      tag: 'meta', attrs: { property: 'og:locale:alternate', content: meta.numberLocale.replace('-', '_') },
    });
  }
  if (!game) {
    // Let the picker localize the document without downloading the game dictionaries.
    tags.push({
      tag: 'script', attrs: { type: 'application/json', id: 'page-translations' },
      children: JSON.stringify(translations).replaceAll('<', '\\u003c'),
    });
  } else {
    tags.push(
      { tag: 'link', attrs: { rel: 'manifest', href: '../' + lang + '.webmanifest' } },
      { tag: 'link', attrs: { rel: 'apple-touch-icon', sizes: '180x180', href: '../icon-180.png' } },
      { tag: 'meta', attrs: { name: 'apple-mobile-web-app-title', content: 'Deus Catalyst' } },
    );
  }
  const data = {
    '@context': 'https://schema.org',
    '@type': 'VideoGame',
    name: 'Deus Catalyst',
    url, image, description, genre,
    inLanguage: game ? lang : Object.keys(translations),
    applicationCategory: 'GameApplication',
    gamePlatform: 'Web browser',
    playMode: 'https://schema.org/SinglePlayer',
    isAccessibleForFree: true,
  };
  tags.push({
    tag: 'script',
    attrs: { type: 'application/ld+json' },
    children: JSON.stringify(data).replaceAll('<', '\\u003c'),
  });
  // Keep the charset declaration at the start of each HTML document.
  return tags.map(tag => ({ ...tag, injectTo: 'head' }));
}

export function gamePages(): Plugin {
  const locales = resolve('src/locales');
  const languages = readdirSync(locales)
    .filter(file => /^[a-z]{2}\.json$/.test(file))
    .map(file => file.slice(0, 2));
  if (!languages.includes(fallback)) throw new Error('Missing default locale ' + fallback);
  const template = resolve('index.html');
  const entries = languages.map(language => resolve(language, 'index.html'));
  const site = (process.env.VITE_PROJECT_URL || 'https://ufocoder.github.io/deus-catalyst').replace(/\/+$/, '');

  function manifest(lang: string) {
    const text: typeof ru = JSON.parse(readFileSync(resolve(locales, lang + '.json'), 'utf8'));
    return JSON.stringify({
      id: './', name: 'Deus Catalyst', short_name: 'Deus Catalyst', lang,
      start_url: './' + lang + '/', scope: './', display: 'standalone',
      theme_color: '#030609', background_color: '#030609', description: text.meta.description,
      icons: [192, 512].map(size => ({ src: './icon-' + size + '.png', sizes: size + 'x' + size, type: 'image/png' })),
    });
  }

  return {
    name: 'game-pages',
    enforce: 'pre',
    config: () => ({ build: { rollupOptions: { input: [template, ...entries] } } }),
    // Let Vite resolve nested asset URLs for each page, including builds with --base=./.
    resolveId(id) {
      if (entries.includes(id)) return id;
    },
    load(id) {
      if (entries.includes(id)) return readFileSync(template, 'utf8');
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const path = new URL(request.url || '/', 'http://localhost').pathname;
        const language = languages.find(lang => path === '/' + lang + '.webmanifest');
        if (language) {
          response.setHeader('Content-Type', 'application/manifest+json');
          response.end(manifest(language));
          return;
        }
        const html = policies.get(path.slice(1));
        if (!html) return next();
        response.setHeader('Content-Type', 'text/html; charset=utf-8');
        response.end(html);
      });
    },
    generateBundle() {
      for (const lang of languages) {
        this.emitFile({ type: 'asset', fileName: lang + '.webmanifest', source: manifest(lang) });
      }
      for (const [fileName, source] of policies) {
        this.emitFile({ type: 'asset', fileName, source });
      }
      this.emitFile({ type: 'asset', fileName: 'LICENSE.txt', source: readFileSync('LICENSE.txt', 'utf8') });
      this.emitFile({ type: 'asset', fileName: 'solid-license.txt', source: readFileSync('node_modules/solid-js/LICENSE', 'utf8') });
      const urls = ['', ...languages.map(lang => lang + '/')].map(path => `  <url><loc>${escapeHtml(site)}/${path}</loc></url>`);
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          ...urls,
          '</urlset>',
        ].join('\n'),
      });
      this.emitFile({ type: 'asset', fileName: preview, source: readFileSync('.github/readme-launch.png') });
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        // Vite's development server falls back to index.html for language URLs.
        const path = new URL(ctx.originalUrl || ctx.path, 'http://localhost').pathname;
        const segment = path.replace(/\/(index\.html)?$/, '').split('/').pop();
        const code = languages.find(language => language === segment);
        const lang = code || fallback;
        const read = (language: string): typeof ru => JSON.parse(readFileSync(resolve(locales, language + '.json'), 'utf8'));
        const text = read(lang);
        const translations = Object.fromEntries(languages.map(key => [key, key === lang ? text.meta : read(key).meta]));
        const page = code ? html : readFileSync(resolve('scripts/languages.html'), 'utf8');
        const values: Record<string, string> = {
          lang,
          languages: languages.join(' '),
          'meta.title': text.meta.title,
          'meta.description': text.meta.description,
          'actions.restart': text.actions.restart,
          'storage.policy': text.prologue.storage.policy,
          'storage.language': text.prologue.storage.language,
        };
        for (const [key, value] of Object.entries(text.startup)) values[`startup.${key}`] = value;
        const content = page.replace(/\{\{([\w.]+)\}\}/g, (_, key: string) => {
          const value = values[key];
          if (typeof value !== 'string') throw new Error(`Missing ${lang} page text: ${key}`);
          return escapeHtml(value);
        });
        return { html: content, tags: pageMetadata(site, lang, translations, !!code) };
      },
    },
  };
}
