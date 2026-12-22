import ru from '../src/locales/privacy/ru.json';
import en from '../src/locales/privacy/en.json';
import zh from '../src/locales/privacy/zh.json';
import game from '../src/locales/ru.json';

const copies = { ru, en, zh };
const languages = { ru: 'Русский', en: 'English', zh: '简体中文' };
const email = game.topBar.bugReport.email;
const githubPages = 'https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection';
const github = 'https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement';

function escape(text: string) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function policyLink(url: string, label: string) {
  return `<a href="${url}" rel="noreferrer">${escape(label)}</a>`;
}

// Plain documents must work without the game, storage, analytics or JavaScript.
function page(language: keyof typeof copies, copy: typeof ru) {
  const hostingLinks = [policyLink(githubPages, copy.githubPages), policyLink(github, copy.github)].join(' · ');
  const links = Object.entries(languages).map(([code, name]) =>
    `<a lang="${code}" hreflang="${code}" href="./${code}.html"${code === language ? ' aria-current="page"' : ''}>${name}</a>`
  );
  return `<!doctype html>
<html lang="${language === 'zh' ? 'zh-Hans' : language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>${escape(copy.title)} · Deus Catalyst</title>
<style>
:root { color-scheme: dark; background: #030609; color: #c3d0dd; font: 1rem/1.65 system-ui,sans-serif; }
body { margin: auto; max-width: 46rem; padding: 1rem 5vw 4rem; overflow-wrap: anywhere; }
nav { display: flex; flex-wrap: wrap; gap: .25rem 1.25rem; border-bottom: 1px solid #304658; }
nav a { padding-block: .75rem; }
a { color: #86dff6; text-underline-offset: .2em; }
a[aria-current] { color: #80e6ac; }
h1,h2 { color: #f3f5f8; line-height: 1.25; }
h1 { font-size: clamp(1.5rem,5vw,2.1rem); }
h2 { font-size: 1.2rem; margin-top: 1.75rem; }
</style>
</head>
<body>
<nav><a href="../">Deus Catalyst</a>${links.join('')}</nav>
<main>
<h1>${escape(copy.title)}</h1>
<p>${escape(copy.intro)} <a href="mailto:${email}">${email}</a></p>
${Object.entries(copy.sections).map(([key, section]) =>
  `<h2>${escape(section.title)}</h2>\n${section.text.map(text => `<p>${escape(text)}</p>`).join('\n')}` +
  (key === 'hosting' ? hostingLinks : '')
).join('\n')}
</main></body></html>`;
}

export const policies = new Map((Object.keys(copies) as (keyof typeof copies)[])
  .map(code => [`privacy/${code}.html`, page(code, copies[code])]));
