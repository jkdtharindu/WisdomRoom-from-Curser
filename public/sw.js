const CACHE_NAME = 'wisdomroot-v1';
const STATIC_ASSETS = [
  '/',
  '/auth',
  '/dashboard',
  '/grocery',
  '/onboarding',
  '/css/main.css',
  '/css/shopping.css',
  '/js/i18n.js',
  '/js/modules/app.js',
  '/locales/en.json',
  '/locales/si.json',
  '/locales/hi.json',
  '/manifest.json',
  '/pages/index.html',
  '/pages/auth.html',
  '/pages/dashboard.html',
  '/pages/grocery.html',
  '/pages/onboarding.html'
];

const RUNTIME_CACHE = 'wisdomroot-runtime-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS).catch((err) => {
        console.warn('Some static assets failed to cache:', err);
        return Promise.allSettled(
          STATIC_ASSETS.map(url => cache.add(url).catch(e => console.warn(`Failed: ${url}`, e)))
        );
      });
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter(key => key !== CACHE_NAME && key !== RUNTIME_CACHE).map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== 'GET') return;

  if (url.pathname.startsWith('/api/grocery')) {
    event.respondWith(runtimeCacheStrategy(request));
    return;
  }

  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.includes('.')
  ) {
    if (url.pathname.startsWith('/api/')) {
      event.respondWith(networkFirst(request));
    } else {
      event.respondWith(cacheFirst(request));
    }
    return;
  }

  event.respondWith(cacheFirst(request));
});

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;

  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const fallback = await caches.match('/pages/index.html');
    return fallback || new Response('Offline — WisdomRoot unavailable', {
      status: 503,
      headers: { 'Content-Type': 'text/plain' }
    });
  }
}

async function networkFirst(request) {
  try {
    const response = await fetch(request);
    return response;
  } catch {
    const cached = await caches.match(request);
    return cached || new Response(JSON.stringify({ error: 'Offline' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

async function runtimeCacheStrategy(request) {
  const cache = await caches.open(RUNTIME_CACHE);

  try {
    const response = await fetch(request);
    if (response.ok) {
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;

    const staticCached = await caches.match(request);
    return staticCached || new Response(JSON.stringify({ error: 'Offline — grocery data unavailable' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
