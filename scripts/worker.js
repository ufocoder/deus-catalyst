// The scope includes the repository path. Other games on this origin keep their own caches.
const scope = self.registration.scope;
const prefix = 'deus:' + scope + ':';
const release = prefix + '__VERSION__';
const files = __FILES__.map(file => new URL(file, scope).href);
const assets = new Set(files);
const cached = key => caches.open(release).then(cache => cache.match(key));

async function loadPage(request, key) {
  // The installed worker can outlive a deployment while a game is open.
  // Keep the offline HTML paired with the bundles from its own release.
  const response = await fetch(request, { cache: 'no-cache' }).catch(() => Response.error());
  if (response.ok) return response;
  return (await cached(key)) || response;
}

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
  const page = request.mode === 'navigate';
  if (page) {
    if (url.pathname.endsWith('/')) url.pathname += 'index.html';
    url.search = '';
  }
  if (!assets.has(url.href)) return;
  event.respondWith(page ? loadPage(request, url.href) : cached(url.href).then(hit => hit || fetch(request)));
});
