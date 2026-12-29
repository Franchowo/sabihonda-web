// Instalar la app en el móvil y activar los avisos.
import { AVISOS } from './config.js?v=2';
import { deB64 } from './cripto.js';
const url64 = t => deB64(t.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(t.length / 4) * 4, '='));
const iOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform == 'MacIntel' && navigator.maxTouchPoints > 1);
let oferta = null, cambio = () => { };
export const instalada = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const alCambiarMovil = f => cambio = f;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); oferta = e; cambio() });
addEventListener('appinstalled', () => { oferta = null; cambio() });
const listo = 'serviceWorker' in navigator ? navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).catch(() => null) : Promise.resolve(null);
export const instalar = async () => { const o = oferta; oferta = null; if (o) { o.prompt(); await o.userChoice } cambio() };
export const avisos = { puede: 'PushManager' in window && 'Notification' in window && 'serviceWorker' in navigator, activos: false };
const ficha = async s => { const j = s.toJSON(), h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s.endpoint))); return { h: Array.from(h.slice(0, 8), x => x.toString(16).padStart(2, '0')).join(''), s: { endpoint: s.endpoint, keys: j.keys } } };
const apunta = async () => { const r = await listo; if (!r) throw 0; return ficha(await r.pushManager.getSubscription() || await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: url64(AVISOS) })) };
// El permiso se pide nada más pulsar: iPhone lo exige.
export const activar = async guarda => { if (await Notification.requestPermission() != 'granted') return false; const f = await apunta(); await guarda(f.h, f.s); localStorage.sabiAvisos = 1; avisos.activos = true; return true };
export const apagar = async guarda => { delete localStorage.sabiAvisos; avisos.activos = false; const r = await listo, s = await r?.pushManager?.getSubscription(); if (s) { const f = await ficha(s); await s.unsubscribe(); await guarda(f.h, null) } };
// Al leer el chat, se quitan sus avisos de la pantalla.
export const limpiaChat = async () => { try { for (const n of await (await listo).getNotifications()) if (n.tag.startsWith('chat')) n.close() } catch { } };
// Al abrir, comprueba que este móvil sigue apuntado; el navegador renueva la dirección de vez en cuando.
export const repasa = async (tengo, guarda) => { if (!avisos.puede || !localStorage.sabiAvisos || Notification.permission != 'granted') return; const f = await apunta(); if (!tengo.includes(f.h)) await guarda(f.h, f.s); avisos.activos = true; cambio() };
export const tarjeta = (dentro, siempre) => {
  const falta = !instalada(), tactil = matchMedia('(pointer: coarse)').matches, off = dentro && !avisos.activos;
  const ver = siempre || (falta && (oferta || tactil)) || (off && avisos.puede && Notification.permission != 'denied');
  if (!ver) return '';
  let h = '';
  if (falta) h += oferta ? '<p>Tenla a mano como cualquier otra app.</p><button type="button" class="masa b" data-instala>Instalar la app</button>'
    : iOS ? '<p>En Safari, pulsa <b>Compartir</b> y elige <b>Añadir a pantalla de inicio</b>. Después abre Sabihonda desde su icono y entra desde ahí.</p>'
    : '<p>Abre el menú del navegador <b>⋮</b> y elige <b>Instalar aplicación</b> o <b>Añadir a pantalla de inicio</b>.</p>';
  else if (siempre) h += '<p>La app ya está instalada en este dispositivo.</p>';
  if (dentro) h += avisos.activos ? '<p>Los avisos están activados: sabrás cuándo hay reto nuevo, quién te ha superado y qué se cuenta en el chat.</p><button type="button" class="b sec" data-noavisa>Desactivar avisos</button>'
    : !avisos.puede ? (iOS && falta ? '<p class="nota">Los avisos se activan cuando la abras desde el icono.</p>' : '<p class="nota">Este navegador no admite avisos.</p>')
    : Notification.permission == 'denied' ? '<p class="nota">Los avisos están bloqueados. Permítelos en los ajustes del navegador o del teléfono.</p>'
    : '<p>Te aviso cuando haya reto nuevo, cuando alguien puntúe, te supere o escriba en el chat, y si se te está pasando el día.</p><button type="button" class="b sec" data-avisa>Activar avisos</button>';
  return `<section class="carta movil"><h2>${falta ? 'Llévatela en el móvil' : 'Avisos'}</h2>${h}<p class="mal" id="malmovil" role="alert"></p></section>`;
};
