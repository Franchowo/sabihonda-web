// Sabihonda: reto diario familiar. Las cuentas y los puntos están en datos.js; todo vive en un repositorio privado de GitHub.
import { conectar, DEMO } from './datos.js?v=7';
import { tarjeta, instalar, activar, apagar, repasa, alCambiarMovil, limpiaChat } from './movil.js?v=5';
import { nota, son, ambiente, ajusta, intenta, preparaMarca, suenaMarca, finMarca } from './sonido.js?v=9';
import { VERSION, CAMBIOS } from './version.js?v=1.4.1';
import { clave, jornada as hoy, proxima, CAMBIO } from './jornada.js?v=1';
const SEG = 10, NCAT = 5, CATS = { historia: 'Historia', geografia: 'Geografía', ciencia: 'Ciencia', naturaleza: 'Naturaleza', cine: 'Cine y series', musica: 'Música', arte: 'Arte', literatura: 'Literatura', deportes: 'Deportes', cocina: 'Cocina', lengua: 'Lengua', inventos: 'Inventos', matematicas: 'Matemáticas', noticias: 'Noticias', cultura: 'Cultura' };
const CK = Object.keys(CATS), $ = s => document.querySelector(s), app = $('#app');
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const az = a => a[Math.floor(Math.random() * a.length)];

/* ---- fechas (hora local; el día de juego está en jornada.js) ---- */
const aFecha = k => { const [a, m, d] = k.split('-').map(Number); return new Date(a, m - 1, d, 12); };
const mas = (k, n) => { const d = aFecha(k); d.setDate(d.getDate() + n); return clave(d); };
const nDia = k => Math.round(Date.UTC(...k.split('-').map((x, i) => i == 1 ? x - 1 : +x)) / 864e5);
const deN = n => new Date(n * 864e5).toISOString().slice(0, 10);
const LARGA = k => aFecha(k).toLocaleDateString('es', { day: 'numeric', month: 'long' });

/* ---- memoria de este dispositivo ---- */
let S = { play: null, hecho: {}, mudo: false };
try { S = { ...S, ...JSON.parse(localStorage.sabihonda2 || '{}') } } catch { }
const sonido = () => ajusta({ mudo: S.mudo, musica: !S.sinMusica, efectos: !S.sinEfectos });
sonido();
const guarda = () => { try { localStorage.sabihonda2 = JSON.stringify(S) } catch { } };
const num = (x, a, b) => Math.min(b, Math.max(a, Math.round(+x) || 0));

/* ---- reto del día: mismo azar para toda la familia ---- */
const azar = txt => { let h = 2166136261; for (const c of txt) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } };
const baraja = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a };
const lineas = v => (Array.isArray(v) ? v : String(v).split('\n')).map(l => String(l).trim()).filter(l => { const p = l.split('|'); return p.length == 4 && new Set(p).size == 4 });
// Las cinco primeras son para toda la familia; la sexta es la del bonus, la misma para todos los Maligochis.
const montar = (b, semilla) => {
  const banco = b.cats || {}, mas = b.mas || {}, r = azar(semilla), cs = CK.filter(c => banco[c] && lineas(banco[c]).length);
  return baraja(cs, r).slice(0, NCAT + 1).map(c => { const l = lineas(banco[c]), p = l[Math.floor(r() * l.length)].split('|'); return { c, q: p[0], ok: p[1], ops: baraja(p.slice(1), r), x: String(mas[p[0]] || '') } });
};
/* ---- preguntas del día ---- */
let dia = hoy(), reto = null, banco = 'cargando';
const aReto = (r, d) => {
  const qs = r.dia ? montar(r.dia, d) : [];
  return qs.length >= NCAT ? qs : null;
};
const retos = {}, pideReto = async d => { if (!retos[d]) { const q = aReto(await api.preguntas(d), d); if (q) retos[d] = q } return retos[d] || null };
const traeReto = async () => {
  const d = dia; reto = null; banco = 'cargando';
  try {
    const r = await pideReto(d);
    if (d != dia) return;
    reto = r; if (!reto) throw 0; banco = 'ok';
  } catch { if (d == dia) banco = 'sin' }
  refresca();
};

/* ---- temporadas de 21 días ---- */
const DIAS = 21;
let temps = [], seguro = false;
const finDe = t => mas(t.inicio, DIAS - 1);
const enMarcha = (l, d) => l.find(t => d >= t.inicio && d <= finDe(t));
const temporada = () => enMarcha(temps, dia), diaDe = (t, d) => nDia(d) - nDia(t.inicio) + 1;
// Un día se puede recuperar hasta el siguiente cambio de las 7:00; queda cerrado antes si ya ha jugado toda la familia.
const ayer = () => mas(dia, -1);
const cerrado = k => k < ayer() || (k < dia && Object.keys(pf).every(id => pts[id]?.[k]));
// La corona del día se da en cuanto ha jugado toda la familia, sin esperar a las 7:00.
const coronado = k => cerrado(k) || (k == dia && Object.keys(pf).every(id => id == yoId ? miDia(k) : pts[id]?.[k]));
const pasada = () => temps.filter(t => cerrado(finDe(t))).at(-1);
const enCierre = () => temps.find(t => finDe(t) == ayer() && !cerrado(finDe(t)));
const repesca = () => alDia && !miDia(ayer()) && !!enMarcha(temps, ayer());
const podioDe = t => { const L = tabla(t.inicio, finDe(t)); return L.filter(x => x.p == L[0].p) };
const nTemp = t => temps.indexOf(t) + 1;
const nombres = l => new Intl.ListFormat('es').format(l.map(x => x.n));

/* ---- Maligochis: del día 8 al 21, los tres últimos de la temporada juegan una pregunta de bonus ---- */
const MALDIA = 8, BONUS = 50, extra = v => v?.[4] || {};
// Cuenta la clasificación tal como estaba a las 7:00: lo que se recupere de ayer durante el día no la cambia. Quien va en cabeza nunca lo es.
const maligs = d => {
  const t = enMarcha(temps, d); if (!t || diaDe(t, d) < MALDIA) return [];
  const L = Object.keys(pf).map(id => { const x = pts[id] || {}, ks = Object.keys(x).filter(k => k >= t.inicio && k < d && !(k == mas(d, -1) && extra(x[k]).r)); return { id, n: ks.length, p: ks.reduce((s, k) => s + x[k][0], 0), b: ks.reduce((s, k) => s + x[k][1].replace(/0/g, '').length, 0) } })
    .filter(x => x.n).sort((a, b) => a.p - b.p || a.b - b.b || (a.id < b.id ? -1 : 1));
  return L.slice(0, Math.max(0, Math.min(3, L.length - 1))).map(x => x.id);
};
const qsDe = d => (retos[d] || []).slice(0, NCAT + maligs(d).includes(yoId));
/* ---- premios: salen de la clasificación final de cada temporada cerrada ---- */
const PREMIO = ['', 'Ganador', 'Segundo', 'Tercero'];
const premiosDe = id => temps.filter(t => cerrado(finDe(t))).flatMap(t => { const L = tabla(t.inicio, finDe(t)), i = L.findIndex(x => x.id == id), p = i < 0 ? 0 : puesto(L, i); return L.length > 1 && p && p < 4 ? [{ n: nTemp(t), p, pts: L[i].p }] : [] });
/* ---- la familia ---- */
let chat = { dia: '', m: [], r: {} }, api = null, yoId = null, email = '', pf = {}, pts = {}, alDia = false, baja = null, fallo = '', guardado = false;
const yo = () => pf[yoId];
const miDia = k => pts[yoId]?.[k] || S.hecho[yoId + '_' + k];
let repasado = false;
const guardaAviso = (h, s) => api.avisos(yoId, h, s);
const oir = () => {
  baja?.();
  baja = api.oir((ps, xs, fresco, ts, ch) => {
    chat = { dia: String(ch?.dia || ''), m: (Array.isArray(ch?.m) ? ch.m : []).filter(m => Array.isArray(m) && m[2]).map(m => [String(m[0]), +m[1] || 0, String(m[2]).slice(0, 240)]), r: ch?.r && typeof ch.r == 'object' ? ch.r : {} };
    temps = ts.filter(t => /^\d{4}-\d\d-\d\d$/.test(t?.inicio)).sort((a, b) => a.inicio < b.inicio ? -1 : 1);
    pf = {}; pts = {};
    if (!repasado) { const p = ps.find(x => x.id == yoId); if (p) { repasado = true; repasa(Object.keys(p.av || {}), guardaAviso).catch(() => { }) } }
    for (const p of ps) pf[p.id] = { n: String(p.n || 'Sin nombre').slice(0, 16), a: num(p.a, 0, 11), s: num(p.s, 0, 11), g: num(p.g, 0, 11), c: num(p.c, 0, 11), f: num(p.f, 0, 11) };
    for (const x of xs) if (/^\d{4}-\d\d-\d\d$/.test(x.d)) (pts[x.u] ||= {})[x.d] = [num(x.v[0], 0, 1050), String(x.v[1] || '').replace(/[^01]/g, '').slice(0, 5), String(x.v[2] || ''), String(x.v[3] || ''), { s: num(x.v[4]?.s || 15, 1, 60), r: x.v[4]?.r ? 1 : 0, b: Array.isArray(x.v[4]?.b) && CATS[x.v[4].b[0]] ? [x.v[4].b[0], x.v[4].b[1] ? 1 : 0] : null }];
    if (fresco) alDia = true;
    // Si una partida se quedó sin guardar por falta de red, se vuelve a intentar.
    for (const k in S.hecho) { const [u, d] = k.split('_'); if (u == yoId && !pts[u]?.[d] && guardado !== null) { guardado = null; subir(d, ...S.hecho[k]) } }
    if (alDia && !yo() && vista != 'perfil') { ficha = { n: '', a: Math.max(0, ANIMAL.findIndex((_, i) => !dueno(i))), s: 0, g: 0, c: 0, f: 0 }; return ir('perfil') }
    if (alDia && ['espera', 'cuenta', 'puerta'].includes(vista)) return entrarEnCasa();
    refresca();
  }, () => { fallo = 'No puedo leer los datos de la familia. Revisa la conexión y vuelve a entrar.'; refresca() });
};
const entrarEnCasa = () => {
  const v = location.hash.slice(1);
  if (enCurso()) { ir('hoy'); sigue() }
  else {
    // La primera vez que se abre tras acabar una temporada, sale el repaso.
    const t = pasada(); if (t && S.visto != t.inicio && repasoDe(yoId, t)) { ir('hoy'); return verRepaso(yoId) }
    ir(CASA.includes(v) ? v : 'hoy');
  }
};
const alUsuario = async u => {
  baja?.(); baja = null; repasado = false; pf = {}; pts = {}; alDia = false; yoId = u?.id || null; email = u?.email || '';
  if (!u) { modo = api.abierta ? 'vieja' : modo; return ir(api.abierta ? 'cuenta' : 'puerta') }
  vista = 'espera'; pinta(1);
  try {
    if (!await api.miembro(u.id)) return api.salir();
    fallo = ''; oir(); traeReto();
  } catch { fallo = 'No he podido entrar. Revisa la conexión y recarga la página.'; vista = 'nored'; pinta(1) }
};
const subir = async (d, ...v) => {
  try { await api.puntos({ u: yoId, d, v }); guardado = true } catch { guardado = !!pts[yoId]?.[d] }
  refresca();
};

/* ---- ranking ---- */
const todos = () => Object.entries(pf).map(([id, p]) => { const d = {}; for (const k in pts[id] || {}) d[k] = pts[id][k][0]; if (id == yoId) for (const k of [dia, ayer()]) if (miDia(k)) d[k] = miDia(k)[0]; return { id, ...p, d } });
const coronas = T => { const G = {}, D = {}; for (const t of T) for (const k in t.d) (D[k] ||= []).push([t.id, t.d[k]]); for (const k in D) if (coronado(k) && D[k].length > 1) { const m = Math.max(...D[k].map(x => x[1])); if (m) D[k].filter(x => x[1] == m).forEach(x => (G[x[0]] ||= []).push(k)) } return G };
const tabla = (de, a) => {
  const T = todos(), G = coronas(T), dentro = k => k >= de && k <= a;
  return T.map(t => { const ks = Object.keys(t.d).filter(dentro); return { ...t, ks: ks.length, p: ks.reduce((s, k) => s + t.d[k], 0), g2: (G[t.id] || []).filter(dentro).length } })
    .filter(t => t.ks).sort((x, y) => y.p - x.p || y.g2 - x.g2 || x.n.localeCompare(y.n));
};
const racha = d => { let k = d[dia] ? dia : mas(dia, -1), n = 0; while (d[k]) { n++; k = mas(k, -1) } return n };
const puesto = (L, i) => L.findIndex(x => x.p == L[i].p) + 1;

/* ---- piezas de pantalla ---- */
const sabi = (p, bote) => `<div class="sabi p${p}${bote ? ' bote' : ''}" role="img" aria-label="Sabi, la lechuza con sombrero" style="--p:${p % 4 * 33.3333}% ${p > 3 ? 100 : 0}%"><i></i><i class="pico"></i><i class="ojos"></i></div>`;
const icat = c => { const i = CK.indexOf(c); return `<span class="cat" style="background-position:${i % 5 * 25}% ${Math.floor(i / 5) * 50}%"></span>` };
const ANIMAL = ['Zorro', 'Gato', 'Perro', 'Conejo', 'Panda', 'León', 'Koala', 'Pingüino', 'Tortuga', 'Rana', 'Mono', 'Alpaca'];
const PARTES = { a: ['Animal', ANIMAL], s: ['Cabeza', ['Nada', 'Chistera', 'Gorro de lana', 'Boina', 'Sombrero de paja', 'Corona', 'Gorro de fiesta', 'Gorra', 'Lazo', 'Gorro de chef', 'Sombrero vaquero', 'Casco vikingo']], g: ['Cara', ['Nada', 'Gafas redondas', 'Gafas de sol', 'Monóculo', 'Antifaz', 'Bigote', 'Gafas de estrella', 'Gafas de corazón', 'Gafas 3D', 'Parche pirata', 'Nariz de payaso', 'Barba']], c: ['Cuello', ['Nada', 'Pajarita', 'Bufanda', 'Corbata', 'Medalla', 'Collar de flores', 'Cascabel', 'Pañuelo', 'Perlas', 'Estrella', 'Marinero', 'Auriculares']], f: ['Fondo', ['Amarillo', 'Coral', 'Turquesa', 'Morado', 'Verde', 'Azul', 'Rosa', 'Naranja', 'Noche', 'Nieve', 'Chocolate', 'Cereza']] };
const FONDO = ['#ffd964', '#ff9c92', '#7fd9d5', '#c3a0e6', '#a9dc83', '#86c5f2', '#ffb3d2', '#ffbd7a', '#5d64a8', '#e6edf5', '#a8785c', '#d8475c'];
const acc = i => `<i style="background:url(accesorios.webp?v=1.1) ${i % 6 * 20}% ${Math.floor(i / 6) * 20}%/600% 600%"></i>`;
// Quién tiene ya un animal; si están todos cogidos, se puede repetir.
const dueno = i => { const L = Object.entries(pf).filter(([id]) => id != yoId).map(([, p]) => p); return new Set(L.map(p => p.a)).size < ANIMAL.length ? L.find(p => p.a == i)?.n : null };
// Cada animal lleva su propio compás para que no parpadeen todos a la vez.
let vez = 0;
const ava = (p, k = '') => { const en = `${p.a % 3 * 50}% ${Math.floor(p.a / 3) * 33.3333}%/300% 400%`; return `<span class="av ${k}" role="img" aria-label="${ANIMAL[p.a]}" style="background:${FONDO[p.f]};--d:-${(vez++ * 1.7 % 5).toFixed(1)}s"><i class="cu"><i style="background:url(animales.webp?v=1.1) ${en}"></i><i class="ojos" style="background:url(animales-ojos.webp?v=1.1) ${en}"></i>${p.c ? acc(p.c + 21) : ''}${p.g ? acc(p.g + 10) : ''}${p.s ? acc(p.s - 1) : ''}</i></span>` };
const ico = i => `<span class="ico" aria-hidden="true" style="background-position:${i % 4 * 33.3333}% ${Math.floor(i / 4) * 33.3333}%"></span>`;
// Doce figuras; cuando se acaban vuelven con otro color, así que ningún trofeo se repite.
const premio = (n, p) => { const i = p == 1 ? (n - 1) % 12 : p + 10, giro = p == 1 ? Math.floor((n - 1) / 12) * 30 % 360 : 0; return `<span class="premio p${p}"><i style="background-position:${i % 4 * 33.3333}% ${Math.floor(i / 4) * 33.3333}%${giro ? `;filter:hue-rotate(${giro}deg)` : ''}"></i><b>${n}</b></span>` };
const insignia = id => maligs(dia).includes(id) ? `<small class="malig">${ico(14)}Maligochi</small>` : '';
const quien = (p, x = '', k = '') => `<button type="button" class="quien ${k}" data-persona="${p.id}">${ava(p)}<span class="n">${esc(p.n)}${x}</span></button>`;
const guia = (pose, tit, txt, bote) => `<div class="guia">${sabi(pose, bote)}<div class="globo" aria-live="polite">${tit ? `<h2>${tit}</h2>` : ''}<p>${txt}</p></div></div>`;
const SI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5L19 7"/></svg>', NO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const falta = () => { const a = new Date, m = Math.ceil((proxima(a) - a) / 6e4); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min` };
const filaR = (L, i) => { const t = L[i], x = [t.ks > 1 && t.ks + ' días', t.g2 && (t.g2 == 1 ? '1 corona' : t.g2 + ' coronas')].filter(Boolean).join(' · '); return `<li class="${t.id == yoId ? 'yo' : ''}" style="--i:${i}"><span class="k">${puesto(L, i)}</span>${quien(t, (x ? `<small>${x}</small>` : '') + insignia(t.id))}<span class="p">${t.p}</span></li>` };
// Qué ha acertado cada persona ese día. Solo se enseña cuando ya no puede ayudarte a jugar.
const seVe = k => !!miDia(k) || k < ayer() || (k == ayer() && !repesca());
const suDia = (id, k) => id == yoId ? miDia(k) : pts[id]?.[k];
const aciertos = v => `<div class="aci">${items(v).map(x => `<span class="${x.ok ? 'si' : 'no'}" role="img" aria-label="${CATS[x.c]}${x.b ? ', bonus' : ''}: ${x.ok ? 'acierto' : 'fallo'}">${icat(x.c)}<i>${x.ok ? SI : NO}</i></span>`).join('')}</div>`;
const familia = (k, vacio) => { const L = tabla(k, k), ve = seVe(k); return L.length ? `<ol class="lista${ve ? ' conaci' : ''}">${L.map((t, i) => { const v = ve && suDia(t.id, k); return filaR(L, i).replace('</li>', (v ? aciertos(v) : '') + '</li>') }).join('')}</ol>${ve ? '' : '<p class="nota">Cuando juegues, verás qué ha acertado y fallado cada persona.</p>'}` : `<p class="nota">${vacio}</p>` };
const nDiaTemp = () => nDia(dia) - nDia(temporada().inicio) + 1;
const diaTemp = () => { const t = temporada(), n = nDia(dia) - nDia(t.inicio) + 1; return `Temporada ${nTemp(t)}, día ${n} de ${DIAS}` + (n == DIAS ? '. ¡Hoy se decide!' : '') };
const az2 = a => a[nDia(dia) % a.length];

let vista = 'espera', dato = null, periodo = 'mes', girando = false, tab = 'mes', ficha = null, parte = 'a', modo = 'nueva', reloj = null, relojes = [];
const sinGuardar = () => guardado === false && !pts[yoId]?.[dia] ? '<p class="mal">No he podido guardar tu puntuación. <button class="enlace" data-reguarda>Reintentar</button></p>' : '';
const V = {}, CASA = ['hoy', 'ranking', 'chat', 'reglas'], CONSULTA = [...CASA, 'final', 'repaso', 'persona', 'dias', 'dia', 'cats'];
const error = () => `<p class="mal" id="mal" role="alert">${esc(fallo)}</p>`;

V.espera = () => `<div class="portada">${guia(2, 'Un momento…', 'Estoy buscando a tu familia en la rama.')}</div>`;
V.sinconf = () => `<div class="portada">${guia(5, 'Falta la llave', 'Quien administra el juego tiene que subir llave.json para abrir la puerta.')}</div>`;
V.nored = () => `<div class="portada">${guia(4, 'No llego al nido', esc(fallo))}</div><button class="masa b juego" data-recarga>Reintentar</button>`;
V.puerta = () => `<div class="portada">${guia(1, '¿Quién va?', 'Soy Sabi. Dime la contraseña de la familia y te dejo pasar.')}</div><form class="carta juego" data-f="puerta"><label>Contraseña familiar<input id="clave" type="password" autocomplete="off" required ></label>${error()}<button class="masa b gr">Entrar</button></form>${tarjeta(false)}`;
V.cuenta = () => { const n = modo == 'nueva'; return `<div class="portada">${guia(3, '¡Adelante!', n ? 'Crea tu cuenta y después eliges tu animal.' : 'Qué bien verte otra vez.')}</div><form class="carta juego" data-f="cuenta"><div class="tabs dos2"><button type="button" data-modo="nueva" aria-pressed="${n}">Es mi primera vez</button><button type="button" data-modo="vieja" aria-pressed="${!n}">Ya tengo cuenta</button></div>
  <label>Email<input id="email" type="email" autocomplete="email" required></label><label>${n ? 'Crea tu contraseña (mínimo 6 caracteres)' : 'Tu contraseña'}<input id="pass" type="password" autocomplete="${n ? 'new' : 'current'}-password" required minlength="6"></label>${error()}<button class="masa b gr">${n ? 'Crear cuenta' : 'Entrar'}</button>${n ? '<p class="nota">Tu email solo sirve para entrar. La familia ve tu nombre y tu animal.</p>' : '<button type="button" class="b sec" data-olvido>He olvidado mi contraseña</button>'}</form>` };
V.perfil = () => { const nuevo = !yo(); return `<form class="dos perfil" data-f="perfil"><section class="carta espejo">${ava(ficha, 'xxl')}<label>Tu nombre<input id="nombre" maxlength="16" autocomplete="off" required value="${esc(ficha.n)}"></label>${error()}</section>
  <section class="carta"><h2>${nuevo ? 'Elige tu animal y tu look' : 'Cambia tu look'}</h2><div class="tabs cinco">${Object.entries(PARTES).map(([k, p]) => `<button type="button" data-parte="${k}" aria-pressed="${k == parte}">${p[0]}</button>`).join('')}</div>
  <div class="ops-av">${PARTES[parte][1].map((t, i) => { const de = parte == 'a' && ficha.a != i && dueno(i); return `<button type="button" data-pon="${i}" aria-pressed="${ficha[parte] == i}" ${de ? 'disabled' : ''}>${ava({ ...ficha, [parte]: i })}<span>${de ? `De ${esc(de)}` : t}</span></button>` }).join('')}</div></section>
  <div class="guardar"><button class="masa b gr">${nuevo ? '¡Listo, a jugar!' : 'Guardar cambios'}</button></div><div class="cuenta">${nuevo ? '' : '<button type="button" class="enlace" data-atras>Volver sin guardar</button>'}<button type="button" class="enlace" data-salir>Cerrar sesión</button><p class="nota">Has entrado como ${esc(email)}</p></div></form>` };

const maquina = (qs, girada) => { const tira = i => girada ? icat(qs[i].c) : '<span class="cat vacia"></span>' + [...Array(12 + i * 5)].map(() => icat(az(CK))).join('') + icat(qs[i].c), hueco = i => `<div class="hueco${girada ? ' ya' : ''}"><div class="visor"><div class="tira">${tira(i)}</div></div><p>${CATS[qs[i].c]}</p></div>`;
  return `<div class="masa maquina" ${girada ? '' : 'data-gira'}><div class="rodillos">${[0, 1, 2, 3, 4].map(hueco).join('')}</div>${qs[5] ? `<div class="bono">${ico(15)}<div><b>BONUS</b><span>+${BONUS} si aciertas</span></div>${hueco(5)}</div>` : ''}</div>` };
const CANDADO = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>', FLECHA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
// Barra para moverse por los días de la temporada. Los que no han llegado están cerrados.
const franja = k => { const t = enMarcha(temps, k); if (!t) return ''; const n = diaDe(t, k), mas1 = k < dia && n < DIAS; return `<div class="franja"><button type="button" data-dia="${mas(k, -1)}" ${n > 1 ? '' : 'disabled'} aria-label="Día anterior">${FLECHA}</button><button type="button" class="medio" data-v="dias"><b>Día ${n} de ${DIAS}</b><small>${k == dia ? 'Hoy' : LARGA(k)} · ver calendario</small></button><button type="button" class="sig" data-dia="${mas(k, 1)}" ${mas1 ? '' : 'disabled'} aria-label="${mas1 ? 'Día siguiente' : 'Día siguiente, bloqueado'}">${mas1 ? FLECHA : CANDADO}</button></div>` };
/* ---- resumen del día y etiquetas para aprender ---- */
const items = v => { const c = v[2].split(','), p = v[3].split(','), b = extra(v).b; return [...[...v[1]].map((x, i) => ({ c: c[i], ok: x == '1', p: num(p[i], 0, 180) })), ...(b ? [{ c: b[0], ok: !!b[1], p: b[1] ? BONUS : 0, b: 1 }] : [])].filter(x => CATS[x.c]) };
const marcas = v => `<div class="progreso">${items(v).map(x => `<i class="${x.ok ? 'si' : 'no'}${x.b ? ' bo' : ''}">${x.ok ? SI : NO}</i>`).join('')}</div>`;
const lista = l => new Intl.ListFormat('es').format(l);
const resumen = (k, v) => {
  const I = items(v), mal = I.filter(x => !x.ok), t = enMarcha(temps, k), otros = Object.entries(pts[yoId] || {}).filter(([d]) => d != k && t && d >= t.inicio && d <= finDe(t)).map(x => x[1][0]);
  const dif = otros.length ? v[0] - Math.round(otros.reduce((a, b) => a + b, 0) / otros.length) : null, L = tabla(k, k), i = L.findIndex(x => x.id == yoId);
  const rap = I.filter(x => x.ok && !x.b).sort((a, b) => b.p - a.p)[0];
  return `<section class="carta resumen"><h2>${k == dia ? 'Tu resumen de hoy' : 'Tu resumen'}</h2><p>${mal.length ? `Has fallado en <b>${lista(mal.map(x => CATS[x.c]))}</b>.` : '<b>No has fallado ninguna.</b>'}${rap ? ` Lo más rápido, <b>${CATS[rap.c]}</b>.` : ''}${dif == null ? '' : ` ${dif ? `Son ${Math.abs(dif)} puntos ${dif > 0 ? 'más' : 'menos'} que tu media de la temporada.` : 'Justo tu media de la temporada.'}`}${L.length > 1 && i >= 0 ? ` ${k == dia ? 'Vas' : 'Quedaste'} en el puesto <b>${puesto(L, i)}</b> de ${L.length}.` : ''}</p>
  <ul class="fichas">${I.map(x => `<li class="${x.ok ? 'si' : 'no'}">${icat(x.c)}<span>${CATS[x.c]}</span><b>${x.ok ? '+' + x.p : 'Fallo'}</b>${x.b ? '<em>Bonus</em>' : ''}</li>`).join('')}</ul></section>`;
};
const etiquetas = (k, v) => {
  const qs = retos[k]; if (!qs) return `<section class="carta"><h2>Para saber más</h2><p class="nota">Buscando las preguntas de ese día…</p></section>`;
  const l = items(v).map((x, i) => ({ ...x, i, q: qs.find(q => q.c == x.c) })).filter(x => x.q); if (!l.length) return '';
  return `<section class="carta"><div><h2>Para saber más</h2><p class="nota">Toca una etiqueta y descubre el porqué de cada respuesta.</p></div><div class="etis">${l.map(x => `<details class="eti ${x.ok ? 'si' : 'no'}" id="eti${x.i}"><summary>${icat(x.c)}<span>${CATS[x.c]}</span>${x.ok ? SI : NO}</summary><div><p><b>${esc(x.q.q)}</b></p><p class="res">${esc(x.q.ok)}</p>${x.q.x ? `<p>${esc(x.q.x)}</p>` : ''}</div></details>`).join('')}</div></section>`;
};
// El reto empieza al abrir la primera pregunta. Hasta entonces se puede salir y no queda nada a medias.
const iniciado = () => !!(P()?.dl || P()?.r.length);
const enCurso = () => { const p = P(); return p && !p.fin && iniciado() && p.u == yoId && (p.d == dia || p.d == ayer()) && !miDia(p.d) ? p : null };
const claveGiro = () => yoId + dia + 'g';
V.hoy = () => {
  const p = yo(), v = miDia(dia), L = tabla(dia, dia), i = L.findIndex(x => x.id == yoId);
  let g, c;
  if (v) {
    const pos = i < 0 ? 1 : puesto(L, i), arriba = pos == 1 && L.length > 1, empate = L.filter(x => x.p == L[i]?.p).length > 1;
    const dada = coronado(dia) && L.length > 1 && L[0].p > 0, R = L.filter(x => x.p == L[0]?.p);
    g = guia(arriba ? 7 : 6, dada ? (arriba ? (empate ? '¡Corona compartida!' : '¡La corona es tuya!') : `Corona para ${esc(nombres(R))}`) : arriba ? (empate ? '¡Empate en cabeza!' : '¡Vas en cabeza!') : 'Reto hecho', `${dada ? `Ya habéis jugado todos. Puntuación ganadora: <b>${L[0].p}</b>. ` : ''}Vuelvo con cinco preguntas nuevas en <b class="falta">${falta()}</b>.`);
    c = `<div class="total">${ava(p, arriba ? 'salta' : '')}<b>${v[0]}</b>puntos hoy</div>${marcas(v)}${sinGuardar()}`;
  } else if (alDia && !temporada()) {
    const F = Object.entries(pf).map(([id, x]) => ({ id, ...x })), ci = enCierre(), u = ci ? null : pasada(), G = u ? podioDe(u) : [], pocos = F.length < 2;
    g = ci ? guia(5, `La temporada ${nTemp(ci)} se cierra`, `Quien no jugó el último día aún puede recuperarlo. El repaso sale en <b class="falta">${falta()}</b> o en cuanto juguéis todos.`) : G.length ? guia(7, `¡${G.length > 1 ? 'Empate' : 'Corona'} para ${esc(nombres(G))}!`, `La temporada ${nTemp(u)} ha terminado con ${G[0].p} puntos en cabeza. ¿Vamos a por otra?`) : guia(1, `¡Hola, ${esc(p.n)}!`, pocos ? 'Esta es la sala de espera. Avisa a la familia para que vaya entrando.' : 'Esta es la sala de espera. Cuando estéis todos, dad la salida.');
    c = `${u ? `<button class="masa b" data-repaso="${yoId}">Ver el repaso de la temporada</button>` : ''}<h2>Sala de espera</h2><p>${F.length == 1 ? 'Ha entrado 1 persona' : `Han entrado ${F.length} personas`}.</p><div class="sala">${F.map(x => quien(x, '', 'alto')).join('')}</div>
    ${seguro ? `<p><b>¿Ya estáis todos?</b> La temporada empieza ahora y acaba el ${LARGA(mas(dia, DIAS))} a las ${CAMBIO}:00. El primer día termina en <span class="falta">${falta()}</span>. No se puede parar.</p><button class="masa b gr" data-inicia>Sí, empezar</button><button class="b sec" data-espera>Esperar un poco más</button>` : `<button class="masa b gr" data-seguro ${pocos ? 'disabled' : ''}>Iniciar temporada</button><p class="nota">${pocos ? 'El botón se activa cuando hayáis entrado al menos dos.' : `Dura ${DIAS} días. Puede pulsarlo cualquiera, y quien llegue más tarde también podrá unirse.`}</p>`}<p class="mal" id="mal" role="alert"></p>`;
  } else if (banco == 'ok' && alDia) {
    const M = maligs(dia), soy = M.includes(yoId), en = enCurso()?.d == dia, ya = en || S.giro == claveGiro();
    g = !ya ? guia(5, `¡Hola, ${esc(p.n)}!`, 'Pulsa la máquina y descubre las cinco categorías de hoy.') : soy ? guia(5, '¡Hoy eres Maligochi!', `Tienes una pregunta extra para remontar: ${BONUS} puntos si aciertas.`) : guia(1, `¡Hola, ${esc(p.n)}!`, az2(['Estas son las categorías de hoy, las mismas para toda la familia.', 'Ya han salido las cinco. ¿Se te da bien alguna?', 'La máquina ha hablado. ¿Quién se llevará la corona?']));
    c = `<div class="tit"><h2>El reto de hoy</h2><span class="pas falta">${falta()}</span></div>${maquina(qsDe(dia), ya)}<button class="masa b gr" ${!ya ? 'data-lanza' : en ? 'data-sigue' : 'data-jugar'}>${!ya ? '¡Girar!' : en ? 'Seguir jugando' : '¡A jugar!'}</button><p class="nota centro">${NCAT + soy} preguntas, ${SEG} segundos para responder cada una.</p>${ya && !en ? '<button class="enlace centro" data-regira>Ver girar la máquina otra vez</button>' : ''}`;
  } else if (banco == 'sin') {
    g = guia(4, 'Me he quedado sin red', 'No he podido traer las preguntas de hoy.'); c = `<h2>Vuelve a intentarlo</h2><button class="masa b" data-otra>Reintentar</button>`;
  } else { g = guia(2, 'Un momento…', 'Estoy metiendo las preguntas de hoy en el sombrero.'); c = '<h2>Preparando el reto</h2>' }
  const M = v || banco == 'ok' ? maligs(dia).filter(id => pf[id]) : [], d = pts[yoId] || {}, D = v ? { ...d, [dia]: v } : d, n = Object.keys(D).length;
  return `<div class="portada">${g}</div>${fallo ? error() : ''}${franja(dia)}<div class="dos"><div class="pila"><section class="carta${v ? ' hecho' : ''}">${c}</section>${v ? resumen(dia, v) + etiquetas(dia, v) : ''}${repesca() ? `<section class="carta repesca"><div><h2>Te falta el reto de ayer</h2><p class="nota">Vale los mismos puntos. Quedan <b class="falta">${falta()}</b>.</p></div><button class="masa b" ${enCurso()?.d == ayer() ? 'data-sigue>Seguir' : 'data-ayer>Jugar'}</button><p class="mal" id="malayer" role="alert"></p></section>` : ''}</div>
  <div class="pila"><section class="carta"><h2>La familia hoy</h2>${familia(dia, 'Nadie ha jugado todavía. La primera plaza está libre.')}
  ${n ? `<div class="datos"><div><b>${racha(D)}</b>días de racha</div><div><b>${Math.max(...Object.values(D).map(x => x[0]))}</b>mejor día</div><div><b>${(coronas(todos())[yoId] || []).length}</b>coronas</div></div>` : ''}</section>${M.length ? `<section class="carta maldia"><div class="fila">${ico(14)}<div><h2>Maligochis de hoy</h2><p class="nota">Los ${M.length} últimos de la temporada juegan una pregunta de bonus: ${BONUS} puntos si aciertan.</p></div></div><div class="sala">${M.map(id => quien({ id, ...pf[id] }, '', 'alto')).join('')}</div></section>` : ''}</div></div>`;
};

/* ---- la tragaperras ---- */
V.giro = () => `<div class="juego"><div id="guia">${guia(5, 'El reto de ayer', 'Pulsa la máquina y descubre las cinco categorías.', 1)}</div><section class="carta">${maquina(P().qs)}<button class="masa b gr" data-lanza>¡Girar!</button><button class="enlace centro" data-atras>Volver</button></section></div>`;
const para = () => { relojes.forEach(clearTimeout); relojes = []; girando = false };
const girar = fin => {
  para(); girando = true; const v0 = vista;
  const T = (f, t) => relojes.push(setTimeout(() => vista == v0 && girando && f(), t));
  const hs = [...document.querySelectorAll('.hueco')], dur = i => 1500 + i * 650, ini = 700, ult = dur(hs.length - 1);
  T(() => hs.forEach((h, i) => { const t = h.querySelector('.tira'), n = t.children.length; t.style.setProperty('transition', `transform ${dur(i)}ms cubic-bezier(.2,.55,.25,1.02)`, 'important'); t.style.transform = `translateY(${-(n - 1) / n * 100}%)` }), ini);
  for (let t = 0; t < ult - 300; t += 110) T(son.tic, ini + t);
  hs.forEach((h, i) => T(() => { h.classList.add('ya'); nota([65, 69, 72, 77, 81, 84][i], 0, .15) }, ini + dur(i)));
  T(() => { girando = false; son.ok(); fin() }, ini + ult + 450);
};
const listoGiro = () => { $('#guia').innerHTML = guia(3, '¡Ya están!', 'Cinco categorías, cinco preguntas. Piensa rápido.', 1); P().giro = false; guarda(); const b = $('[data-lanza]'); delete b.dataset.lanza; b.dataset.empieza = ''; b.disabled = false; b.textContent = '¡A jugar!'; b.focus({ preventScroll: true }) };
// La máquina espera en blanco hasta que alguien la pulsa.
const lanza = () => {
  const b = $('[data-lanza]'); if (!b || girando) return; b.disabled = true; b.textContent = 'Girando…'; $('.maquina').removeAttribute('data-gira');
  $(vista == 'giro' ? '#guia' : '.portada').innerHTML = guia(5, '¡Que gire!', 'A ver qué categorías nos tocan…', vista == 'giro');
  girar(vista == 'giro' ? listoGiro : () => { S.giro = claveGiro(); guarda(); pinta(); $('.sabi')?.classList.add('bote') });
};
/* ---- partida ---- */
const P = () => S.play;
const progreso = cara => { const u = P().r[P().i]; return `<div class="marcha">${cara ? ava(yo()) : ''}<div class="progreso" role="img" aria-label="Pregunta ${P().i + 1} de ${P().qs.length}">${P().qs.map((_, k) => { const r = P().r[k]; return `<i class="${r ? (r.ok ? 'si' : 'no') : k == P().i ? 'ya' : ''}${k == NCAT ? ' bo' : ''}">${r ? (r.ok ? SI : NO) : ''}</i>` }).join('')}</div></div>` };
// Cada pregunta tiene dos tiempos: LEER segundos solo con el enunciado y SEG para responder. Entre medias caen las tres opciones (PUM).
const LEER = 5, PUM = 900;
const resta = () => P().dl - Date.now();
const quedan = () => Math.min(SEG, Math.max(0, resta() / 1000));
const leyendo = () => !!P()?.dl && resta() > SEG * 1000 + PUM;
const leido1 = () => Math.min(100, Math.max(0, (resta() - SEG * 1000 - PUM) / LEER / 10));
// El avatar de quien juega: espera, celebra o se lleva un chasco.
const guiaYo = (clase, tit, txt) => `<div class="guia"><div class="yoav bote ${clase}">${ava(yo())}</div><div class="globo" aria-live="polite">${tit ? `<h2>${tit}</h2>` : ''}<p>${txt}</p></div></div>`;
V.juego = () => {
  const { i, qs, r, dl } = P(), q = qs[i], h = r[i], N = qs.length, bo = i == NCAT;
  if (!dl && !h) return `<div class="juego">${progreso(1)}${guia(i >= NCAT - 1 ? 5 : i ? 0 : 1, '', ['Primera categoría. El reloj no corre hasta que abras la pregunta.', 'Vamos con la segunda. Respira hondo.', 'Mitad del camino. ¿Cómo va ese pico?', 'Cuarta. Ya casi estamos.', N > NCAT ? 'La última de las normales. Luego viene tu bonus.' : '¡La última! Aquí se deciden las coronas.', `Pregunta de bonus: ${BONUS} puntos si aciertas. Aquí la rapidez no cuenta.`][i], 1)}
  <section class="carta catg${bo ? ' bono1' : ''}">${bo ? ico(15) : ''}${icat(q.c)}<p class="nota">${bo ? 'BONUS de Maligochi' : `Categoría ${i + 1} de ${N}`}</p><h2>${CATS[q.c]}</h2><button class="masa b gr" data-abrir>Ver la pregunta</button>${iniciado() ? '' : '<button class="enlace centro" data-atras>Volver al inicio</button><p class="nota">Cuando abras la primera pregunta, tendrás que terminar el reto.</p>'}</section></div>`;
  const tema = `${icat(q.c)}<span>${CATS[q.c]}${bo ? ' · Bonus' : ''}</span>`;
  if (!h && leyendo()) return `<div class="juego">${progreso()}<section class="leer"><div class="yoav">${ava(yo())}</div><div class="flota"><div class="tema">${tema}</div><h2>${esc(q.q)}</h2></div><div class="lee"><p>Lee bien. Ya vienen las respuestas…</p><div class="barra" aria-hidden="true"><i id="lee" style="width:${leido1()}%"></i></div></div></section></div>`;
  const s = h ? Math.min(SEG, h.s) : quedan(), n = Math.ceil(s), nueva = !h && resta() > SEG * 1000;
  const g = !h ? guiaYo('', '', az2(['¿Cuál será? Confía en tu instinto.', 'Tú puedes. Elige una.', 'Piensa… y pico fuera.'])) : h.ok ? guiaYo('gana', az(['¡Correcto!', '¡Eso es!', '¡Bravo!']), bo ? `Sumas <b>${h.p} puntos</b> de bonus.` : `Sumas <b>${h.p} puntos</b>: 100 por acertar y ${h.p - 100} por rapidez.`)
    : guiaYo('pierde', h.e == null ? '¡Se acabó el tiempo!' : 'Casi…', `La respuesta era <b>${esc(q.ok)}</b>.`);
  return `<div class="juego">${progreso()}<div id="guia">${g}</div><section class="carta reloj${n <= 3 && !h ? ' prisa' : ''}${nueva ? ' cae3' : ''}">
  <div class="tema">${tema}<div class="aro${h ? ' fin' : ''}" role="timer" aria-label="Segundos que quedan"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34"/><circle id="aro" cx="40" cy="40" r="34" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${100 - s / SEG * 100}"/></svg><b id="seg">${n}</b></div></div>
  <h2 class="preg">${esc(q.q)}</h2><div class="ops">${q.ops.map((o, k) => `<button class="masa op ${h ? (o == q.ok ? 'si' : k == h.e ? 'no' : 'nada') : ''}" data-op="${k}" style="--i:${k}" ${h ? 'disabled' : ''}><span>${k + 1}</span><span>${esc(o)}</span>${h && o == q.ok ? '<em>Correcta</em>' : h && k == h.e ? '<em>Tu respuesta</em>' : ''}</button>`).join('')}</div>
  ${h ? `<button class="masa b" data-sig>${i < N - 1 ? (i == NCAT - 1 ? 'Ir al bonus' : 'Siguiente categoría') : 'Ver mi resultado'}</button>` : ''}</section></div>`;
};
const jugarAyer = async b => {
  const d = ayer(); b.disabled = true; b.textContent = 'Preparando…';
  try { const qs = await pideReto(d); if (!qs) throw 0; if (d == ayer() && repesca()) return empezar(d); refresca() }
  catch { refresca(); const m = $('#malayer'); if (m) m.textContent = 'No he podido traer las preguntas de ayer. Inténtalo otra vez.' }
};
// Si hay una partida a medias, se termina antes de empezar otra.
const empezar = (d = dia) => {
  if (enCurso()) return sigue();
  const qs = qsDe(d); if (miDia(d) || !qs.length || !alDia || !enMarcha(temps, d)) return;
  S.play = { u: yoId, d, giro: d != dia, i: 0, dl: null, r: [], qs }; guarda(); ir(S.play.giro ? 'giro' : 'juego');
};
const sigue = () => { const p = enCurso(); if (!p) return ir('hoy'); ir('juego'); if (p.dl && quedan() <= 0) responde(null); else if (p.dl) marcha() };
const abrir = () => { if (P().dl) return; P().dl = Date.now() + (LEER + SEG) * 1000 + PUM; guarda(); son.abre(); pinta(1); marcha() };
const marcha = () => {
  clearInterval(reloj); let ult = Math.ceil(quedan());
  reloj = setInterval(() => {
    if (vista != 'juego' || !P()?.dl) return clearInterval(reloj);
    if (leyendo()) { const l = $('#lee'); if (l) l.style.width = leido1() + '%'; return }
    if ($('.leer')) { pinta(); if (resta() > SEG * 1000) son.pum(PUM / 3000); return }
    const s = quedan(), n = Math.ceil(s); $('#aro')?.setAttribute('stroke-dashoffset', 100 - s / SEG * 100);
    if (n == ult) return; ult = n;
    if (!n) return responde(null);
    const b = $('#seg'); if (!b) return; b.textContent = n;
    if (n <= 3) { son.tic(); $('.reloj').classList.add('prisa') }
    if (n == 3) { $('#guia .yoav').classList.add('nervios'); $('#guia .globo').innerHTML = '<h2>¡Deprisa!</h2><p>Quedan tres segundos.</p>' }
  }, 100);
};
// Bolitas de plastilina para celebrar.
const quieto = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const confeti = n => {
  if (quieto()) return; const c = document.createElement('div'); c.className = 'confeti'; c.setAttribute('aria-hidden', 'true');
  c.innerHTML = [...Array(n)].map((_, i) => { const t = 9 + Math.random() * 13; return `<i style="left:${Math.random() * 100}%;width:${t}px;height:${t}px;background:${FONDO[[1, 0, 2, 3, 4, 5, 6][i % 7]]};border-radius:${i % 3 ? 50 : 28}%;--x:${Math.random() * 120 - 60}px;--d:${(Math.random() * .5).toFixed(2)}s;--t2:${(1.5 + Math.random() * 1.3).toFixed(2)}s"></i>` }).join('');
  document.body.append(c); setTimeout(() => c.remove(), 3500);
};
// El total sube contando.
const cuenta = tot => {
  const t0 = performance.now(), paso = t => { const b = $('[data-total]'), k = Math.min(1, (t - t0) / 900); if (!b || vista != 'final') return; b.textContent = Math.round(tot * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(paso) };
  if (!quieto()) requestAnimationFrame(paso);
};
const responde = k => {
  const p = P(); if (!p?.dl || p.r[p.i] || leyendo() || (k != null && resta() > SEG * 1000 + PUM - 300 * k)) return; clearInterval(reloj);
  const s = quedan(), q = p.qs[p.i]; if (s <= 0) k = null;
  const ok = k != null && q.ops[k] == q.ok;
  p.r[p.i] = { ok, e: k, s, p: !ok ? 0 : p.i == NCAT ? BONUS : 100 + Math.round(80 * Math.min(1, s / SEG)) }; p.dl = null; guarda(); son[ok ? 'bien' : 'mal'](); pinta(); if (ok) confeti(12); const b = $('[data-sig]'); b?.focus({ preventScroll: true }); setTimeout(() => b?.isConnected && b.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 1300);
};
const siguiente = () => {
  const p = P(); if (!p.r[p.i]) return;
  if (p.i < p.qs.length - 1) { p.i++; guarda(); return pinta(1) }
  const R = p.r.slice(0, NCAT), pleno = R.every(x => x.ok), tot = p.r.reduce((t, x) => t + x.p, 0) + (pleno ? 100 : 0);
  p.fin = { tot, pleno };
  if (!miDia(p.d)) { const m = R.map(x => +x.ok).join(''), v = [tot, m, p.qs.slice(0, NCAT).map(q => q.c).join(), R.map(x => x.p).join(), { s: SEG, r: +(p.d != hoy()), b: p.r[NCAT] ? [p.qs[NCAT].c, +p.r[NCAT].ok] : null }]; S.hecho = Object.fromEntries(Object.entries({ ...S.hecho, [yoId + '_' + p.d]: v }).slice(-6)); if (p.d != dia) tab = 'mes'; guardado = null; subir(p.d, ...v) }
  guarda(); son[pleno ? 'corona' : 'fin'](); ir('final', null, 1); cuenta(tot); if (p.r.filter(x => x.ok).length > 2) confeti(pleno ? 70 : 32);
};
V.final = () => {
  const p = P(), { tot, pleno } = p.fin, n = p.r.slice(0, NCAT).filter(x => x.ok).length, bn = p.r[NCAT], v = miDia(p.d), L = tabla(p.d, p.d), i = L.findIndex(x => x.id == yoId);
  const t = pleno ? ['¡Pleno!', 'Cinco de cinco. Me quito el sombrero.'] : n >= 3 ? ['¡Muy bien!', `${n} aciertos de 5. Eso es tener cabeza.`] : n ? ['Bien jugado', `${n} de 5. Mañana hay revancha.`] : ['Uy, qué día', 'Hoy no ha salido ninguna. Mañana hay cinco nuevas.'];
  return `<div class="portada">${guia(pleno ? 7 : n >= 3 ? 3 : n ? 1 : 4, t[0], t[1] + (L.length > 1 && i >= 0 ? ` ${p.d == dia ? 'Vas' : 'En el reto de ayer vas'} en el puesto <b>${puesto(L, i)}</b> de ${L.length}.` : ''), 1)}</div>
  <div class="dos"><section class="carta final"><div class="total">${ava(yo(), n >= 3 ? 'salta' : '')}<b data-total>${tot}</b>puntos</div>${pleno ? '<p class="nota centro">Incluye 100 puntos extra por el pleno.</p>' : ''}${bn ? `<p class="nota centro">${bn.ok ? `Incluye ${BONUS} puntos de tu bonus de Maligochi.` : 'El bonus se te ha escapado esta vez.'}</p>` : ''}${p.d == dia ? sinGuardar() : ''}<button class="b sec" data-v="ranking">Ver el ranking</button></section>
  <div class="pila">${v ? resumen(p.d, v) + `<section class="carta"><h2>Así le ha ido a la familia</h2>${familia(p.d, '')}</section>` + etiquetas(p.d, v) : ''}</div></div>`;
};
V.ranking = () => {
  const T = temporada() || enCierre() || pasada(), viva = !!temporada(), R = { hoy: ['Hoy', dia, dia], mes: ['Temporada', T ? T.inicio : '9', T ? finDe(T) : '9'], todo: ['Siempre', '0', dia] };
  const L = tabla(R[tab][1], R[tab][2]), lid = L[0];
  const u = pasada(), G = u ? podioDe(u) : [], qd = viva ? nDia(finDe(T)) - nDia(dia) : 0;
  const podio = L.length > 1 ? `<div class="podio">${[1, 0, 2].map(k => { const t = L[k]; return t ? `<div><button type="button" class="quien solo" data-persona="${t.id}" aria-label="Perfil de ${esc(t.n)}">${ava(t, k ? '' : 'g salta')}</button><div class="masa esc" style="--i:${2 - k};--c:${['#ffc52e', '#d9d3e6', '#f0a56b'][k]};--s:${['#d18f0c', '#a79dbb', '#b9713a'][k]};min-height:${[122, 92, 74][k]}px">${puesto(L, k)}.º<small>${esc(t.n)}</small>${t.p}</div></div>` : '<div></div>' }).join('')}</div>` : '';
  const txt = !L.length ? 'Aquí aparecerá quien juegue. ¡Estrena el podio!' : L.length == 1 ? 'De momento hay una sola lechuza en la rama. Falta la familia.' : lid.id == yoId ? 'Mandas tú. No te duermas en la rama.' : `Manda ${esc(lid.n)}${L.some(x => x.id == yoId) ? `. Te faltan ${lid.p - L.find(x => x.id == yoId).p} puntos para alcanzar la cabeza.` : '.'}`;
  return `<div class="portada">${guia(L.length > 1 && lid.id == yoId ? 7 : 0, 'Ranking familiar', txt)}</div><div class="dos"><section class="carta"><div class="tabs tres">${Object.entries(R).map(([k, r]) => `<button data-tab="${k}" aria-pressed="${k == tab}">${r[0]}</button>`).join('')}</div>
  ${tab == 'mes' && viva ? `<div class="fila enjuego">${premio(nTemp(T), 1)}<div><h3>En juego</h3><p class="nota">El trofeo de la temporada ${nTemp(T)}. No habrá otro igual.</p></div></div>` : ''}${tab == 'mes' ? `<p class="nota">${viva ? `${diaTemp()}.${qd ? ` ${qd == 1 ? 'Queda 1 día' : `Quedan ${qd} días`} para coronar a quien gane.` : ''}`.replace('!.', '!') : T && T == enCierre() ? `La temporada ${nTemp(T)} se cierra en ${falta()}. Hasta entonces se puede recuperar el último día.` : T ? `La temporada ${nTemp(T)} acabó el ${LARGA(finDe(T))}. Podéis empezar otra desde Hoy.` : 'La temporada aún no ha empezado. Se inicia desde Hoy, cuando estéis todos.'}</p>` : ''}${podio}${podio && L.length < 4 ? '' : `<ol class="lista">${L.map((_, i) => podio && i < 3 ? '' : filaR(L, i)).join('') || '<li class="nota">Sin partidas todavía</li>'}</ol>`}</section>
  <div class="pila">${G.length ? `<section class="carta oro">${G.map(x => `<div class="fila">${premio(nTemp(u), 1)}<div style="flex:1"><h3>${esc(x.n)}</h3><p>${G.length > 1 ? 'Empató en cabeza de' : 'Ganó'} la temporada ${nTemp(u)} con ${x.p} puntos.</p></div></div>`).join('')}<button class="b sec" data-repaso="${yoId}">Ver el repaso</button></section>` : ''}
  <button type="button" class="carta acats" data-cats><span class="tres">${['deportes', 'musica', 'ciencia'].map(icat).join('')}</span><span><b>Por categorías</b><small>Quién es mejor en cada tema</small></span>${FLECHA}</button>
  <section class="carta"><div><h2>Sala de coronas</h2><p class="nota">Una por cada día ganado.</p></div><ul class="lista">${todos().map(t => ({ ...t, k: (coronas(todos())[t.id] || []).length })).sort((a, b) => b.k - a.k).map(t => `<li class="${t.id == yoId ? 'yo' : ''}">${quien(t)}<span class="p">${t.k}</span></li>`).join('')}</ul></section></div></div>`;
};

/* ---- repaso de fin de temporada ---- */
let deQuien = null;
const verRepaso = id => { const t = pasada(); if (!t) return ir('hoy'); const ya = vista == 'repaso'; deQuien = id; if (id == yoId) { if (S.visto != t.inicio) { const r = repasoDe(id, t); r && (r.pos == 1 && r.L.length > 1 ? son.corona : son.fin)() } S.visto = t.inicio; guarda() } ir('repaso', id, ya) };
const estad = (id, de, a) => {
  const dias = Object.entries(pts[id] || {}).filter(([k]) => k >= de && k <= a).sort(([a], [b]) => a < b ? -1 : 1);
  if (!dias.length) return null;
  const C = {}; let bien = 0, total = 0, seg = 0, conSeg = 0, rapida = 99, tira = 0, larga = 0, ayer = '';
  for (const [k, v] of dias) {
    tira = ayer && mas(ayer, 1) == k ? tira + 1 : 1; larga = Math.max(larga, tira); ayer = k;
    for (const x of items(v)) {
      total++; if (x.ok) bien++;
      if (x.ok && !x.b && x.p >= 100) { const T = extra(v).s || 15, s = T - (x.p - 100) / 80 * T; // Hasta la v1.2 eran 15 segundos.
        seg += s; conSeg++; rapida = Math.min(rapida, s) }
      const q = C[x.c] ||= { c: x.c, n: 0, ok: 0, p: 0 }; q.n++; q.ok += +x.ok; q.p += x.p;
    }
  }
  const orden = (a, b) => b.ok / b.n - a.ok / a.n || b.p / b.n - a.p / a.n || b.n - a.n, cats = Object.values(C).sort(orden);
  // Una sola pregunta dice poco: si hay bastantes categorías con dos o más, se elige entre esas.
  const serias = cats.filter(x => x.n > 1), E = serias.length > 1 ? serias : cats;
  const mejor = dias.reduce((a, b) => b[1][0] > a[1][0] ? b : a), L = tabla(de, a), i = L.findIndex(x => x.id == id);
  return { L, i, pos: puesto(L, i), p: L[i].p, dias: dias.length, bien, total, media: conSeg ? seg / conSeg : null, rapida, larga, plenos: dias.filter(x => x[1][1] == '11111').length, coronas: L[i].g2, mejor, cats, top: E[0], peor: E.length > 1 ? E.at(-1) : null };
};
const repasoDe = (id, t) => estad(id, t.inicio, finDe(t));
const dato1 = (v, n) => `<div><b>${v}</b>${n}</div>`;
const cifras = (r, dias) => `<div class="datos">${dato1(Math.round(r.bien / r.total * 100) + ' %', `aciertos (${r.bien} de ${r.total})`)}${dato1(dias, 'días jugados')}${dato1(Math.round(r.p / r.dias), 'puntos por día')}${dato1(r.larga, 'mejor racha')}${dato1(r.plenos, r.plenos == 1 ? 'pleno de 5' : 'plenos de 5')}${dato1(r.coronas, r.coronas == 1 ? 'corona diaria' : 'coronas diarias')}${dato1(r.mejor[1][0], `mejor día, ${aFecha(r.mejor[0]).toLocaleDateString('es', { day: 'numeric', month: 'short' })}`)}${r.media == null ? '' : dato1(dec(r.media) + ' s', 'de media al acertar') + dato1(dec(r.rapida) + ' s', 'acierto más rápido')}</div>`;
const barras = r => `<ul class="barras">${r.cats.map(c => `<li>${icat(c.c)}<div><span>${CATS[c.c]}</span><small>${acierto(c)}</small><i><u style="width:${c.ok / c.n * 100}%"></u></i></div></li>`).join('')}</ul>`;
const destaca = (c, tit, bien) => `<div class="fila destaca ${bien ? 'si' : 'no'}">${icat(c.c)}<div><p class="nota">${tit}</p><h3>${CATS[c.c]}</h3><p>${acierto(c)}</p></div></div>`;
const dec = x => x.toLocaleString('es', { maximumFractionDigits: 1 });
const acierto = c => `${c.ok} de ${c.n} ${c.n == 1 ? 'acertada' : 'acertadas'}`;
V.repaso = () => {
  const t = pasada(), id = pf[deQuien] ? deQuien : yoId, mio = id == yoId, x = pf[id], r = t && repasoDe(id, t);
  const gente = t ? tabla(t.inicio, finDe(t)) : [];
  const chips = gente.length > 1 ? `<div class="sala">${gente.map(g => `<button class="chip" data-repaso="${g.id}" aria-pressed="${g.id == id}">${ava(g)}<span>${esc(g.n)}</span></button>`).join('')}</div>` : '';
  if (!r) return `<div class="portada">${guia(0, 'Sin partidas', `${mio ? 'No jugaste' : esc(x.n) + ' no jugó'} en esa temporada.`)}</div><section class="carta juego">${chips}<button class="masa b" data-v="hoy">Volver</button></section>`;
  const gana = r.pos == 1 && r.L.length > 1, cerca = r.L.filter(g => g.id != id).sort((a, b) => Math.abs(a.p - r.p) - Math.abs(b.p - r.p))[0];
  const txt = `${LARGA(t.inicio)} – ${LARGA(finDe(t))}. ` + (gana ? `${mio ? 'Te llevas' : 'Se lleva'} la corona de la temporada.` : `${mio ? 'Has quedado' : 'Ha quedado'} en el puesto ${r.pos} de ${r.L.length}.`);
  const pr = premiosDe(id).find(q => q.n == nTemp(t));
  return `<div class="portada">${guia(gana ? 7 : 3, mio ? `Tu temporada ${nTemp(t)}` : `La temporada de ${esc(x.n)}`, txt)}</div><div class="dos"><section class="carta">
  <div class="total">${ava(x, gana ? 'salta' : '')}<b>${r.p}</b>puntos, ${r.pos}.º de ${r.L.length}</div>
  ${pr ? `<div class="fila enjuego">${premio(pr.n, pr.p)}<div><h3>${PREMIO[pr.p]} de Temporada ${pr.n}</h3><p class="nota">Ya está en la vitrina de ${mio ? 'tu' : 'su'} perfil.</p></div></div>` : ''}${r.top ? destaca(r.top, 'Mejor categoría', 1) : ''}${r.peor ? destaca(r.peor, 'Categoría por mejorar', 0) : ''}
  ${cifras(r, `${r.dias}/${DIAS}`)}
  ${cerca ? `<p>${mio ? 'Tu rival más cercano fue' : 'Su rival más cercano fue'} <b>${esc(cerca.n)}</b>, ${cerca.p == r.p ? 'con los mismos puntos' : `a ${Math.abs(cerca.p - r.p)} puntos`}.</p>` : ''}</section>
  <div class="pila"><section class="carta"><h2>Ranking final</h2><ol class="lista">${r.L.map((_, k) => filaR(r.L, k)).join('')}</ol>${chips ? `<p class="nota">Pulsa una persona para ver su repaso.</p>${chips}` : ''}</section>
  <section class="carta"><h2>Categoría a categoría</h2>${barras(r)}</section>
  <button class="masa b" data-v="hoy">${temporada() ? 'Volver al juego' : 'Ir a la sala de espera'}</button></div></div>`;
};

/* ---- perfil de cada persona ---- */
V.persona = () => {
  const id = pf[dato] ? dato : yoId, x = { id, ...pf[id] }, mio = id == yoId, T = temporada() || enCierre() || pasada(), P1 = premiosDe(id), mal = maligs(dia).includes(id);
  const r = periodo == 'mes' ? T && repasoDe(id, T) : estad(id, '0', '9');
  const txt = mal ? `${mio ? 'Hoy eres' : 'Hoy es'} Maligochi: ${mio ? 'juegas' : 'juega'} con una pregunta de bonus.` : r && r.L.length > 1 ? `${mio ? 'Vas' : 'Va'} en el puesto ${r.pos} de ${r.L.length}${periodo == 'mes' ? ' de la temporada' : ' desde el principio'}.` : mio ? 'Aquí tienes tus números y tu vitrina.' : 'Estos son sus números y su vitrina.';
  return `<div class="portada">${guia(mal ? 5 : P1.some(p => p.p == 1) ? 7 : 1, mio ? 'Tu perfil' : `El perfil de ${esc(x.n)}`, txt)}</div><div class="dos"><div class="pila"><section class="carta retrato">${ava(x, 'salta')}<h2>${esc(x.n)}</h2>${insignia(id)}${mio ? '<button class="b sec" data-look>Cambiar mi look</button>' : ''}</section>
  <section class="carta"><h2>Vitrina</h2>${P1.length ? `<ul class="vitrina">${P1.map(p => `<li>${premio(p.n, p.p)}<b>${PREMIO[p.p]} de Temporada ${p.n}</b><small>${p.pts} puntos</small></li>`).join('')}</ul>` : '<p class="nota">Aún no hay premios. Al acabar cada temporada, quien gana recibe un trofeo único, y el segundo y el tercero, una medalla.</p>'}</section></div>
  <div class="pila"><section class="carta"><div class="tabs dos2"><button data-periodo="mes" aria-pressed="${periodo == 'mes'}">${T && !temporada() ? 'Última temporada' : 'Temporada'}</button><button data-periodo="todo" aria-pressed="${periodo == 'todo'}">Siempre</button></div>
  ${r ? `<div class="total">${`<b>${r.p}</b>`}puntos</div>${cifras(r, r.dias)}` : '<p class="nota">Todavía no hay partidas.</p>'}</section>
  ${r ? `<section class="carta"><h2>Rendimiento por categorías</h2>${barras(r)}${r.cats.length < CK.length ? `<p class="nota">Sin estrenar: ${lista(CK.filter(c => !r.cats.some(q => q.c == c)).map(c => CATS[c]))}.</p>` : ''}<button class="b sec" data-cats>Comparar con la familia</button></section>` : ''}<button class="b sec blanco" data-atras>Volver</button></div></div>`;
};
/* ---- cada categoría, persona a persona ---- */
const porCat = (de, a) => {
  const C = {};
  for (const id in pf) for (const k of new Set([...Object.keys(pts[id] || {}), ...(id == yoId ? [dia, ayer()] : [])])) {
    const v = k >= de && k <= a && seVe(k) && suDia(id, k); if (!v) continue;
    for (const x of items(v)) { const q = (C[x.c] ||= {})[id] ||= { id, n: 0, ok: 0, p: 0 }; q.n++; q.ok += +x.ok; q.p += x.b ? 0 : x.p }
  }
  for (const c in C) C[c] = Object.values(C[c]).sort((a, b) => b.ok / b.n - a.ok / a.n || b.ok - a.ok || b.p / b.n - a.p / a.n);
  return C;
};
V.cats = () => {
  const T = temporada() || enCierre() || pasada(), C = periodo == 'mes' ? T ? porCat(T.inicio, finDe(T)) : {} : porCat('0', '9'), c = CATS[dato] ? dato : null;
  const tabs = `<div class="tabs dos2"><button data-periodo="mes" aria-pressed="${periodo == 'mes'}">${T && !temporada() ? 'Última temporada' : 'Temporada'}</button><button data-periodo="todo" aria-pressed="${periodo == 'todo'}">Siempre</button></div>`, atras = '<button class="b sec blanco juego" data-atras>Volver</button>';
  if (!c) return `<div class="portada">${guia(0, 'Por categorías', 'Aquí se ve quién domina cada tema. Toca una categoría para ver a toda la familia.')}</div><section class="carta juego">${tabs}<div class="cates">${[...CK.filter(k => C[k]), ...CK.filter(k => !C[k])].map(k => { const l = C[k]?.[0], bien = l?.ok; return `<button type="button" data-cat="${k}" ${l ? '' : 'disabled'}>${icat(k)}<b>${CATS[k]}</b><small>${bien ? `${ava(pf[l.id])}<span>${esc(pf[l.id].n)}</span>` : l ? 'Nadie acierta' : 'Sin estrenar'}</small></button>` }).join('')}</div></section>${atras}`;
  const L = C[c] || [], sin = Object.keys(pf).filter(id => !L.some(x => x.id == id)), l = L[0], u = L.at(-1);
  const txt = !l ? 'Todavía no ha salido en este periodo.' : L.length < 2 ? 'De momento solo hay una persona con respuestas.' : !l.ok ? 'Aquí todavía no ha acertado nadie.' : `Quien mejor va es <b>${esc(pf[l.id].n)}</b>.${u.ok / u.n < l.ok / l.n ? ` A <b>${esc(pf[u.id].n)}</b> le toca repasar.` : ''}`;
  return `<div class="portada">${guia(l?.ok ? 7 : 5, CATS[c], txt)}</div><section class="carta juego">${tabs}<div class="unacat">${icat(c)}</div>${L.length ? `<ol class="lista porcat">${L.map((x, i) => `<li class="${x.id == yoId ? 'yo' : ''}" style="--i:${i}"><span class="k">${i + 1}</span>${quien({ id: x.id, ...pf[x.id] }, `<small>${acierto(x)}</small><i class="linea"><u style="width:${x.ok / x.n * 100}%"></u></i>`)}<span class="p">${Math.round(x.ok / x.n * 100)} %</span></li>`).join('')}</ol><p class="nota">Con los mismos aciertos, va delante quien más puntos suma por rapidez.</p>` : ''}${sin.length && L.length ? `<p class="nota">Sin respuestas todavía: ${lista(sin.map(id => esc(pf[id].n)))}.</p>` : ''}</section>${atras}`;
};
/* ---- calendario de la temporada ---- */
V.dias = () => {
  const T = temporada() || enCierre() || pasada(); if (!T) return `<div class="portada">${guia(0, 'Sin temporada', 'El calendario aparece cuando empiece la primera.')}</div>`;
  const G = coronas(todos())[yoId] || [];
  return `<div class="portada">${guia(1, `Temporada ${nTemp(T)}`, 'Pulsa un día para ver cómo te fue. Los que no han llegado están cerrados.')}</div><section class="carta juego"><div class="tit"><h2>Tus días</h2><span class="pas">Acaba el ${LARGA(finDe(T))}</span></div><div class="cal">${[...Array(DIAS)].map((_, i) => {
    const k = mas(T.inicio, i), v = miDia(k), fut = k > dia;
    return `<button type="button" data-dia="${k}" class="${fut ? 'fut' : v ? 'ok' : 'nada'}${k == dia ? ' es' : ''}${G.includes(k) ? ' gan' : ''}" ${fut ? 'disabled' : ''} aria-label="Día ${i + 1}, ${LARGA(k)}: ${fut ? 'bloqueado' : v ? v[0] + ' puntos' : k >= ayer() ? 'sin jugar todavía' : 'no jugado'}"><small>${i + 1}</small>${fut ? CANDADO : `<b>${v ? v[0] : k >= ayer() ? '?' : '–'}</b>`}</button>` }).join('')}</div><p class="nota leyenda"><i class="gan"></i>Día con corona <i class="es"></i>Hoy</p></section><button class="b sec blanco juego" data-atras>Volver</button>`;
};
V.dia = () => {
  const k = dato, v = miDia(k), L = tabla(k, k), puede = k == ayer() && repesca();
  const g = v ? guia(v[1] == '11111' ? 7 : 1, `${v[0]} puntos`, `Esto es lo que hiciste el ${LARGA(k)}.`) : puede ? guia(5, 'Aún estás a tiempo', `Puedes jugar el reto de ayer. Quedan <b class="falta">${falta()}</b>.`) : guia(6, 'Ese día no jugaste', 'Los retos se pueden recuperar solo hasta el día siguiente.');
  return `<div class="portada">${g}</div>${franja(k)}<div class="dos"><div class="pila">${v ? `<section class="carta hecho"><div class="total">${ava(yo())}<b>${v[0]}</b>puntos</div>${marcas(v)}</section>${resumen(k, v)}` : puede ? `<section class="carta"><button class="masa b gr" ${enCurso()?.d == k ? 'data-sigue>Seguir jugando' : 'data-ayer>Jugar el reto de ayer'}</button><p class="mal" id="malayer" role="alert"></p></section>` : ''}<section class="carta"><h2>La familia ese día</h2>${familia(k, 'Nadie jugó.')}</section></div><div class="pila">${v ? etiquetas(k, v) : ''}<button class="b sec blanco" data-atras>Volver</button></div></div>`;
};
/* ---- chat del día ---- */
const EMOS = [...'😀😂🤣😍😎🤓🥳😇🤔😏😱😭😡🥱😴🤯👍👎👏🙌💪🤞🙏👀🔥🎉🏆👑💯❤️🦉🎩🎁🍀⏰🍕'.matchAll(/\p{Emoji}\uFE0F?/gu)].map(x => x[0]);
let emos = false, borrador = '', enviando = [];
const deHoy = () => chat.dia == dia ? chat.m : [];
const sinLeer = () => deHoy().filter(m => m[0] != yoId && m[1] > (S.leido || 0)).length;
// Reacciones: una por persona en cada mensaje de los demás.
const REAC = ['👍', '❤️', '😂', '😮', '😢', '👏'], claveM = (u, t) => t + '-' + u.slice(0, 6);
let abierto = '', poniendo = {};
const reacDe = k => { const o = { ...(chat.r[k] || {}) }; if (k in poniendo) o[yoId] = poniendo[k]; return REAC.map(e => [e, Object.keys(o).filter(u => o[u] == e && pf[u])]).filter(x => x[1].length) };
const reacciona = async (u, t, e) => {
  const k = claveM(u, t); if (k in poniendo) return; poniendo[k] = chat.r[k]?.[yoId] == e ? '' : e; abierto = ''; pintaHilo(); son.plof(); let mal = 0;
  try { await api.reacciona(u, t, k, yoId, poniendo[k]) } catch { mal = 1 }
  delete poniendo[k]; pintaHilo(); di(mal ? 'No he podido guardar tu reacción. Inténtalo otra vez.' : '');
};
const hilo = () => {
  let ant = ''; const l = [...deHoy().map(m => [...m, 0]), ...enviando.map(x => [yoId, 0, x, 1])];
  return l.map(([u, t, x, va]) => {
    const p = pf[u], mio = u == yoId, sigue = ant == u; ant = u; const solo = /^(\p{Extended_Pictographic}|\p{Emoji_Component}|\s){1,12}$/u.test(x) && !/\d/.test(x);
    const k = claveM(u, t), R = va ? [] : reacDe(k), ab = abierto == k && !va && (!mio || R.length);
    return `<li class="${mio ? 'mio' : ''}${R.length ? ' con' : ''}${sigue ? ' sigue' : ''}${va ? ' va' : ''}">${sigue || !p ? '<span class="quien solo"></span>' : `<button type="button" class="quien solo" data-persona="${u}" aria-label="Perfil de ${esc(p.n)}">${ava(p)}</button>`}<div class="${solo ? 'solo' : ''}" ${va ? '' : `data-msg="${k}"`}>${sigue ? '' : `<b>${p ? esc(p.n) : 'Alguien'}</b>`}<p>${esc(x)} <small>${va ? 'Enviando…' : new Date(t).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}${mio && !va ? `<button type="button" data-calla="${t}">Borrar</button>` : ''}</small></p>${R.length ? `<button type="button" class="reas" data-reac="${k}" aria-label="Reacciones: ${R.map(([e, l]) => `${e} ${l.map(q => esc(pf[q].n)).join(', ')}`).join('; ')}">${R.map(([e, l]) => `<span class="${l.includes(yoId) ? 'mia' : ''}">${e}${l.length > 1 ? `<b>${l.length}</b>` : ''}</span>`).join('')}</button>` : ''}</div>${mio || va || !p ? '' : `<button type="button" class="pon" data-reac="${k}" aria-label="Reaccionar" aria-expanded="${ab}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.500 14.500q3.500 3.500 7 0M9 9.500v.01M15 9.500v.01"/></svg></button>`}</li>${ab ? `<li class="panel${mio ? ' mio' : ''}">${mio ? '' : `<p>${REAC.map(e => `<button type="button" data-pone="${e}" data-u="${u}" data-t="${t}" aria-pressed="${chat.r[k]?.[yoId] == e}">${e}</button>`).join('')}</p>`}${R.length ? `<small>${R.map(([e, l]) => `${e} ${l.map(q => q == yoId ? 'Tú' : esc(pf[q].n)).join(', ')}`).join(' · ')}</small>` : ''}</li>` : ''}`;
  }).join('') || '<li class="vacio">Todavía no ha escrito nadie. ¡Rompe el hielo!</li>';
};
V.chat = () => `<div class="portada mini">${guia(1, '', '<b>Prohibido hablar de las preguntas.</b> El chat se vacía cada día a las 7:00.')}</div><section class="carta chat juego"><ul id="hilo" aria-live="polite">${hilo()}</ul>
  <div class="emos" ${emos ? '' : 'hidden'}>${EMOS.map(e => `<button type="button" data-emo="${e}">${e}</button>`).join('')}</div><form class="escribe" data-f="chat"><button type="button" class="b sec" data-emos aria-label="Emojis" aria-expanded="${emos}">😊</button><input id="msg" maxlength="200" autocomplete="off" enterkeyhint="send" placeholder="Escribe a la familia" aria-label="Mensaje" value="${esc(borrador)}"><button class="masa b" aria-label="Enviar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12L20 4l-5 16-4-6z"/></svg></button></form><p class="mal" id="mal" role="alert"></p></section>`;
const alFinal = () => { const h = $('#hilo'); if (h) h.scrollTop = h.scrollHeight };
const leido = () => { const u = deHoy().at(-1)?.[1] || 0; if (vista == 'chat' && u > (S.leido || 0)) { S.leido = u; guarda() } if (vista == 'chat' && !document.hidden) limpiaChat() };
const globito = () => { const n = yoId && vista != 'chat' ? sinLeer() : 0, g = $('#sinleer'); g.hidden = !n; g.textContent = n > 9 ? '9+' : n };
const abre = k => { abierto = abierto == k ? '' : k; pintaHilo(); $('#hilo .panel')?.scrollIntoView({ block: 'nearest' }) };
const pintaHilo = () => { const h = $('#hilo'); if (!h) return; const abajo = h.scrollHeight - h.scrollTop - h.clientHeight < 90; h.innerHTML = hilo(); if (abajo) alFinal(); leido() };
// Freno para no destripar el reto: respuestas y frases de las preguntas de hoy (y de ayer, si aún se puede jugar).
const llano = t => ' ' + t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ]+/g, ' ').trim() + ' ';
const destripa = txt => {
  const m = llano(txt), pal = new Set(m.trim().split(' '));
  return [dia, ...(cerrado(ayer()) ? [] : [ayer()])].flatMap(d => retos[d] || []).some(q => q.ops.some(o => { const n = llano(o); return n.length > 5 && !/^ \d{1,3} $/.test(n) && m.includes(n) }) || new Set(llano(q.q).trim().split(' ').filter(w => w.length > 4 && pal.has(w))).size > 2);
};
const duda = (id, q, r) => `<details id="${id}"><summary>${q}</summary><div class="nota">${r}</div></details>`;
V.reglas = () => `<div class="portada">${guia(1, 'Yo te lo explico', 'Cinco preguntas al día, las mismas para toda la familia.')}</div><div class="dos">
<section class="carta"><h2>Así se juega</h2><ol class="pasos"><li><b>1</b><div><h3>Mira la máquina</h3><p class="nota">Al abrir el reto salen cinco categorías, las mismas para toda la familia.</p></div></li><li><b>2</b><div><h3>Responde</h3><p class="nota">Tienes ${LEER} segundos para leer la pregunta. Después salen tres opciones y quedan ${SEG} segundos para responder. Cuanto antes aciertes, más sumas.</p></div></li><li><b>3</b><div><h3>Gana la corona</h3><p class="nota">Se la lleva quien suma más en el día. Tras ${DIAS} días, gana la temporada quien más puntos tenga.</p></div></li></ol></section>
<section class="carta"><h2>Dudas</h2><div>
${duda('d1', '¿Cómo se suman los puntos?', '100 por acertar, hasta 80 más por rapidez y 100 extra si aciertas las cinco. El máximo en un día es 1000, o 1050 con el bonus de Maligochi.')}
${duda('d9', '¿Qué es un Maligochi?', `Del día ${MALDIA} al ${DIAS}, los tres últimos de la temporada juegan una sexta pregunta, la misma para los tres. Vale ${BONUS} puntos si aciertas y la rapidez no cuenta. Se actualiza cada día a las ${CAMBIO}:00: si remontas, dejas de serlo y pasa a otra persona. Quien va en cabeza nunca lo es.`)}
${duda('d10', '¿Qué se gana al final?', 'Quien gana la temporada recibe un trofeo que no se repite nunca. El segundo y el tercero, una medalla. Se guardan en la vitrina de cada perfil.')}
${duda('d2', '¿A qué hora cambia el reto?', `Cada día a las ${CAMBIO}:00. Si juegas de madrugada, cuenta para el día anterior.`)}
${duda('d3', '¿Y si se me pasa un día?', `Puedes jugarlo al día siguiente, hasta las ${CAMBIO}:00. Más atrás ya no.`)}
${duda('d4', '¿Puedo repetir o salir a mitad?', 'Hay un solo intento por reto. Puedes ver las categorías y volver a los menús, pero al abrir la primera pregunta hay que terminarlo. Si cierras el juego con una pregunta abierta, el reloj sigue corriendo.')}
${duda('d5', '¿Cuándo se dan las coronas?', 'En cuanto habéis jugado todos. Si falta alguien, al acabar el plazo para recuperar el día. Tienen que haber jugado al menos dos personas.')}
${duda('d6', '¿Cómo empieza la temporada?', `Cuando estéis todos dentro, cualquiera pulsa «Iniciar temporada». Dura ${DIAS} días. Al acabar, cada persona recibe su repaso y podéis empezar otra.`)}
${duda('d7', '¿Cómo cambio mi animal?', 'Pulsa tu animal, arriba a la derecha, y después «Cambiar mi look». Cada animal es de una sola persona.')}
${duda('d8', '¿Cómo entro en otro dispositivo?', 'Con la contraseña familiar y después con tu email y tu contraseña. La familiar solo se pide una vez en cada dispositivo.')}</div></section></div>`;
const novedades = () => `<section class="carta movil"><details id="novedades"><summary>Novedades de la v${VERSION}</summary><div class="pila">${CAMBIOS.map(([v, f, l]) => `<div><h3>v${v}</h3><p class="nota">${f}</p><ul class="nota">${l.map(x => `<li>${x}</li>`).join('')}</ul></div>`).join('')}</div></details></section>`;

const hoyBase = V.hoy; V.hoy = () => hoyBase() + tarjeta(true);
const reglasBase = V.reglas; V.reglas = () => reglasBase() + `<section class="carta movil"><h2>Sonido</h2><p class="nota">Música tranquila en los menús y, mientras respondes, solo una melodía muy suave.</p><div class="tabs dos2">${[['sinMusica', 'Música'], ['sinEfectos', 'Efectos']].map(([k, t]) => `<button data-sonido="${k}" aria-pressed="${!S.mudo && !S[k]}">${t}: ${!S.mudo && !S[k] ? 'sí' : 'no'}</button>`).join('')}</div></section>` + tarjeta(true, true) + novedades();
/* ---- pintar y navegar ---- */
const pinta = sube => {
  ambiente(vista == 'juego' ? 'juego' : 'casa'); // Mientras se responde, solo la melodía suave.
  const cas = CONSULTA.includes(vista), libre = cas || ((vista == 'juego' || vista == 'giro') && !iniciado());
  const abiertos = sube ? [] : [...document.querySelectorAll('details[open]')].map(d => d.id);
  vez = 0; app.classList.toggle('entra', !!sube); app.innerHTML = V[vista]();
  abiertos.forEach(id => { const d = document.getElementById(id); if (d) d.open = true });
  $('#marco').classList.toggle('jugando', !libre);
  document.querySelectorAll('nav button').forEach(b => b.dataset.v == vista ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  $('#ver').textContent = 'v' + VERSION; $('#ver').disabled = !cas; $('#ver').setAttribute('aria-label', `Versión ${VERSION}. Ver novedades`);
  $('#yo').hidden = !cas; $('#yo').innerHTML = cas ? ava(yo()) : '';
  $('#son').innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="#3a2140" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v4h4l5 4V6L8 10z" fill="#3a2140"/><path d="${S.mudo ? 'M17 9l5 6M22 9l-5 6' : 'M17 9q2 3 0 6M20 6q4 6 0 12'}"/></svg>`;
  $('#son').setAttribute('aria-label', S.mudo ? 'Activar sonido' : 'Quitar sonido');
  if (sube) scrollTo(0, 0);
  api?.ritmo?.(vista == 'chat' ? 8000 : 45000);
  if (vista == 'chat') { alFinal(); leido() } globito();
};
/* Cada pantalla deja una marca en el historial, así el botón de volver del móvil se mueve por dentro del juego. */
const DENTRO = [...CONSULTA, 'juego', 'giro', 'perfil'];
const ir = (v, arg = null, cambia) => {
  para(); const antes = vista; vista = v; dato = arg;
  if (DENTRO.includes(v) && yo()) { const st = { s: 1, v, arg }, u = '#' + v, igual = history.state?.s && (cambia || !DENTRO.includes(antes) || (antes == v && history.state.arg == arg)); history[igual ? 'replaceState' : 'pushState'](st, '', u) }
  pinta(1);
  if (v == 'dia' && !retos[arg]) pideReto(arg).then(refresca, () => { });
  if (v == 'chat') pideReto(ayer()).catch(() => { });
};
const mirarse = () => { ficha = { ...yo() }; parte = 's'; fallo = '' };
addEventListener('popstate', e => {
  if (!api || !yoId || !yo() || !DENTRO.includes(vista)) return;
  const s = e.state;
  // Una vez abierta la primera pregunta, el reto se termina.
  if (vista == 'juego' && iniciado()) { dice('Termina el reto para salir'); return history.pushState({ s: 1, v: vista, arg: null }, '', '#' + vista) }
  if (!s?.s) { history.pushState({ s: 1, v: 'hoy', arg: null }, '', '#hoy'); if (vista == 'hoy') return dice('Ya estás en el inicio'); para(); vista = 'hoy'; return pinta(1) }
  para(); let v = s.v, arg = s.arg;
  if (v == 'juego' || v == 'giro') { if (enCurso()) { history.replaceState({ s: 1, v: 'hoy', arg: null }, '', '#hoy'); return sigue() } v = 'hoy' }
  if ((v == 'final' && !P()?.fin) || (v == 'repaso' && !pasada()) || !DENTRO.includes(v)) v = 'hoy';
  if (v == 'perfil') mirarse(); if (v == 'repaso') deQuien = arg;
  if (v != s.v) history.replaceState({ s: 1, v, arg: null }, '', '#' + v);
  vista = v; dato = arg; pinta(1);
});
const dice = t => { const d = $('#dice'); d.textContent = t; d.classList.remove('va'); void d.offsetWidth; d.classList.add('va') };
// Lo que llega de la red solo repinta las pantallas de consulta, nunca una partida ni un formulario.
const refresca = () => { if (!yo()) return; globito(); if (vista == 'chat') return pintaHilo(); if (CONSULTA.includes(vista) && !girando) pinta() };
const MAL = { animal: 'Alguien de la familia acaba de elegir ese animal. Escoge otro.', existe: 'Ese email ya tiene cuenta. Pulsa «Ya tengo cuenta».', nocoincide: 'El email o la contraseña no coinciden.', llave: 'La llave del juego ha caducado. Avisa a quien lo administra.', red: 'No hay conexión. Inténtalo otra vez.' };
alCambiarMovil(() => { if (vista == 'puerta') { const c = $('#clave'), v = c?.value, act = document.activeElement == c; pinta(); if (v) $('#clave').value = v; if (act) $('#clave').focus() } else refresca() });
const di = t => { fallo = t; const m = $('#mal'); if (m) m.textContent = t };

document.addEventListener('click', async e => {
  const lechu = e.target.closest('.sabi');
  if (lechu && !lechu.classList.contains('toca')) { lechu.classList.add('toca', 'bote'); son.sabi(); setTimeout(() => lechu.classList.remove('toca', 'bote'), 1900) }
  if (e.target.closest('[data-gira]')) { son.plof(); return lanza() }
  const bm = e.target.closest('[data-msg]'); if (bm && !e.target.closest('button')) return abre(bm.dataset.msg);
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (b.id == 'ver') { son.plof(); ir('reglas'); const n = $('#novedades'); n.open = true; return n.scrollIntoView({ block: 'center' }) }
  if (!d.op && !('abrir' in d) && b.id != 'son') son.plof();
  if (d.sonido) { const k = d.sonido; if (S.mudo) { S.mudo = false; S[k] = false } else S[k] = !S[k]; guarda(); sonido(); pinta(); return $(`[data-sonido=${k}]`).focus({ preventScroll: true }) }
  if (b.id == 'son') { S.mudo = !S.mudo; guarda(); sonido(); if (vista == 'reglas') pinta(); b.innerHTML = b.innerHTML.replace(/<path d="M17[^>]*>(<\/path>)?/, `<path d="${S.mudo ? 'M17 9l5 6M22 9l-5 6' : 'M17 9q2 3 0 6M20 6q4 6 0 12'}"/>`); b.setAttribute('aria-label', S.mudo ? 'Activar sonido' : 'Quitar sonido'); return }
  if (d.persona) return ir('persona', d.persona);
  if (b.id == 'yo') return ir('persona', yoId);
  if ('cats' in d) return ir('cats');
  if (d.cat) return ir('cats', d.cat);
  if ('look' in d) { mirarse(); return ir('perfil') }
  if ('atras' in d) return history.back();
  if (d.periodo) { periodo = d.periodo; return pinta() }
  if (d.dia) return d.dia == dia ? ir('hoy') : ir('dia', d.dia, vista == 'dia');
  if ('sigue' in d) return sigue();
  if ('regira' in d) { S.giro = ''; pinta(1); return lanza() }
  if ('lanza' in d) return lanza();
  if ('emos' in d) { emos = !emos; $('.emos').hidden = !emos; alFinal(); return b.setAttribute('aria-expanded', emos) }
  if (d.emo) { const m = $('#msg'), i = m.selectionStart ?? m.value.length; if (m.value.length + d.emo.length <= 200) { m.value = m.value.slice(0, i) + d.emo + m.value.slice(m.selectionEnd ?? i); m.selectionStart = m.selectionEnd = i + d.emo.length } borrador = m.value; return }
  if (d.reac) return abre(d.reac);
  if (d.pone) return reacciona(d.u, +d.t, d.pone);
  if (d.calla) { b.disabled = true; try { await api.callar(yoId, +d.calla) } catch { di('No he podido borrarlo. Inténtalo otra vez.') } return }
  if (d.parte) { parte = d.parte; ficha.n = $('#nombre').value; const y = scrollY; pinta(); return scrollTo(0, y) }
  if (d.pon) { ficha[parte] = +d.pon; ficha.n = $('#nombre').value; const y = scrollY; pinta(); scrollTo(0, y); $('.xxl').classList.add('salta'); return $(`[data-pon="${d.pon}"]`).focus({ preventScroll: true }) }
  if (d.modo) { modo = d.modo; fallo = ''; const m = $('#email').value; pinta(); $('#email').value = m; return }
  if ('salir' in d) { b.disabled = true; await apagar(guardaAviso).catch(() => { }); return api.salir() }
  if ('instala' in d) return instalar();
  if ('avisa' in d || 'noavisa' in d) {
    b.disabled = true; let mal = '';
    try { if ('noavisa' in d) await apagar(guardaAviso); else if (!await activar(guardaAviso)) mal = 'Sin tu permiso no puedo avisarte. Puedes cambiarlo en los ajustes del navegador.' } catch { mal = 'No he podido cambiar los avisos. Revisa la conexión e inténtalo otra vez.' }
    refresca(); const m = $('#malmovil'); if (m) m.textContent = mal; b.disabled = false; return;
  }
  if ('recarga' in d) return location.reload();
  if ('olvido' in d) return di('Pide a quien administra el juego que borre tu contraseña. Después pulsa «Es mi primera vez» con el mismo email y conservarás tus puntos.');
  if (d.v) return ir(d.v);
  if (d.tab) { tab = d.tab; return pinta() }
  if ('otra' in d) { traeReto(); return pinta() }
  if ('reguarda' in d) { const v = miDia(dia); return subir(dia, ...v) }
  if (d.repaso) return verRepaso(d.repaso);
  if ('seguro' in d) { seguro = true; return pinta() }
  if ('espera' in d) { seguro = false; return pinta() }
  if ('inicia' in d) { b.disabled = true; b.textContent = 'Empezando…'; const h = dia; try { await api.iniciar(h, l => !enMarcha(l, h)); seguro = false; son.fin(); refresca() } catch (x) { b.disabled = false; b.textContent = 'Sí, empezar'; di(MAL[x?.code] || 'No he podido empezar la temporada. Inténtalo otra vez.') } return }
  if ('ayer' in d) return jugarAyer(b);
  if ('jugar' in d) return empezar();
  if ('empieza' in d) return ir('juego', null, 1);
  if ('abrir' in d) return abrir(); if (d.op) return responde(+d.op); if ('sig' in d) return siguiente();
});
const manda = async () => {
  const m = $('#msg'), x = m.value.replace(/\s+/g, ' ').trim(); if (!x) return; di('');
  if (destripa(x)) return di('Eso se parece demasiado a una pregunta del reto. Dilo de otra forma, sin pistas.');
  m.value = borrador = ''; enviando.push(x); pintaHilo(); alFinal(); son.mensaje();
  let mal = 0; try { await api.decir(dia, yoId, x) } catch { mal = 1 }
  enviando.splice(enviando.indexOf(x), 1); pintaHilo(); alFinal();
  if (mal && $('#msg')) { $('#msg').value ||= x; borrador = $('#msg').value; di('No se ha enviado. Revisa la conexión e inténtalo otra vez.') }
};
document.addEventListener('input', e => { if (e.target.id == 'msg') borrador = e.target.value });
// Sin seleccionar, copiar ni arrastrar, menos en los campos donde se escribe.
for (const e of ['selectstart', 'contextmenu', 'copy', 'cut', 'dragstart']) document.addEventListener(e, x => { if (!x.target.closest?.('input')) x.preventDefault() });
// Sin zoom: ni con dos dedos, ni con doble toque, ni con la rueda.
for (const e of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(e, x => x.preventDefault(), { passive: false });
document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault() }, { passive: false });
document.addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault() }, { passive: false });
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target.dataset.f; if (f == 'chat') return manda();
  const b = e.target.querySelector('button.b'); if (b.disabled) return; b.disabled = true; di('');
  try {
    if (f == 'puerta') {
      const c = $('#clave').value.trim();
      if (!await api.puerta(c)) return di('Esa no es. Pregunta en casa y prueba otra vez.');
      ir('cuenta');
    } else if (f == 'cuenta') await api[modo == 'nueva' ? 'registrar' : 'entrar']($('#email').value.trim(), $('#pass').value);
    else { const { a, s, g, c, f: fo } = ficha, n = $('#nombre').value.trim(); if (!n) return; const p = { n, a, s, g, c, f: fo }; await api.perfil(yoId, p, ANIMAL.length); const era = yo(); pf[yoId] = p; era ? ir('persona', yoId, 1) : ir('hoy'); confeti(20) }
  } catch (x) {
    if (x?.code == 'animal') { ficha.n = $('#nombre').value; parte = 'a'; fallo = MAL.animal; const l = ANIMAL.findIndex((_, i) => !dueno(i)); if (dueno(ficha.a)) ficha.a = yo()?.a ?? Math.max(0, l); return pinta(1) }
    di(MAL[x?.code] || 'Algo ha fallado. Revisa la conexión y prueba otra vez.') } finally { b.disabled = false }
});
document.addEventListener('keydown', e => { if (vista == 'juego' && /^[123]$/.test(e.key) && P()?.dl) responde(e.key - 1) });
setInterval(() => { document.querySelectorAll('.falta').forEach(f => f.textContent = falta()); if (hoy() != dia) { dia = hoy(); if (api && yoId) traeReto(); if (vista == 'chat') pinta(); else refresca() } }, 5000);

// Si hay versión nueva publicada, el juego se pone al día al volver a él, nunca a mitad de partida.
const alDiaVersion = async () => {
  if (document.hidden || DEMO || !CONSULTA.includes(vista) || girando || borrador) return;
  try { const v = (await (await fetch('version.js?' + Date.now(), { cache: 'no-store' })).text()).match(/VERSION = '([^']+)'/)?.[1]; if (v && v != VERSION && sessionStorage.sabiAct != v) { sessionStorage.sabiAct = v; location.reload() } } catch { }
};
document.addEventListener('visibilitychange', alDiaVersion);
document.addEventListener('visibilitychange', () => document.hidden || leido());
// Avisos del chat: con el juego abierto salen dentro, y al pulsar uno de fuera se abre el chat. Nunca interrumpen una partida.
navigator.serviceWorker?.addEventListener('message', e => {
  if (!yoId || !api) return; api.mira?.();
  if (!CONSULTA.includes(vista) || girando || vista == 'chat') return;
  if (e.data?.ir == 'chat') ir('chat'); else if (e.data?.chat) { dice(String(e.data.chat).split('\n').at(-1).slice(0, 90)); son.mensaje() }
});
/* ---- presentación de FranchAI Games, mientras se cargan los datos ---- */
(async () => {
  const l = $('#logo'), rato = ms => new Promise(r => setTimeout(r, ms)), toque = () => new Promise(r => addEventListener('pointerdown', r, { once: true }));
  const tocado = await Promise.race([toque(), rato(700)]);
  // Con un toque, el móvil tarda un instante en dejar sonar.
  for (let i = 0; i < (tocado ? 20 : 6) && intenta() != 'running'; i++) await rato(20);
  await Promise.race([preparaMarca(), rato(900)]);
  l.className = 'abre'; const calla = suenaMarca();
  await Promise.race([rato(500).then(toque), rato(4200)]); calla(); finMarca(); l.className = 'sale';
  if (vista == 'hoy' || vista == 'espera') pinta(1); await rato(520); l.remove();
})();
pinta();
try { api = await conectar(); api.alCambiar(alUsuario) } catch (x) { fallo = MAL.red; vista = x?.code == 'sinllave' ? 'sinconf' : 'nored'; pinta() }
