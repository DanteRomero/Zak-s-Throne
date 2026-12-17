/* Service worker: el juego arranca sin conexión. Primero pide a la red (así cada versión nueva llega enseguida)
   y, si no hay red, usa la última copia guardada. Supabase y cualquier otro sitio pasan derecho, sin copia.
   Si agregás un archivo a index.html, sumalo a FILES (tests/ui.test.js lo controla). */
const CACHE = 'zak-throne-v1';
const FILES = [
  './', 'index.html', 'privacidad.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'src/style.css',
  'src/config.js', 'src/data.js', 'src/npcs.js', 'src/world.js', 'src/pixel.js', 'src/outfits.js', 'src/render.js', 'src/game.js', 'src/bosses.js',
  'src/dimension.js', 'src/items.js', 'src/realm.js', 'src/weather.js', 'src/companions.js', 'src/companions-art.js',
  'src/companion-levels.js', 'src/kennel.js', 'src/truco.js', 'src/medals.js', 'src/wanderer.js', 'src/weekly.js', 'src/bestiary.js',
  'src/counter.js', 'src/forest.js', 'src/enchant.js', 'src/events.js', 'src/events-art.js', 'src/temple.js', 'src/temple-bosses.js', 'src/temple-weapons.js', 'src/temple-art.js', 'src/temple-sprites.js', 'src/intro.js', 'src/story.js', 'src/sky.js', 'src/sky-pets.js', 'src/sky-art.js', 'src/sky-beasts.js', 'src/fountains.js', 'src/pet-coats.js', 'src/ranking.js', 'src/cloud.js', 'src/worlds.js', 'src/ui.js', 'src/ui-extras.js', 'src/ui-looks.js', 'src/ui-codex.js', 'src/ui-enchant.js', 'src/ui-events.js', 'src/ui-worlds.js', 'src/ui-sky.js'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES.map(file => new Request(file, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('zak-throne-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith(fetch(request, { cache: 'no-cache' }).then(response => {
    if (response.ok && response.type === 'basic') { const copy = response.clone(); caches.open(CACHE).then(cache => cache.put(request, copy)); }
    return response;
  }).catch(() => caches.match(request, { ignoreSearch: true }).then(cached => cached || (request.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
