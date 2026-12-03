// Pinpals service worker – bump VERSION on every change
const VERSION = 'pinpals-v8';
const SHELL = ['./', 'index.html', 'style.css', 'places.js', 'app.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css', 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',
  'https://unpkg.com/leaflet.markercluster@1.5.3/dist/MarkerCluster.css', 'https://unpkg.com/leaflet.markercluster@1.5.3/dist/leaflet.markercluster.js',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js',
  'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js'];
const TILES = 'pinpals-tiles';

self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== TILES).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Only our own files and the libraries above. Town search, login and sync always go to the internet.
  const ours = u.origin === location.origin || SHELL.includes(u.href);
  if (!ours && !u.hostname.includes('tile.openstreetmap.org')) return;
  if (u.hostname.includes('tile.openstreetmap.org')) {
    // Map tiles: cached ones work offline
    e.respondWith(caches.open(TILES).then(async c => {
      const hit = await c.match(e.request);
      if (hit) return hit;
      const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r;
    }));
    return;
  }
  // App files: fast from cache, refreshed in the background
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    // Our own files: always ask the server (the browser would otherwise reuse a copy for 10 minutes)
    const get = u.origin === location.origin ? fetch(u.href, { cache: 'no-cache' }) : fetch(e.request);
    const net = get.then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
