// Cuentas, perfiles, puntos y preguntas, guardados en el repositorio privado de GitHub.
// En local, «?demo» usa un almacén simulado en este navegador con la misma lógica de cuentas.
import { REPO } from './config.js?v=2';
import { b64, deB64, clave, descifrar, huella } from './cripto.js';
export const DEMO = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && location.search.includes('demo');
const API = 'https://api.github.com', espera = t => new Promise(r => setTimeout(r, t)), falla = c => { throw { code: c } };

/* la clave derivada se queda en este dispositivo sin poder extraerse */
const caja = (modo, f) => new Promise((ok, mal) => { const o = indexedDB.open('sabihonda', 1); o.onupgradeneeded = () => o.result.createObjectStore('k'); o.onerror = mal; o.onsuccess = () => { const r = f(o.result.transaction('k', modo).objectStore('k')); r.onsuccess = () => ok(r.result); r.onerror = mal } });
const recuerda = k => caja('readwrite', s => s.put(k, 'familia')).catch(() => { }), recordada = () => caja('readonly', s => s.get('familia')).catch(() => null);

const github = () => {
  let token = null;
  const pide = async (ruta, o = {}) => {
    let r; try { r = await fetch(API + ruta, { ...o, cache: 'no-store', headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' } }) } catch { falla('red') }
    if (r.status == 401 || r.status == 403) falla('llave'); if (r.status == 409 || r.status == 422) falla('choque'); if (!r.ok) falla('red'); return r.json();
  };
  const llave = async () => { const r = await fetch('llave.json', { cache: 'no-store' }); if (r.status == 404) falla('sinllave'); if (!r.ok) falla('red'); return r.json() };
  const lee = async cuerpo => { const j = await pide('/graphql', { method: 'POST', body: JSON.stringify({ query: `query($o:String!,$n:String!){repository(owner:$o,name:$n){${cuerpo}}}`, variables: { o: REPO.dueno, n: REPO.nombre } }) }); if (!j.data?.repository) falla('llave'); return j.data.repository };
  return {
    abrir: async contrasena => {
      const l = await llave(), k = contrasena ? await clave(contrasena, deB64(l.sal), l.vueltas) : await recordada();
      if (!k) return false;
      try { token = await descifrar(l, k) } catch { return false }
      if (contrasena) await recuerda(k); return true;
    },
    // Todas las fichas en una sola petición; cada una con su versión (oid).
    todo: async () => { const r = await lee(`object(expression:"${REPO.rama}:jugadores"){... on Tree{entries{name object{... on Blob{oid text}}}}} temp:object(expression:"${REPO.rama}:temporadas.json"){... on Blob{oid text}} chat:object(expression:"${REPO.rama}:chat.json"){... on Blob{oid text}}`), F = {}; for (const e of r.object?.entries || []) if (/^[a-f0-9]{20}\.json$/.test(e.name)) try { F[e.name.slice(0, 20)] = { oid: e.object.oid, x: JSON.parse(e.object.text) } } catch { } const una = b => { if (!b) return null; try { return { oid: b.oid, x: JSON.parse(b.text) } } catch { return { oid: b.oid, x: null } } }; return { F, T: una(r.temp), C: una(r.chat) } },
    guarda: (ruta, x, oid, nota = 'Ficha de juego') => pide(`/repos/${REPO.dueno}/${REPO.nombre}/contents/${ruta}`, { method: 'PUT', body: JSON.stringify({ message: nota, branch: REPO.rama, content: b64(new TextEncoder().encode(JSON.stringify(x))), ...(oid && { sha: oid }) }) }),
    preguntas: async d => { const b = a => `object(expression:"${REPO.rama}:preguntas/${a}.json"){... on Blob{text}}`, r = await lee(`dia:${b(d)}`), j = t => { try { const x = JSON.parse(t.text); return { cats: x.cats, mas: x.mas || {} } } catch { return null } }; return { dia: j(r.dia) } },
  };
};
const simulado = () => {
  const L = () => JSON.parse(localStorage.demo || '{}');
  return {
    abrir: async c => { if (c) { if (c !== 'familia-demo') return false; localStorage.demoLlave = 1 } return !!localStorage.demoLlave },
    todo: async () => { const { 'temporadas.json': T = null, 'chat.json': C = null, ...l } = L(), F = {}; for (const k in l) F[k.slice(10, -5)] = l[k]; return { F, T, C } },
    guarda: async (id, x, oid) => { const l = L(); if ((l[id]?.oid || undefined) !== oid) falla('choque'); l[id] = { oid: String(Math.random()), x }; localStorage.demo = JSON.stringify(l) },
    preguntas: async () => { const c = {}; for (const k of ['historia', 'cocina', 'matematicas', 'noticias', 'cultura', 'lengua', 'cine']) c[k] = ['A', 'B'].map(l => `Pregunta de ejemplo ${l} de ${k}|Correcta|Incorrecta 1|Incorrecta 2`); return { dia: { cats: c, mas: Object.fromEntries(Object.values(c).flat().map(l => [l.split('|')[0], 'Esta es una explicación de ejemplo, con un dato curioso para recordarla mejor.'])) } } },
  };
};

export const conectar = async () => {
  const A = DEMO ? simulado() : github();
  let cb, mal, mio = null, ult = '', aviso = null, suena = false;
  const fichas = async () => (await A.todo()).F;
  const idDe = async e => Array.from(deB64(await huella(e.toLowerCase(), 'sabihonda/email', 100000)).slice(0, 10), x => x.toString(16).padStart(2, '0')).join('');
  const sesion = s => { if (s) localStorage.sabiSesion = JSON.stringify(s); else delete localStorage.sabiSesion; aviso(s) };
  // Relee la ficha, aplica el cambio y reintenta si otra persona ha guardado a la vez.
  const reintenta = async (ruta, saca, f, nota) => { for (let i = 0; ; i++) { const v = saca(await A.todo()), x = f(v?.x); if (!x) return mira(); try { await A.guarda(ruta, x, v?.oid, typeof nota == 'function' ? nota(x) : nota); return mira() } catch (e) { if (e.code != 'choque' || i > 5) throw e; await espera(300 + Math.random() * 900 * (i + 1)) } } };
  const cambia = (id, f) => reintenta(`jugadores/${id}.json`, t => t.F[id], f);
  const mira = async () => { if (!cb) return; try { const { F, T, C } = await A.todo(), t = JSON.stringify([F, T, C]); if (t == ult || !cb) return; ult = t; const ps = [], xs = []; for (const id in F) { const x = F[id].x; if (!x.n) continue; ps.push({ ...x, id }); for (const d in x.d || {}) xs.push({ u: id, d, v: x.d[d] || [] }) } cb(ps, xs, true, T?.x?.lista || [], C?.x) } catch (e) { if (!ult) mal?.(e) } };
  // Con el chat abierto se pregunta más a menudo.
  let cada = 45000, toca = 0; setInterval(() => { if (!document.hidden && Date.now() >= toca) { toca = Date.now() + cada; mira() } }, 2000); document.addEventListener('visibilitychange', () => document.hidden || mira());
  const api = {
    abierta: await A.abrir().catch(e => { if (e.code == 'sinllave') throw e; return false }),
    puerta: async c => api.abierta = await A.abrir(c),
    alCambiar: f => { aviso = f; let s = null; try { s = JSON.parse(localStorage.sabiSesion) } catch { } f(api.abierta ? s : null) },
    registrar: async (email, pass) => {
      const id = await idDe(email), sal = crypto.getRandomValues(new Uint8Array(16)), ver = await huella(pass, sal);
      await cambia(id, x => { if (x?.ver) falla('existe'); return { d: {}, ...x, sal: b64(sal), ver } }); sesion({ id, email });
    },
    entrar: async (email, pass) => { const id = await idDe(email), x = (await fichas())[id]?.x; if (!x?.ver || await huella(pass, deB64(x.sal)) !== x.ver) falla('nocoincide'); sesion({ id, email }) },
    salir: () => sesion(null),
    miembro: async id => !!(await fichas())[id],
    oir: (f, m) => { cb = f; mal = m; ult = ''; mira(); return () => { cb = null } },
    // Cada animal es de una sola persona, salvo que ya no quede ninguno libre.
    perfil: async (id, p, total) => {
      const otros = F => Object.entries(F).filter(([k, f]) => k != id && f.x.n).map(([k, f]) => ({ k, a: f.x.a, t: f.x.t || 0 }));
      const F = await fichas(), era = F[id]?.x || {}, sigue = era.n && era.a === p.a, L = otros(F), llenos = new Set(L.map(o => o.a)).size >= total;
      if (!sigue && !llenos && L.some(o => o.a === p.a)) { mira(); falla('animal') }
      const t = sigue ? era.t || 0 : Date.now();
      await cambia(id, x => x && { ...x, ...p, t });
      // Si dos personas lo eligen a la vez, se lo queda la primera y la otra vuelve a como estaba.
      if (!sigue && !llenos && otros(await fichas()).some(o => o.a === p.a && (o.t < t || (o.t == t && o.k < id)))) {
        await cambia(id, x => { const { n, a, s, g, c, f, t: _, ...r } = x; return era.n ? { ...r, n: era.n, a: era.a, s: era.s, g: era.g, c: era.c, f: era.f, t: era.t || 0 } : r }); falla('animal');
      }
    },
    // Dispositivos que reciben avisos (como mucho cinco por persona).
    avisos: (id, h, sub) => cambia(id, x => { if (!x || (!sub && !x.av?.[h])) return; const { [h]: _, ...av } = x.av || {}; if (sub) av[h] = sub; return { ...x, av: Object.fromEntries(Object.entries(av).slice(-5)) } }),
    // El primer resultado del día es el que vale.
    // Cada día guarda: total, aciertos (11010), categorías y puntos de cada pregunta.
    puntos: ({ u, d, v }) => cambia(u, x => !x || x.d?.[d] ? null : { ...x, d: { ...x.d, [d]: v } }),
    // Solo se abre una temporada si no hay otra en marcha; si dos personas pulsan a la vez, vale la primera.
    iniciar: (inicio, libre) => reintenta('temporadas.json', t => t.T, x => { const l = x?.lista || []; return libre(l) ? { lista: [...l, { inicio }] } : null }, 'Empieza una temporada'),
    // Chat del día: al cambiar de día se empieza en blanco.
    // t = último mensaje que hizo sonar el aviso, y k = cuántos van hoy. GitHub avisa de ese mensaje y, juntos, de los de los 45 s siguientes.
    // Los demás llevan [skip ci] y no gastan minutos. A partir de 25 avisos en un día, suena como mucho cada 10 minutos.
    decir: (d, u, txt) => reintenta('chat.json', t => t.C, x => { const sigue = x?.dia >= d && Array.isArray(x.m), m = sigue ? x.m : [], ya = Date.now(), t = sigue && x.t || 0, k = sigue && x.k || 0, s = ya < t || ya - t >= (k < 25 ? 45000 : 600000); suena = s; return { dia: x?.dia > d ? x.dia : d, t: s ? ya : t, k: k + s, ...(sigue && x.r && { r: x.r }), m: [...m, [u, ya, txt]].slice(-150) } }, () => suena ? 'Chat' : 'Chat [skip ci]'),
    // Reacciones: r = { mensaje: { persona: emoji } }. No avisan ni gastan minutos.
    reacciona: (de, cuando, k, u, e) => reintenta('chat.json', t => t.C, x => {
      if (de == u || !x?.m?.some(m => m[0] == de && m[1] == cuando) || (x.r?.[k]?.[u] || '') == e) return null;
      const { [k]: q = {}, ...r } = x.r || {}, { [u]: _, ...o } = q; if (e) o[u] = e; if (Object.keys(o).length) r[k] = o; return { ...x, r };
    }, 'Chat [skip ci]'),
    callar: (u, cuando) => reintenta('chat.json', t => t.C, x => x?.m?.some(m => m[0] == u && m[1] == cuando) ? { ...x, m: x.m.filter(m => m[0] != u || m[1] != cuando) } : null, 'Chat [skip ci]'),
    mira: () => mira(),
    ritmo: ms => { if (ms != cada) { cada = ms; toca = Date.now() + ms; if (ms < 45000) mira() } },
    preguntas: d => A.preguntas(d),
  };
  return api;
};
