/* La app abre sin conexión: páginas primero de la red, fotos y librerías primero de la copia. */
const V = "recetas-869599f9", BASE = ["./", "app.js", "platos.js", "fotos.js", "nube.js", "nube.css", "config.js", "lib/firebase-app-compat.js", "lib/firebase-auth-compat.js", "lib/firebase-firestore-compat.js"];
self.addEventListener("install", e => e.waitUntil(caches.open(V).then(c => c.addAll(BASE)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith("recetas-") && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin) return;
  const red = () => fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; });
  e.respondWith(/\/(lib|fotos)\//.test(u.pathname) ? caches.match(e.request).then(r => r || red()) : red().catch(() => caches.match(e.request).then(r => r || caches.match("./"))));
});
