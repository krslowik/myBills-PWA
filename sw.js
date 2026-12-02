const WERSJA = 'v2'
const CACHE_STATYCZNY = `rachunki-statyczny-${WERSJA}`

const PLIKI_DO_PRECACHE = [
	'./',
	'./index.html',
	'./offline.html',
	'./style.css',
	'./main.js',
	'./manifest.json',
	'./icon-192.png',
	'./icon-512.png',
]

// Install – zapisanie plików aplikacji w cache
self.addEventListener('install', event => {
	event.waitUntil(caches.open(CACHE_STATYCZNY).then(cache => cache.addAll(PLIKI_DO_PRECACHE)))
	self.skipWaiting()
})

// Activate – usunięcie starych wersji cache
self.addEventListener('activate', event => {
	event.waitUntil(
		caches.keys().then(keys =>
			Promise.all(
				keys.map(key => {
					if (key !== CACHE_STATYCZNY) return caches.delete(key)
				}),
			),
		),
	)
	self.clients.claim()
})

// Fetch – każde żądanie strony przechodzi przez Service Workera
self.addEventListener('fetch', event => {
	const request = event.request
	const url = new URL(request.url)

	// Obsługujemy tylko GET z własnej domeny – resztę zostawiamy przeglądarce
	if (request.method !== 'GET' || url.origin !== self.location.origin) return

	event.respondWith(cacheFirst(request))
})

// Strategia cache first: najpierw cache, a gdy brak – sieć
async function cacheFirst(request) {
	const fromCache = await caches.match(request)
	if (fromCache) return fromCache

	try {
		const fromNetwork = await fetch(request)
		if (fromNetwork.ok) {
			const cache = await caches.open(CACHE_STATYCZNY)
			cache.put(request, fromNetwork.clone())
		}
		return fromNetwork
	} catch (err) {
		// Brak sieci i brak w cache
		if (request.mode === 'navigate') {
			return caches.match('./offline.html')
		}
		return new Response('', { status: 503, statusText: 'Offline' })
	}
}
