const WERSJA = 'v7'
const CACHE_STATYCZNY = `rachunki-statyczny-${WERSJA}`
const CACHE_DANE = `rachunki-dane-${WERSJA}`

const PLIKI_DO_PRECACHE = [
	'./',
	'./index.html',
	'./offline.html',
	'./style.css',
	'./main.js',
	'./history.html',
	'./history.js',
	'./manifest.json',
	'./icon-192.png',
	'./icon-512.png',
]

// Install – zapisanie plików aplikacji w cache
self.addEventListener('install', event => {
	event.waitUntil(
		Promise.all([
			caches.open(CACHE_STATYCZNY).then(cache => cache.addAll(PLIKI_DO_PRECACHE)),
			caches.open(CACHE_DANE).then(cache => cache.add('./data/suggestions.json')),
		]),
	)
})
// Message – wiadomości od strony
self.addEventListener('message', event => {
	if (event.data === 'SKIP_WAITING') self.skipWaiting()
})

// Activate – usunięcie starych wersji cache
self.addEventListener('activate', event => {
	const aktualne = [CACHE_STATYCZNY, CACHE_DANE]
	event.waitUntil(
		caches.keys().then(keys =>
			Promise.all(
				keys.map(key => {
					if (!aktualne.includes(key)) return caches.delete(key)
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

	// Dane → STALE-WHILE-REVALIDATE: od razu z cache, w tle odświeżenie z sieci
	if (url.pathname.includes('/data/')) {
		event.respondWith(staleWhileRevalidate(event))
		return
	}

	// Pliki aplikacji → CACHE FIRST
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
// Strategia stale-while-revalidate: od razu kopia z cache, w tle nowa wersja z sieci
async function staleWhileRevalidate(event) {
	const cache = await caches.open(CACHE_DANE)
	const fromCache = await cache.match(event.request)

	const fromNetwork = fetch(event.request)
		.then(res => {
			if (res.ok) cache.put(event.request, res.clone())
			return res
		})
		.catch(() => fromCache)

	event.waitUntil(fromNetwork)

	return fromCache || fromNetwork
}
