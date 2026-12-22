// The scope includes the repository path. Other games on this origin keep their own caches.
const scope = self.registration.scope;
const prefix = 'deus:' + scope + ':';
const livePrefix = prefix + 'live:';
const release = livePrefix + '__VERSION__';
const files = __FILES__.map(file => new URL(file, scope).href);
const assets = new Set(files);
const entry = files.find(url => url.startsWith(scope + 'assets/startup-') && url.endsWith('.js'));
const cached = key => caches.open(release).then(cache => cache.match(key));
const oldReleases = async () => (await caches.keys()).filter(key => key.startsWith(prefix) && key !== release);

async function loadPage(request, key) {
  // The installed worker can outlive a deployment while a game is open.
  // Keep the offline HTML paired with the bundles from its own release.
  const response = await fetch(request, { cache: 'no-cache' }).catch(() => Response.error());
  if (response.ok) return response;
  return (await cached(key)) || response;
}

// Only the original cache-first worker can serve stale HTML on the first reload.
// Capture the foreground tab before downloading, never a tab switched to later.
let refreshId;
function gameTab(client) {
  return client.focused && client.visibilityState === 'visible' && client.frameType === 'top-level' &&
    client.url.startsWith(scope) && /^[a-z]{2}\/(index\.html)?([?#]|$)/.test(client.url.slice(scope.length));
}

async function install() {
  if (self.registration.active) {
    const keys = await oldReleases();
    if (keys.length && !keys.some(key => key.startsWith(livePrefix))) {
      // The first cache belongs to the incumbent. A later one may still be waiting.
      if (entry && !(await caches.match(entry, { cacheName: keys[0] }))) {
        const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        refreshId = windows.find(gameTab)?.id;
      }
    }
  }
  const cache = await caches.open(release);
  await cache.addAll(files.map(url => new Request(url, { cache: 'reload' })));
  await self.skipWaiting();
}

async function activate() {
  await self.clients.claim();
  const windows = await self.clients.matchAll({ type: 'window' });
  const obsolete = await oldReleases();
  // Keep the last build's lazy episode bundles available to open games.
  if (windows.length) {
    if (obsolete.some(key => key.startsWith(livePrefix))) obsolete.pop();
    else obsolete.shift();
  }
  await Promise.all(obsolete.map(key => caches.delete(key)));
  if (!entry) return;
  const notice = { type: 'deus:update', entry };
  for (const tab of windows) {
    if (tab.id !== refreshId || !gameTab(tab)) {
      tab.postMessage(notice);
      continue;
    }
    // A network-first page may already contain the new UI. Only legacy pages
    // that cannot acknowledge the notice need the one-time navigation.
    const channel = new MessageChannel();
    const handled = await new Promise(resolve => {
      const timer = setTimeout(() => resolve(false), 1000);
      channel.port1.onmessage = () => { clearTimeout(timer); resolve(true); };
      tab.postMessage(notice, [channel.port2]);
    });
    channel.port1.close();
    if (handled) continue;
    const current = await self.clients.get(tab.id);
    if (!current || !gameTab(current)) continue;
    const url = new URL(current.url);
    url.searchParams.set('game-updated', '1');
    // Navigation needs activation to finish before it can fetch the page.
    void current.navigate(url.href).catch(() => { /* Tab closed during activation. */ });
  }
}

async function previousAsset(request) {
  const [previous] = await oldReleases();
  const hit = previous && await caches.match(request, { cacheName: previous });
  return hit || fetch(request);
}

self.addEventListener('install', event => event.waitUntil(install()));
self.addEventListener('activate', event => event.waitUntil(activate()));
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return;
  const url = new URL(request.url);
  const page = request.mode === 'navigate';
  if (page) {
    if (url.pathname.endsWith('/')) url.pathname += 'index.html';
    url.search = '';
  }
  if (!assets.has(url.href)) {
    if (!page && url.href.startsWith(scope + 'assets/')) {
      event.respondWith(previousAsset(request));
    }
    return;
  }
  event.respondWith(page ? loadPage(request, url.href) : cached(url.href).then(hit => hit || fetch(request)));
});
