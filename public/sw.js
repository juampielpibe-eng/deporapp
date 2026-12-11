// Service worker de El Depor.
// Solo guarda archivos estáticos y una pantalla "sin conexión".
// NO cachea páginas ni respuestas de Supabase: los datos son privados y deben ser siempre frescos.
const CACHE = 'depor-v1'
const PRECACHE = ['/offline.html', '/escudo.png', '/icons/icon-192.png']
const ES_ESTATICO = (path) =>
  path.startsWith('/_next/static/') || path.startsWith('/icons/') || path === '/escudo.png'

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((claves) => Promise.all(claves.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return // Supabase y otros dominios: directo a la red

  // Navegación: siempre red; si no hay conexión, pantalla offline
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match('/offline.html')))
    return
  }

  // Estáticos: primero caché, y se completa desde la red
  if (ES_ESTATICO(url.pathname)) {
    event.respondWith(
      caches.match(request).then(
        (guardado) =>
          guardado ||
          fetch(request).then((respuesta) => {
            if (respuesta.ok) {
              const copia = respuesta.clone()
              caches.open(CACHE).then((c) => c.put(request, copia))
            }
            return respuesta
          })
      )
    )
  }
})
