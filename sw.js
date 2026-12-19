const WERSJA = 'v14'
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
	'./maskable-192.png',
	'./maskable-512.png',
]

self.addEventListener('install', event => {
	event.waitUntil(
		Promise.all([
			caches.open(CACHE_STATYCZNY).then(cache => cache.addAll(PLIKI_DO_PRECACHE)),
			caches.open(CACHE_DANE).then(cache => cache.add('./data/suggestions.json')),
		]),
	)
})
self.addEventListener('message', event => {
	if (event.data === 'SKIP_WAITING') self.skipWaiting()
})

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

self.addEventListener('fetch', event => {
	const request = event.request
	const url = new URL(request.url)

	if (request.method !== 'GET' || url.origin !== self.location.origin) return

	if (url.pathname.includes('/data/')) {
		event.respondWith(staleWhileRevalidate(event))
		return
	}

	event.respondWith(cacheFirst(request))
})

async function cacheFirst(request) {
	const fromCache = await caches.match(request, { ignoreSearch: true })
	if (fromCache) return fromCache

	try {
		const fromNetwork = await fetch(request)
		if (fromNetwork.ok) {
			const cache = await caches.open(CACHE_STATYCZNY)
			cache.put(request, fromNetwork.clone())
		}
		return fromNetwork
	} catch (err) {
		if (request.mode === 'navigate') {
			return caches.match('./offline.html')
		}
		return new Response('', { status: 503, statusText: 'Offline' })
	}
}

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
