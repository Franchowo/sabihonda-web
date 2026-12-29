// Sabihonda: reto diario familiar. Las cuentas y los puntos están en datos.js; todo vive en un repositorio privado de GitHub.
import { conectar, DEMO } from './datos.js?v=3';
import { tarjeta, instalar, activar, apagar, repasa, alCambiarMovil } from './movil.js?v=2';
import { nota, son, ambiente, ajusta } from './sonido.js?v=3';
import { clave, jornada as hoy, proxima, CAMBIO } from './jornada.js?v=1';
const SEG = 15, NCAT = 5, CATS = { historia: 'Historia', geografia: 'Geografía', ciencia: 'Ciencia', naturaleza: 'Naturaleza', cine: 'Cine y series', musica: 'Música', arte: 'Arte', literatura: 'Literatura', deportes: 'Deportes', cocina: 'Cocina', lengua: 'Lengua', inventos: 'Inventos', matematicas: 'Matemáticas', noticias: 'Noticias', cultura: 'Cultura' };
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
const montar = (banco, semilla) => {
  const r = azar(semilla), cs = CK.filter(c => banco[c] && lineas(banco[c]).length);
  return baraja(cs, r).slice(0, NCAT).map(c => { const l = lineas(banco[c]), p = l[Math.floor(r() * l.length)].split('|'); return { c, q: p[0], ok: p[1], ops: baraja(p.slice(1), r) } });
};

/* ---- preguntas del día ---- */
let dia = hoy(), reto = null, reserva = null, banco = 'cargando';
const aReto = (r, d) => {
  const qs = r.dia ? montar(r.dia, d) : [];
  // Sin banco del día se tira de la reserva, igual para todos.
  return qs.length == NCAT ? qs : r.reserva ? montar(r.reserva, d) : null;
};
const traeReto = async () => {
  const d = dia; reto = null; banco = 'cargando';
  try {
    const r = await api.preguntas(d);
    if (d != dia) return;
    reserva = r.reserva || reserva;
    reto = aReto({ ...r, reserva }, d); if (!reto) throw 0; banco = 'ok';
  } catch { if (d == dia) banco = 'sin' }
  refresca();
};

/* ---- temporadas de 21 días ---- */
const DIAS = 21;
let temps = [], seguro = false;
const finDe = t => mas(t.inicio, DIAS - 1);
const enMarcha = (l, d) => l.find(t => d >= t.inicio && d <= finDe(t));
const temporada = () => enMarcha(temps, dia);
// Un día se puede recuperar hasta el siguiente cambio de las 7:00; queda cerrado antes si ya ha jugado toda la familia.
const ayer = () => mas(dia, -1);
const cerrado = k => k < ayer() || (k < dia && Object.keys(pf).every(id => pts[id]?.[k]));
const pasada = () => temps.filter(t => cerrado(finDe(t))).at(-1);
const enCierre = () => temps.find(t => finDe(t) == ayer() && !cerrado(finDe(t)));
const repesca = () => alDia && !miDia(ayer()) && !!enMarcha(temps, ayer());
const podioDe = t => { const L = tabla(t.inicio, finDe(t)); return L.filter(x => x.p == L[0].p) };
const nTemp = t => temps.indexOf(t) + 1;
const nombres = l => new Intl.ListFormat('es').format(l.map(x => x.n));

/* ---- la familia ---- */
let api = null, yoId = null, email = '', pf = {}, pts = {}, alDia = false, baja = null, fallo = '', guardado = false;
const yo = () => pf[yoId];
const miDia = k => pts[yoId]?.[k] || S.hecho[yoId + '_' + k];
let repasado = false;
const guardaAviso = (h, s) => api.avisos(yoId, h, s);
const oir = () => {
  baja?.();
  baja = api.oir((ps, xs, fresco, ts) => {
    temps = ts.filter(t => /^\d{4}-\d\d-\d\d$/.test(t?.inicio)).sort((a, b) => a.inicio < b.inicio ? -1 : 1);
    pf = {}; pts = {};
    if (!repasado) { const p = ps.find(x => x.id == yoId); if (p) { repasado = true; repasa(Object.keys(p.av || {}), guardaAviso).catch(() => { }) } }
    for (const p of ps) pf[p.id] = { n: String(p.n || 'Sin nombre').slice(0, 16), a: num(p.a, 0, 8), s: num(p.s, 0, 8), g: num(p.g, 0, 5), c: num(p.c, 0, 5), f: num(p.f, 0, 8) };
    for (const x of xs) if (/^\d{4}-\d\d-\d\d$/.test(x.d)) (pts[x.u] ||= {})[x.d] = [num(x.v[0], 0, 1000), String(x.v[1] || '').replace(/[^01]/g, '').slice(0, 5), String(x.v[2] || ''), String(x.v[3] || '')];
    if (fresco) alDia = true;
    // Si una partida se quedó sin guardar por falta de red, se vuelve a intentar.
    for (const k in S.hecho) { const [u, d] = k.split('_'); if (u == yoId && !pts[u]?.[d] && guardado !== null) { guardado = null; subir(d, ...S.hecho[k]) } }
    if (alDia && !yo() && vista != 'perfil') { ficha = { n: '', a: Math.max(0, ANIMAL.findIndex((_, i) => !dueno(i))), s: 0, g: 0, c: 0, f: 0 }; return ir('perfil') }
    if (alDia && ['espera', 'cuenta', 'puerta'].includes(vista)) return entrarEnCasa();
    refresca();
  }, () => { fallo = 'No puedo leer los datos de la familia. Revisa la conexión y vuelve a entrar.'; refresca() });
};
const entrarEnCasa = () => {
  const p = S.play, v = location.hash.slice(1);
  if (p && !p.fin && p.u == yoId && !p.ens && (p.d == dia || p.d == ayer()) && !miDia(p.d)) {
    vista = p.giro ? 'giro' : 'juego'; pinta(1); if (p.giro) girar(); else if (p.dl && quedan() <= 0) responde(null); else if (p.dl) marcha();
  } else {
    // La primera vez que se abre tras acabar una temporada, sale el repaso.
    const t = pasada(); if (t && S.visto != t.inicio && repasoDe(yoId, t)) return verRepaso(yoId);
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
const coronas = T => { const G = {}, D = {}; for (const t of T) for (const k in t.d) (D[k] ||= []).push([t.id, t.d[k]]); for (const k in D) if (cerrado(k) && D[k].length > 1) { const m = Math.max(...D[k].map(x => x[1])); if (m) D[k].filter(x => x[1] == m).forEach(x => (G[x[0]] ||= []).push(k)) } return G };
const tabla = (de, a) => {
  const T = todos(), G = coronas(T), dentro = k => k >= de && k <= a;
  return T.map(t => { const ks = Object.keys(t.d).filter(dentro); return { ...t, ks: ks.length, p: ks.reduce((s, k) => s + t.d[k], 0), g2: (G[t.id] || []).filter(dentro).length } })
    .filter(t => t.ks).sort((x, y) => y.p - x.p || y.g2 - x.g2 || x.n.localeCompare(y.n));
};
const racha = d => { let k = d[dia] ? dia : mas(dia, -1), n = 0; while (d[k]) { n++; k = mas(k, -1) } return n };
const lunes = k => mas(k, -((aFecha(k).getDay() + 6) % 7));
const puesto = (L, i) => L.findIndex(x => x.p == L[i].p) + 1;

/* ---- piezas de pantalla ---- */
const sabi = (p, bote) => `<div class="sabi${bote ? ' bote' : ''}" role="img" aria-label="Sabi, la lechuza con sombrero" style="background-position:${p % 4 * 33.3333}% ${p > 3 ? 100 : 0}%"></div>`;
const icat = c => { const i = CK.indexOf(c); return `<span class="cat" style="background-position:${i % 5 * 25}% ${Math.floor(i / 5) * 50}%"></span>` };
const ANIMAL = ['Zorro', 'Gato', 'Perro', 'Conejo', 'Panda', 'León', 'Koala', 'Pingüino', 'Tortuga'];
const PARTES = { a: ['Animal', ANIMAL], s: ['Cabeza', ['Nada', 'Chistera', 'Gorro de lana', 'Boina', 'Sombrero de paja', 'Corona', 'Gorro de fiesta', 'Gorra', 'Lazo']], g: ['Cara', ['Nada', 'Gafas redondas', 'Gafas de sol', 'Monóculo', 'Antifaz', 'Bigote']], c: ['Cuello', ['Nada', 'Pajarita', 'Bufanda', 'Corbata', 'Medalla', 'Collar de flores']], f: ['Fondo', ['Amarillo', 'Coral', 'Turquesa', 'Morado', 'Verde', 'Azul', 'Rosa', 'Naranja', 'Noche']] };
const FONDO = ['#ffd964', '#ff9c92', '#7fd9d5', '#c3a0e6', '#a9dc83', '#86c5f2', '#ffb3d2', '#ffbd7a', '#5d64a8'];
const acc = i => `url(accesorios.webp) ${i % 6 * 20}% ${Math.floor(i / 6) * 50}%/600% 300%`;
// Quién tiene ya un animal; si están todos cogidos, se puede repetir.
const dueno = i => { const L = Object.entries(pf).filter(([id]) => id != yoId).map(([, p]) => p); return new Set(L.map(p => p.a)).size < ANIMAL.length ? L.find(p => p.a == i)?.n : null };
const ava = (p, k = '') => `<span class="av ${k}" role="img" aria-label="${ANIMAL[p.a]}" style="background:${[p.s && acc(p.s - 1), p.g && acc(p.g + 7), p.c && acc(p.c + 12), `url(animales.webp?v=2) ${p.a % 3 * 50}% ${Math.floor(p.a / 3) * 50}%/300% 300%`].filter(Boolean).join(',')} ${FONDO[p.f]}"></span>`;
const guia = (pose, tit, txt, bote) => `<div class="guia">${sabi(pose, bote)}<div class="masa globo" aria-live="polite">${tit ? `<h2>${tit}</h2>` : ''}<p>${txt}</p></div></div>`;
const SI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5L19 7"/></svg>', NO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const falta = () => { const a = new Date, m = Math.ceil((proxima(a) - a) / 6e4); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min` };
const filaR = (L, i) => { const t = L[i]; return `<li class="masa${t.id == yoId ? ' yo' : ''}"><span class="k">${puesto(L, i)}</span>${ava(t)}<span class="n">${esc(t.n)}<small>${[t.ks > 1 && t.ks + ' días', t.g2 && (t.g2 == 1 ? '1 corona' : t.g2 + ' coronas')].filter(Boolean).join(' · ')}</small></span><span class="p">${t.p}</span></li>` };
const diaTemp = () => { const t = temporada(), n = nDia(dia) - nDia(t.inicio) + 1; return `Temporada ${nTemp(t)}, día ${n} de ${DIAS}` + (n == DIAS ? '. ¡Hoy se decide!' : '') };
const az2 = a => a[nDia(dia) % a.length];

let vista = 'espera', tab = 'mes', ficha = null, parte = 'a', modo = 'nueva', aviso = '', reloj = null, relojes = [];
const V = {}, CASA = ['hoy', 'ranking', 'reglas'];
const error = () => `<p class="mal" id="mal" role="alert">${esc(fallo)}</p>`;

V.espera = () => `<div class="portada">${guia(2, 'Un momento…', 'Estoy buscando a tu familia en la rama.')}</div>`;
V.sinconf = () => `<div class="portada">${guia(5, 'Falta la llave', 'Quien administra el juego tiene que subir llave.json para abrir la puerta.')}</div>`;
V.nored = () => `<div class="portada">${guia(4, 'No llego al nido', esc(fallo))}</div><button class="masa b juego" data-recarga>Reintentar</button>`;
V.puerta = () => `<div class="portada">${guia(1, '¿Quién va?', 'Soy Sabi y guardo la puerta. Dime la contraseña de la familia y te dejo pasar.')}</div><form class="masa carta juego" data-f="puerta"><label>Contraseña familiar<input id="clave" type="password" autocomplete="off" required ></label>${error()}<button class="masa b gr">Entrar</button></form>${tarjeta(false)}`;
V.cuenta = () => { const n = modo == 'nueva'; return `<div class="portada">${guia(3, '¡Adelante!', n ? 'Crea tu cuenta y después eliges tu animal.' : 'Qué bien verte otra vez.')}</div><form class="masa carta juego" data-f="cuenta"><div class="tabs dos2"><button type="button" class="masa" data-modo="nueva" aria-pressed="${n}">Es mi primera vez</button><button type="button" class="masa" data-modo="vieja" aria-pressed="${!n}">Ya tengo cuenta</button></div>
  <label>Email<input id="email" type="email" autocomplete="email" required></label><label>${n ? 'Crea tu contraseña (mínimo 6 caracteres)' : 'Tu contraseña'}<input id="pass" type="password" autocomplete="${n ? 'new' : 'current'}-password" required minlength="6"></label>${error()}<button class="masa b gr">${n ? 'Crear cuenta' : 'Entrar'}</button>${n ? '<p class="nota">Tu email solo sirve para entrar. La familia ve tu nombre y tu animal.</p>' : '<button type="button" class="masa b sec" data-olvido>He olvidado mi contraseña</button>'}</form>` };
V.perfil = () => { const nuevo = !yo(); return `<form class="dos" data-f="perfil"><section class="masa carta espejo">${ava(ficha, 'xxl')}<label>Nombre en el ranking<input id="nombre" maxlength="16" autocomplete="off" required value="${esc(ficha.n)}"></label>${error()}<button class="masa b">${nuevo ? '¡Listo, a jugar!' : 'Guardar cambios'}</button>${nuevo ? '' : `<button type="button" class="masa b sec" data-v="hoy">Volver sin guardar</button>`}<p class="nota">Has entrado como ${esc(email)}. <button type="button" class="enlace" data-salir>Cerrar sesión</button></p></section>
  <section class="masa carta"><h2>${nuevo ? 'Elige tu animal' : 'Tu look'}</h2><div class="tabs cinco">${Object.entries(PARTES).map(([k, p]) => `<button type="button" class="masa" data-parte="${k}" aria-pressed="${k == parte}">${p[0]}</button>`).join('')}</div>
  <div class="ops-av">${PARTES[parte][1].map((t, i) => { const de = parte == 'a' && ficha.a != i && dueno(i); return `<button type="button" data-pon="${i}" aria-pressed="${ficha[parte] == i}" ${de ? 'disabled' : ''}>${ava({ ...ficha, [parte]: i })}<span>${de ? `De ${esc(de)}` : t}</span></button>` }).join('')}</div></section></form>` };

const maquina = (qs, girada) => `<div class="masa maquina"><div class="rodillos">${[0, 1, 2, 3, 4].map(i => `<div class="hueco"><div class="visor"><div class="tira">${qs ? (girada ? icat(qs[i].c) : '<span class="cat vacia"></span>' + [...Array(12 + i * 5)].map(() => icat(az(CK))).join('') + icat(qs[i].c)) : ''}</div></div><p>${qs ? CATS[qs[i].c] : '&nbsp;'}</p></div>`).join('')}</div></div>`;
V.hoy = () => {
  const p = yo(), v = miDia(dia), L = tabla(dia, dia), i = L.findIndex(x => x.id == yoId);
  let g, c;
  if (v) {
    const pos = i < 0 ? 1 : puesto(L, i), arriba = pos == 1 && L.length > 1, empate = L.filter(x => x.p == L[i]?.p).length > 1;
    g = guia(arriba ? 7 : 6, arriba ? (empate ? '¡Empate en cabeza!' : '¡Vas en cabeza!') : 'Reto hecho', `Vuelvo con cinco preguntas nuevas en <b class="falta">${falta()}</b>.`);
    c = `<div class="total"><b>${v[0]}</b>puntos hoy</div><div class="progreso">${[...v[1]].map(x => `<i class="masa ${x == '1' ? 'si' : 'no'}">${x == '1' ? SI : NO}</i>`).join('')}</div>${compartir()}`;
  } else if (alDia && !temporada()) {
    const F = Object.values(pf), ci = enCierre(), u = ci ? null : pasada(), G = u ? podioDe(u) : [], pocos = F.length < 2;
    g = ci ? guia(5, `La temporada ${nTemp(ci)} se cierra`, `Quien no jugó el último día aún puede recuperarlo. El repaso sale en <b class="falta">${falta()}</b> o en cuanto juguéis todos.`) : G.length ? guia(7, `¡${G.length > 1 ? 'Empate' : 'Corona'} para ${esc(nombres(G))}!`, `La temporada ${nTemp(u)} ha terminado con ${G[0].p} puntos en cabeza. ¿Vamos a por otra?`) : guia(1, `¡Hola, ${esc(p.n)}!`, pocos ? 'Esta es la sala de espera. Avisa a la familia para que vaya entrando.' : 'Esta es la sala de espera. Cuando estéis todos, dad la salida.');
    c = `${u ? `<button class="masa b" data-repaso="${yoId}">Ver el repaso de la temporada</button>` : ''}<h2>Sala de espera</h2><p>${F.length == 1 ? 'Ha entrado 1 persona' : `Han entrado ${F.length} personas`}.</p><div class="sala">${F.map(x => `<div>${ava(x)}<span>${esc(x.n)}</span></div>`).join('')}</div>
    ${seguro ? `<p><b>¿Ya estáis todos?</b> La temporada empieza ahora y acaba el ${LARGA(mas(dia, DIAS))} a las ${CAMBIO}:00. El primer día termina en <span class="falta">${falta()}</span>. No se puede parar.</p><button class="masa b gr" data-inicia>Sí, empezar</button><button class="masa b sec" data-espera>Esperar un poco más</button>` : `<button class="masa b gr" data-seguro ${pocos ? 'disabled' : ''}>Iniciar temporada</button><p class="nota">${pocos ? 'El botón se activa cuando hayáis entrado al menos dos.' : `Dura ${DIAS} días. Puede pulsarlo cualquiera, y quien llegue más tarde también podrá unirse.`}</p>`}<p class="mal" id="mal" role="alert"></p>`;
  } else if (banco == 'ok' && alDia) {
    g = guia(1, `¡Hola, ${esc(p.n)}!`, az2(['¿Qué categorías saldrán hoy? Dale a la máquina y lo vemos.', 'Tengo cinco preguntas en el sombrero. Tú pones la suerte.', 'La máquina está cargada. ¿Quién se llevará la corona?']));
    c = `<div><h2>El reto de hoy</h2><p class="nota">${diaTemp()}</p></div>${maquina()}<button class="masa b gr" data-jugar>¡Girar y jugar!</button><p class="nota" style="text-align:center">5 categorías, 15 segundos por pregunta y un solo intento. Cambia en <b class="falta">${falta()}</b>.</p>`;
  } else if (banco == 'sin') {
    g = guia(4, 'Me he quedado sin red', 'No he podido traer las preguntas de hoy.'); c = `<h2>Vuelve a intentarlo</h2><button class="masa b" data-otra>Reintentar</button>`;
  } else { g = guia(2, 'Un momento…', 'Estoy metiendo las preguntas de hoy en el sombrero.'); c = '<h2>Preparando el reto</h2>' }
  const d = pts[yoId] || {}, D = v ? { ...d, [dia]: v } : d, n = Object.keys(D).length;
  return `<div class="portada">${g}</div>${fallo ? error() : ''}<div class="dos"><div class="pila"><section class="masa carta">${c}</section>${repesca() ? `<section class="masa carta repesca"><h2>Repesca de ayer</h2><p>Se te pasó el reto del ${LARGA(ayer())}. Puedes jugarlo todavía durante <b class="falta">${falta()}</b>, con los mismos puntos.</p><button class="masa b" data-ayer>Jugar el de ayer</button><p class="mal" id="malayer" role="alert"></p></section>` : ''}</div>
  <section class="masa carta"><h2>Así va la familia hoy</h2>${L.length ? `<ol class="lista">${L.slice(0, 8).map((_, k) => filaR(L, k)).join('')}</ol>` : '<p>Nadie ha jugado todavía. La primera plaza está libre.</p>'}
  ${n ? `<div class="datos"><div class="masa"><b>${racha(D)}</b>días de racha</div><div class="masa"><b>${Math.max(...Object.values(D).map(x => x[0]))}</b>mejor día</div><div class="masa"><b>${(coronas(todos())[yoId] || []).length}</b>coronas</div></div>` : ''}</section></div>`;
};
const mensaje = () => { const v = miDia(dia); return `🦉 Sabihonda · ${aFecha(dia).toLocaleDateString('es', { day: 'numeric', month: 'long' })}\n${yo().n}: ${v[0]} puntos\n${[...v[1]].map(x => x == '1' ? '🟩' : '🟥').join('')}\n${DEMO ? '' : location.origin + location.pathname}` };
const compartir = () => `${guardado === false && !pts[yoId]?.[dia] ? '<p class="mal">No he podido guardar tu puntuación. <button class="enlace" data-reguarda>Reintentar</button></p>' : ''}<button class="masa b" data-copia>${aviso || 'Picar a la familia'}</button><textarea id="msj" readonly aria-label="Mensaje para el grupo" ${aviso == 'Cópialo de aquí abajo' ? '' : 'hidden'}>${esc(mensaje())}</textarea>`;

/* ---- la tragaperras ---- */
V.giro = () => `<div class="juego" style="display:grid;gap:18px"><div id="guia">${guia(5, '¡Que gire!', 'A ver qué categorías nos tocan…', 1)}</div><section class="masa carta">${maquina(P().qs)}<button class="masa b gr" data-empieza disabled>Girando…</button></section></div>`;
const girar = () => {
  relojes.forEach(clearTimeout); relojes = [];
  const T = (f, t) => relojes.push(setTimeout(() => vista == 'giro' && f(), t)), quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const hs = [...document.querySelectorAll('.hueco')], dur = i => quieto ? 0 : 1500 + i * 650, ini = 800;
  T(() => hs.forEach((h, i) => { const t = h.querySelector('.tira'), n = t.children.length; t.style.transition = `transform ${dur(i)}ms cubic-bezier(.2,.55,.25,1.02)`; t.style.transform = `translateY(${-(n - 1) / n * 100}%)` }), ini);
  for (let t = 0; !quieto && t < dur(4) - 300; t += 110) T(son.tic, ini + t);
  hs.forEach((h, i) => T(() => { h.classList.add('ya'); nota(420 + i * 90, 0, .14) }, ini + dur(i)));
  T(() => { son.ok(); $('#guia').innerHTML = guia(3, '¡Ya están!', 'Cinco categorías, cinco preguntas. Piensa rápido.', 1); const b = $('[data-empieza]'); b.disabled = false; b.textContent = 'Empezar'; b.focus({ preventScroll: true }) }, ini + dur(4) + 250);
};

/* ---- partida ---- */
const P = () => S.play;
const progreso = () => `<div class="progreso" aria-label="Pregunta ${P().i + 1} de ${NCAT}">${P().qs.map((_, k) => { const r = P().r[k]; return `<i class="masa ${r ? (r.ok ? 'si' : 'no') : k == P().i ? 'ya' : ''}">${r ? (r.ok ? SI : NO) : ''}</i>` }).join('')}</div>`;
const quedan = () => Math.max(0, (P().dl - Date.now()) / 1000);
V.juego = () => {
  const { i, qs, r, dl } = P(), q = qs[i], h = r[i];
  if (!dl && !h) return `<div class="juego" style="display:grid;gap:18px">${progreso()}${guia(i == NCAT - 1 ? 5 : i ? 0 : 1, '', ['Primera categoría. El reloj no corre hasta que abras la pregunta.', 'Vamos con la segunda. Respira hondo.', 'Mitad del camino. ¿Cómo va ese pico?', 'Cuarta. Ya casi estamos.', '¡La última! Aquí se deciden las coronas.'][i], 1)}
  <section class="masa carta catg">${icat(q.c)}<p class="nota">Categoría ${i + 1} de ${NCAT}</p><h2>${CATS[q.c]}</h2><button class="masa b gr" data-abrir>Ver la pregunta</button></section></div>`;
  const s = h ? h.s : quedan(), n = Math.ceil(s);
  const g = !h ? guia(2, '', CATS[q.c] + '. Tú puedes.') : h.ok ? guia(3, az(['¡Correcto!', '¡Eso es!', '¡Bravo!']), `Sumas <b>${h.p} puntos</b>: 100 por acertar y ${h.p - 100} por rapidez.`, 1)
    : guia(4, h.e == null ? '¡Se acabó el tiempo!' : 'Casi…', `La respuesta era <b>${esc(q.ok)}</b>.`);
  return `<div class="juego" style="display:grid;gap:16px">${progreso()}<div id="guia">${g}</div><section class="masa carta">
  <div class="reloj${n <= 5 ? ' prisa' : ''}"><b id="seg">${n}</b><div class="bolas" aria-hidden="true">${[...Array(SEG)].map((_, k) => `<i class="masa${k >= n ? ' f' : ''}"></i>`).join('')}</div></div>
  <h2 class="preg">${esc(q.q)}</h2><div class="ops">${q.ops.map((o, k) => `<button class="masa op ${h ? (o == q.ok ? 'si' : k == h.e ? 'no' : 'nada') : ''}" data-op="${k}" ${h ? 'disabled' : ''}><span>${k + 1}</span><span>${esc(o)}</span>${h && o == q.ok ? '<em>Correcta</em>' : h && k == h.e ? '<em>Tu respuesta</em>' : ''}</button>`).join('')}</div>
  ${h ? `<button class="masa b" data-sig>${i < NCAT - 1 ? 'Siguiente categoría' : 'Ver mi resultado'}</button>` : ''}</section></div>`;
};
const jugarAyer = async b => {
  const d = ayer(); b.disabled = true; b.textContent = 'Preparando…';
  try { const qs = aReto(await api.preguntas(d), d); if (!qs) throw 0; if (d == ayer() && repesca()) return empezar(d, qs); refresca() }
  catch { refresca(); const m = $('#malayer'); if (m) m.textContent = 'No he podido traer las preguntas de ayer. Inténtalo otra vez.' }
};
const empezar = (d = dia, qs = reto) => {
  if (miDia(d) || !qs || !alDia || !enMarcha(temps, d)) return;
  S.play = { u: yoId, d, giro: true, i: 0, dl: null, r: [], qs }; guarda(); ir('giro'); girar();
};
const abrir = () => { if (P().dl) return; P().dl = Date.now() + SEG * 1000; guarda(); son.abre(); pinta(); marcha() };
const marcha = () => {
  clearInterval(reloj); let ult = Math.ceil(quedan());
  reloj = setInterval(() => {
    if (vista != 'juego' || !P()?.dl) return clearInterval(reloj);
    const n = Math.ceil(quedan()); if (n == ult) return; ult = n;
    if (!n) return responde(null);
    const s = $('#seg'); if (!s) return; s.textContent = n;
    document.querySelectorAll('.bolas i').forEach((b, k) => b.classList.toggle('f', k >= n));
    if (n == 5) { $('.reloj').classList.add('prisa'); $('#guia').innerHTML = guia(5, '¡Deprisa!', 'Quedan cinco segundos.', 1) }
  }, 100);
};
const responde = k => {
  const p = P(); if (!p?.dl || p.r[p.i]) return; clearInterval(reloj);
  const s = quedan(), q = p.qs[p.i]; if (s <= 0) k = null;
  const ok = k != null && q.ops[k] == q.ok;
  p.r[p.i] = { ok, e: k, s, p: ok ? 100 + Math.round(80 * Math.min(1, s / SEG)) : 0 }; p.dl = null; guarda(); son[ok ? 'ok' : 'no'](); pinta(); $('[data-sig]')?.focus({ preventScroll: true });
};
const siguiente = () => {
  const p = P(); if (!p.r[p.i]) return;
  if (p.i < NCAT - 1) { p.i++; guarda(); return pinta(1) }
  const pleno = p.r.every(x => x.ok), tot = p.r.reduce((t, x) => t + x.p, 0) + (pleno ? 100 : 0);
  p.fin = { tot, pleno };
  if (!miDia(p.d)) { const m = p.r.map(x => +x.ok).join(''); const v = [tot, m, p.qs.map(q => q.c).join(), p.r.map(x => x.p).join()]; S.hecho = Object.fromEntries(Object.entries({ ...S.hecho, [yoId + '_' + p.d]: v }).slice(-6)); if (p.d != dia) tab = 'mes'; guardado = null; subir(p.d, ...v) }
  guarda(); son.fin(); ir('final');
};
V.final = () => {
  const p = P(), { tot, pleno } = p.fin, n = p.r.filter(x => x.ok).length, L = tabla(p.d, p.d), i = L.findIndex(x => x.id == yoId);
  const t = pleno ? ['¡Pleno!', 'Cinco de cinco. Me quito el sombrero.'] : n >= 3 ? ['¡Muy bien!', `${n} aciertos de 5. Eso es tener cabeza.`] : n ? ['Bien jugado', `${n} de 5. Mañana hay revancha.`] : ['Uy, qué día', 'Hoy no ha salido ninguna. Mañana hay cinco nuevas.'];
  return `<div class="portada">${guia(pleno ? 7 : n >= 3 ? 3 : n ? 1 : 4, t[0], t[1] + (L.length > 1 && i >= 0 ? ` ${p.d == dia ? 'Vas' : 'En el reto de ayer vas'} en el puesto <b>${puesto(L, i)}</b> de ${L.length}.` : ''), 1)}</div>
  <div class="dos"><section class="masa carta"><div class="total"><b>${tot}</b>puntos</div>${pleno ? '<p style="text-align:center">Incluye 100 puntos extra por el pleno.</p>' : ''}${p.d == dia ? compartir() : ''}<button class="masa b sec" data-v="ranking">Ver el ranking</button></section>
  <section class="masa carta"><h2>Tus respuestas</h2><ul class="lista">${p.qs.map((q, k) => `<li class="masa">${icat(q.c)}<span class="n">${esc(q.ok)}<small>${esc(q.q)}</small></span><span class="p" style="color:${p.r[k].ok ? '#3d7d22' : '#c0342d'}">${p.r[k].ok ? '+' + p.r[k].p : 'Fallo'}</span></li>`).join('')}</ul></section></div>`;
};

V.ranking = () => {
  const T = temporada() || enCierre() || pasada(), viva = !!temporada(), R = { hoy: ['Hoy', dia, dia], sem: ['Semana', lunes(dia), dia], mes: ['Temporada', T ? T.inicio : '9', T ? finDe(T) : '9'], todo: ['Siempre', '0', dia] };
  const L = tabla(R[tab][1], R[tab][2]), lid = L[0];
  const u = pasada(), G = u ? podioDe(u) : [], qd = viva ? nDia(finDe(T)) - nDia(dia) : 0;
  const podio = L.length > 1 ? `<div class="podio">${[1, 0, 2].map(k => { const t = L[k]; return t ? `<div>${ava(t, k ? '' : 'g')}<div class="masa esc" style="--c:${['#ffc52e', '#d9d3e6', '#f0a56b'][k]};--s:${['#d18f0c', '#a79dbb', '#b9713a'][k]};min-height:${[122, 92, 74][k]}px">${puesto(L, k)}.º<small>${esc(t.n)}</small>${t.p}</div></div>` : '<div></div>' }).join('')}</div>` : '';
  const txt = !L.length ? 'Aquí aparecerá quien juegue. ¡Estrena el podio!' : L.length == 1 ? 'De momento hay una sola lechuza en la rama. Falta la familia.' : lid.id == yoId ? 'Mandas tú. No te duermas en la rama.' : `Manda ${esc(lid.n)}${L.some(x => x.id == yoId) ? `. Te faltan ${lid.p - L.find(x => x.id == yoId).p} puntos para alcanzar la cabeza.` : '.'}`;
  return `<div class="portada">${guia(L.length > 1 && lid.id == yoId ? 7 : 0, 'Ranking familiar', txt)}</div><div class="dos"><section class="masa carta"><div class="tabs">${Object.entries(R).map(([k, r]) => `<button class="masa" data-tab="${k}" aria-pressed="${k == tab}">${r[0]}</button>`).join('')}</div>
  ${tab == 'mes' ? `<p class="nota">${viva ? `${diaTemp()}.${qd ? ` ${qd == 1 ? 'Queda 1 día' : `Quedan ${qd} días`} para coronar a quien gane.` : ''}`.replace('!.', '!') : T && T == enCierre() ? `La temporada ${nTemp(T)} se cierra en ${falta()}. Hasta entonces se puede recuperar el último día.` : T ? `La temporada ${nTemp(T)} acabó el ${LARGA(finDe(T))}. Podéis empezar otra desde Hoy.` : 'La temporada aún no ha empezado. Se inicia desde Hoy, cuando estéis todos.'}</p>` : ''}${podio}<ol class="lista">${L.map((_, i) => filaR(L, i)).join('') || '<li class="masa">Sin partidas todavía</li>'}</ol></section>
  <div style="display:grid;gap:18px">${G.length ? `<section class="masa carta" style="--c:#ffe08a;--s:#d9a52c">${G.map(x => `<div class="fila">${ava(x, 'campeon')}<div style="flex:1"><h3 style="font-size:22px">${esc(x.n)}</h3><p>${G.length > 1 ? 'Empató en cabeza de' : 'Ganó'} la temporada ${nTemp(u)} con ${x.p} puntos.</p></div></div>`).join('')}<button class="masa b sec" data-repaso="${yoId}">Ver el repaso</button></section>` : ''}
  <section class="masa carta"><h2>Sala de coronas</h2><p>Una por cada día ganado. Se entregan cuando habéis jugado todos o al acabar la repesca.</p><ul class="lista">${todos().map(t => ({ ...t, k: (coronas(todos())[t.id] || []).length })).sort((a, b) => b.k - a.k).map(t => `<li class="masa${t.id == yoId ? ' yo' : ''}">${ava(t)}<span class="n">${esc(t.n)}</span><span class="p">${t.k}</span></li>`).join('')}</ul></section></div></div>`;
};

/* ---- repaso de fin de temporada ---- */
let deQuien = null;
const verRepaso = id => { const t = pasada(); if (!t) return ir('hoy'); deQuien = id; if (id == yoId) { if (S.visto != t.inicio) { const r = repasoDe(id, t); r && (r.pos == 1 && r.L.length > 1 ? son.corona : son.fin)() } S.visto = t.inicio; guarda() } ir('repaso') };
const repasoDe = (id, t) => {
  const dias = Object.entries(pts[id] || {}).filter(([k]) => k >= t.inicio && k <= finDe(t)).sort(([a], [b]) => a < b ? -1 : 1);
  if (!dias.length) return null;
  const C = {}; let bien = 0, total = 0, seg = 0, conSeg = 0, rapida = 99, tira = 0, larga = 0, ayer = '';
  for (const [k, [, m, cs, ps]] of dias) {
    tira = ayer && mas(ayer, 1) == k ? tira + 1 : 1; larga = Math.max(larga, tira); ayer = k;
    const c = cs.split(','), p = ps.split(',');
    [...m].forEach((x, i) => {
      total++; if (x == '1') bien++; const g = num(p[i], 0, 180);
      if (x == '1' && g >= 100) { const s = SEG - (g - 100) / 80 * SEG; seg += s; conSeg++; rapida = Math.min(rapida, s) }
      if (CATS[c[i]]) { const q = C[c[i]] ||= { c: c[i], n: 0, ok: 0, p: 0 }; q.n++; q.ok += +x; q.p += g }
    });
  }
  const orden = (a, b) => b.ok / b.n - a.ok / a.n || b.p / b.n - a.p / a.n || b.n - a.n, cats = Object.values(C).sort(orden);
  // Una sola pregunta dice poco: si hay bastantes categorías con dos o más, se elige entre esas.
  const serias = cats.filter(x => x.n > 1), E = serias.length > 1 ? serias : cats;
  const mejor = dias.reduce((a, b) => b[1][0] > a[1][0] ? b : a), L = tabla(t.inicio, finDe(t)), i = L.findIndex(x => x.id == id);
  return { L, i, pos: puesto(L, i), p: L[i].p, dias: dias.length, bien, total, media: conSeg ? seg / conSeg : null, rapida, larga, plenos: dias.filter(x => x[1][1] == '11111').length, coronas: L[i].g2, mejor, cats, top: E[0], peor: E.length > 1 ? E.at(-1) : null };
};
const dec = x => x.toLocaleString('es', { maximumFractionDigits: 1 });
const acierto = c => `${c.ok} de ${c.n} ${c.n == 1 ? 'acertada' : 'acertadas'}`;
V.repaso = () => {
  const t = pasada(), id = pf[deQuien] ? deQuien : yoId, mio = id == yoId, x = pf[id], r = t && repasoDe(id, t);
  const gente = t ? tabla(t.inicio, finDe(t)) : [];
  const chips = gente.length > 1 ? `<div class="sala">${gente.map(g => `<button class="chip" data-repaso="${g.id}" aria-pressed="${g.id == id}">${ava(g)}<span>${esc(g.n)}</span></button>`).join('')}</div>` : '';
  if (!r) return `<div class="portada">${guia(0, 'Sin partidas', `${mio ? 'No jugaste' : esc(x.n) + ' no jugó'} en esa temporada.`)}</div><section class="masa carta juego">${chips}<button class="masa b" data-v="hoy">Volver</button></section>`;
  const gana = r.pos == 1 && r.L.length > 1, cerca = r.L.filter(g => g.id != id).sort((a, b) => Math.abs(a.p - r.p) - Math.abs(b.p - r.p))[0];
  const txt = `${LARGA(t.inicio)} – ${LARGA(finDe(t))}. ` + (gana ? `${mio ? 'Te llevas' : 'Se lleva'} la corona de la temporada.` : `${mio ? 'Has quedado' : 'Ha quedado'} en el puesto ${r.pos} de ${r.L.length}.`);
  const dato = (v, n) => `<div class="masa"><b>${v}</b>${n}</div>`;
  const cat = (c, tit, bien) => `<div class="masa fila destaca ${bien ? 'si' : 'no'}">${icat(c.c)}<div><p class="nota">${tit}</p><h3>${CATS[c.c]}</h3><p>${acierto(c)}</p></div></div>`;
  return `<div class="portada">${guia(gana ? 7 : 3, mio ? `Tu temporada ${nTemp(t)}` : `La temporada de ${esc(x.n)}`, txt)}</div><div class="dos"><section class="masa carta">
  <div class="total">${ava(x, gana ? 'campeon' : '')}<b>${r.p}</b>puntos, ${r.pos}.º de ${r.L.length}</div>
  ${r.top ? cat(r.top, 'Mejor categoría', 1) : ''}${r.peor ? cat(r.peor, 'Categoría por mejorar', 0) : ''}
  <div class="datos">${dato(Math.round(r.bien / r.total * 100) + ' %', `aciertos (${r.bien} de ${r.total})`)}${dato(`${r.dias}/${DIAS}`, 'días jugados')}${dato(Math.round(r.p / r.dias), 'puntos por día')}${dato(r.larga, 'mejor racha')}${dato(r.plenos, r.plenos == 1 ? 'pleno de 5' : 'plenos de 5')}${dato(r.coronas, r.coronas == 1 ? 'corona diaria' : 'coronas diarias')}${dato(r.mejor[1][0], `mejor día, ${aFecha(r.mejor[0]).toLocaleDateString('es', { day: 'numeric', month: 'short' })}`)}${r.media == null ? '' : dato(dec(r.media) + ' s', 'de media al acertar') + dato(dec(r.rapida) + ' s', 'acierto más rápido')}</div>
  ${cerca ? `<p>${mio ? 'Tu rival más cercano fue' : 'Su rival más cercano fue'} <b>${esc(cerca.n)}</b>, ${cerca.p == r.p ? 'con los mismos puntos' : `a ${Math.abs(cerca.p - r.p)} puntos`}.</p>` : ''}</section>
  <div style="display:grid;gap:18px"><section class="masa carta"><h2>Ranking final</h2><ol class="lista">${r.L.map((_, k) => filaR(r.L, k)).join('')}</ol>${chips ? `<p class="nota">Pulsa una persona para ver su repaso.</p>${chips}` : ''}</section>
  <section class="masa carta"><h2>Categoría a categoría</h2><ul class="barras">${r.cats.map(c => `<li>${icat(c.c)}<div><span>${CATS[c.c]}</span><small>${acierto(c)}</small><i><u style="width:${c.ok / c.n * 100}%"></u></i></div></li>`).join('')}</ul></section>
  <button class="masa b" data-v="hoy">${temporada() ? 'Volver al juego' : 'Ir a la sala de espera'}</button></div></div>`;
};

V.reglas = () => `<div class="portada">${guia(1, 'Yo te lo explico', 'Es fácil: cinco preguntas al día, las mismas para toda la familia.')}</div><div class="dos">
<section class="masa carta"><h2>El reto diario</h2><ol class="pasos"><li>La máquina saca cinco categorías de quince posibles, con una pregunta nueva en cada una. Se recarga cada día a las ${CAMBIO}:00, así que la madrugada cuenta para el día anterior.</li><li>Tienes 15 segundos y tres opciones. Solo una es correcta.</li><li>¿Se te ha pasado un día? Puedes jugarlo al día siguiente, hasta las ${CAMBIO}:00. Más atrás ya no.</li><li>Hay un intento por reto. Si cierras el juego con una pregunta abierta, el reloj sigue corriendo.</li></ol>
<h2>La familia</h2><p>Cada persona entra desde su dispositivo con su email y su contraseña. La contraseña familiar solo se pide una vez en cada dispositivo.</p><p>Pulsa tu animal, arriba a la derecha, para cambiarle el sombrero, las gafas o lo que lleve al cuello.</p></section>
<section class="masa carta"><h2>Los puntos</h2><ul class="lista"><li class="masa"><span class="n">Acierto</span><span class="p">100</span></li><li class="masa"><span class="n">Rapidez<small>Baja cada segundo que tardas</small></span><span class="p">hasta 80</span></li><li class="masa"><span class="n">Pleno<small>Las cinco correctas</small></span><span class="p">100</span></li><li class="masa yo"><span class="n">Máximo en un día</span><span class="p">1000</span></li></ul>
<h2>Las coronas</h2><p>Quien suma más en el día gana una corona, si han jugado al menos dos. </p><h2>La temporada</h2><p>Cuando estéis todos dentro, cualquiera pulsa «Iniciar temporada». Dura 21 días y la gana quien suma más puntos. Al acabar, cada persona recibe su repaso y podéis empezar otra.</p></section></div>`;

const hoyBase = V.hoy; V.hoy = () => hoyBase() + tarjeta(true);
const reglasBase = V.reglas; V.reglas = () => reglasBase() + `<section class="masa carta movil"><h2>Sonido</h2><p>En los menús suena música alegre. Mientras respondes, solo una melodía suave.</p><div class="tabs dos2">${[['sinMusica', 'Música'], ['sinEfectos', 'Efectos']].map(([k, t]) => `<button class="masa" data-sonido="${k}" aria-pressed="${!S.mudo && !S[k]}">${t}: ${!S.mudo && !S[k] ? 'sí' : 'no'}</button>`).join('')}</div></section>` + tarjeta(true, true);
/* ---- pintar y navegar ---- */
const pinta = sube => {
  ambiente(vista == 'juego' ? 'juego' : 'casa'); // Mientras se responde, solo la melodía suave.
  const cas = CASA.includes(vista) || vista == 'final' || vista == 'repaso';
  app.innerHTML = V[vista]();
  $('#marco').classList.toggle('jugando', !cas);
  document.querySelectorAll('nav button').forEach(b => b.dataset.v == vista ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  $('#yo').hidden = !cas; $('#yo').innerHTML = cas ? ava(yo()) : '';
  $('#son').innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="#3a2140" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v4h4l5 4V6L8 10z" fill="#3a2140"/><path d="${S.mudo ? 'M17 9l5 6M22 9l-5 6' : 'M17 9q2 3 0 6M20 6q4 6 0 12'}"/></svg>`;
  $('#son').setAttribute('aria-label', S.mudo ? 'Activar sonido' : 'Quitar sonido');
  if (sube) scrollTo(0, 0);
};
const ir = v => { vista = v; aviso = ''; if (CASA.includes(v) && location.hash != '#' + v) history.replaceState(null, '', '#' + v); pinta(1) };
// Lo que llega de la red solo repinta las pantallas de consulta, nunca una partida ni un formulario.
const refresca = () => { if ((CASA.includes(vista) || vista == 'final' || vista == 'repaso') && yo()) pinta() };
const MAL = { animal: 'Alguien de la familia acaba de elegir ese animal. Escoge otro.', existe: 'Ese email ya tiene cuenta. Pulsa «Ya tengo cuenta».', nocoincide: 'El email o la contraseña no coinciden.', llave: 'La llave del juego ha caducado. Avisa a quien lo administra.', red: 'No hay conexión. Inténtalo otra vez.' };
alCambiarMovil(() => { if (vista == 'puerta') { const c = $('#clave'), v = c?.value, act = document.activeElement == c; pinta(); if (v) $('#clave').value = v; if (act) $('#clave').focus() } else refresca() });
const di = t => { fallo = t; const m = $('#mal'); if (m) m.textContent = t };

document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (!d.op && !('abrir' in d) && b.id != 'son') son.plof();
  if (d.sonido) { const k = d.sonido; if (S.mudo) { S.mudo = false; S[k] = false } else S[k] = !S[k]; guarda(); sonido(); pinta(); return $(`[data-sonido=${k}]`).focus({ preventScroll: true }) }
  if (b.id == 'son') { S.mudo = !S.mudo; guarda(); sonido(); if (vista == 'reglas') pinta(); b.innerHTML = b.innerHTML.replace(/<path d="M17[^>]*>(<\/path>)?/, `<path d="${S.mudo ? 'M17 9l5 6M22 9l-5 6' : 'M17 9q2 3 0 6M20 6q4 6 0 12'}"/>`); b.setAttribute('aria-label', S.mudo ? 'Activar sonido' : 'Quitar sonido'); return }
  if (b.id == 'yo') { ficha = { ...yo() }; parte = 's'; fallo = ''; return ir('perfil') }
  if (d.parte) { parte = d.parte; ficha.n = $('#nombre').value; return pinta() }
  if (d.pon) { ficha[parte] = +d.pon; ficha.n = $('#nombre').value; const y = scrollY; pinta(); scrollTo(0, y); return $(`[data-pon="${d.pon}"]`).focus({ preventScroll: true }) }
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
  if ('empieza' in d) { P().giro = false; guarda(); return ir('juego') }
  if ('abrir' in d) return abrir(); if (d.op) return responde(+d.op); if ('sig' in d) return siguiente();
  if ('copia' in d) { const t = $('#msj').value; try { await navigator.clipboard.writeText(t); aviso = '¡Copiado! Pégalo en el grupo' } catch { aviso = 'Cópialo de aquí abajo' } pinta(); if (!$('#msj').hidden) $('#msj').select() }
});
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target.dataset.f, b = e.target.querySelector('button.b'); if (b.disabled) return; b.disabled = true; di('');
  try {
    if (f == 'puerta') {
      const c = $('#clave').value.trim();
      if (!await api.puerta(c)) return di('Esa no es. Pregunta en casa y prueba otra vez.');
      ir('cuenta');
    } else if (f == 'cuenta') await api[modo == 'nueva' ? 'registrar' : 'entrar']($('#email').value.trim(), $('#pass').value);
    else { const { a, s, g, c, f: fo } = ficha, n = $('#nombre').value.trim(); if (!n) return; const p = { n, a, s, g, c, f: fo }; await api.perfil(yoId, p, ANIMAL.length); pf[yoId] = p; ir('hoy') }
  } catch (x) {
    if (x?.code == 'animal') { ficha.n = $('#nombre').value; parte = 'a'; fallo = MAL.animal; const l = ANIMAL.findIndex((_, i) => !dueno(i)); if (dueno(ficha.a)) ficha.a = yo()?.a ?? Math.max(0, l); return pinta(1) }
    di(MAL[x?.code] || 'Algo ha fallado. Revisa la conexión y prueba otra vez.') } finally { b.disabled = false }
});
document.addEventListener('keydown', e => { if (vista == 'juego' && /^[123]$/.test(e.key) && P()?.dl) responde(e.key - 1) });
addEventListener('hashchange', () => { const v = location.hash.slice(1); if (CASA.includes(vista) && CASA.includes(v) && v != vista) ir(v) });
setInterval(() => { document.querySelectorAll('.falta').forEach(f => f.textContent = falta()); if (hoy() != dia) { dia = hoy(); if (api && yoId) traeReto(); refresca() } }, 5000);

pinta();
try { api = await conectar(); api.alCambiar(alUsuario) } catch (x) { fallo = MAL.red; vista = x?.code == 'sinllave' ? 'sinconf' : 'nored'; pinta() }
