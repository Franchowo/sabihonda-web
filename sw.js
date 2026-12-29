// Permite instalar la app, abrirla deprisa y recibir avisos con ella cerrada.
const CAJA = 'sabihonda-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
// Primero la red; la copia guardada solo se usa sin conexión. La llave nunca se guarda.
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method != 'GET' || u.origin != location.origin || /llave\.json|preparar/.test(u.pathname)) return;
  e.respondWith((async () => {
    const c = await caches.open(CAJA);
    try { const r = await fetch(e.request); if (r.status == 200) c.put(e.request, r.clone()); return r }
    catch (x) { const r = await c.match(e.request, { ignoreSearch: e.request.mode == 'navigate' }); if (r) return r; throw x }
  })());
});
self.addEventListener('push', e => {
  let m = {}; try { m = e.data.json() } catch { }
  e.waitUntil((async () => {
    // Con el juego a la vista, el mensaje del chat sale dentro. iPhone exige mostrar siempre el aviso.
    if (String(m.g).startsWith('chat') && !/iPhone|iPad|Macintosh/.test(navigator.userAgent)) {
      const l = (await self.clients.matchAll({ type: 'window' })).filter(c => c.visibilityState == 'visible');
      if (l.length) return l.forEach(c => c.postMessage({ chat: String(m.c || '') }));
    }
    await self.registration.showNotification(String(m.t || 'Sabihonda'), { body: String(m.c || 'Hay novedades en el reto.'), icon: 'icono-192.png', badge: 'aviso.png', lang: 'es', tag: String(m.g || 'sabihonda'), renotify: true });
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const chat = e.notification.tag.startsWith('chat');
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => { if (!l[0]) return self.clients.openWindow(chat ? './#chat' : './'); if (chat) l[0].postMessage({ ir: 'chat' }); return l[0].focus() }));
});
