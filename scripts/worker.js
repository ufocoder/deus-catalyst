// The scope includes the repository path. Other games on this origin keep their own caches.
const scope = self.registration.scope;
const prefix = 'deus:' + scope + ':';
const release = prefix + '__VERSION__';
const files = __FILES__.map(file => new URL(file, scope).href);
const assets = new Set(files);
self.addEventListener('install', event => {
  event.waitUntil(caches.open(release).then(cache =>
    cache.addAll(files.map(url => new Request(url, { cache: 'reload' })))));
});
// Let the previous version finish its open games before deleting its assets.
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(prefix) && key !== release)
    .map(key => caches.delete(key)))));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return;
  const url = new URL(request.url);
  if (request.mode === 'navigate') {
    if (url.pathname.endsWith('/')) url.pathname += 'index.html';
    url.search = '';
  }
  if (!assets.has(url.href)) return;
  event.respondWith(caches.open(release).then(cache => cache.match(url.href))
    .then(hit => hit || fetch(request)));
});
