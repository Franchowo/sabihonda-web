// Música y efectos creados al vuelo: sin archivos que descargar.
let ac, mesa = null, mezcla = {}, tema = null, compas = 0, cuando = 0, ajustes = { mudo: false, musica: true, efectos: true };
const hz = m => 440 * 2 ** ((m - 69) / 12), azar = (a, b) => a + Math.random() * (b - a);

/* ---- instrumentos ---- */
// Sala: eco corto y cálido que da aire a todo lo que suena.
const sala = c => {
  const n = c.sampleRate * 2.6 | 0, b = c.createBuffer(2, n, c.sampleRate);
  for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let s = 0; for (let i = 0; i < n; i++) { const q = i / n; s += ((Math.random() * 2 - 1) - s) * (.5 - .42 * q); d[i] = s * (1 - q) ** 2.6 * Math.min(1, i / 500) } }
  const r = c.createConvolver(); r.buffer = b; return r;
};
const VOLUMEN = .75; // Volumen general de la música y los efectos.
export const monta = c => {
  const fin = c.createDynamicsCompressor(), sale = c.createGain(), eco = sala(c), vuelta = c.createGain();
  fin.threshold.value = -16; fin.ratio.value = 3; fin.attack.value = .02; fin.release.value = .3; vuelta.gain.value = .75;
  sale.connect(fin); eco.connect(vuelta).connect(fin); const todo = c.createGain(); todo.gain.value = VOLUMEN; fin.connect(todo).connect(c.destination);
  return { c, sale, eco };
};
export const pista = (M, seco, humedo, nivel) => { const g = M.c.createGain(), a = M.c.createGain(), b = M.c.createGain(); g.gain.value = nivel; a.gain.value = seco; b.gain.value = humedo; g.connect(a).connect(M.sale); g.connect(b).connect(M.eco); return g };
const onda = (c, tipo, f, t, hasta, desafina = 0) => { const o = c.createOscillator(); o.type = tipo; o.frequency.value = f; o.detune.value = desafina; o.start(t); o.stop(hasta); return o };
// Piano de fieltro: ataque blando, armónicos que se apagan antes que la nota.
const fieltro = (c, sale, m, t, v, dur) => {
  const p = c.createStereoPanner ? c.createStereoPanner() : c.createGain(), f = c.createBiquadFilter(); if (p.pan) p.pan.value = Math.max(-.45, Math.min(.45, (m - 72) / 26));
  f.type = 'lowpass'; f.frequency.setValueAtTime(Math.min(3600, hz(m) * 5), t); f.frequency.exponentialRampToValueAtTime(Math.max(300, hz(m) * 1.4), t + dur * .6);
  for (const [k, n, d] of [[1, 1, 1], [2.001, .26, .45], [3.003, .07, .22]]) {
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * n, t + .016); g.gain.exponentialRampToValueAtTime(v * n * .32, t + .016 + dur * d * .28); g.gain.exponentialRampToValueAtTime(.00005, t + dur * d);
    onda(c, 'sine', hz(m) * k, t, t + dur * d + .05, azar(-3, 3)).connect(g).connect(f);
  }
  f.connect(p).connect(sale);
};
// Colchón: acorde que entra y sale despacio, como una respiración.
const colchon = (c, sale, notas, t, dur, v) => {
  const f = c.createBiquadFilter(), g = c.createGain(); f.type = 'lowpass'; f.Q.value = .3; f.frequency.setValueAtTime(420, t); f.frequency.linearRampToValueAtTime(900, t + dur * .5); f.frequency.linearRampToValueAtTime(420, t + dur + 1.6);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 1.5); g.gain.setValueAtTime(v, t + dur - .4); g.gain.linearRampToValueAtTime(0, t + dur + 1.9);
  for (const m of notas) for (const d of [-5, 5]) onda(c, 'triangle', hz(m), t, t + dur + 2, d + azar(-1, 1)).connect(f);
  f.connect(g).connect(sale);
};
const grave = (c, sale, m, t, dur, v) => { const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .12); g.gain.exponentialRampToValueAtTime(.0002, t + dur); onda(c, 'sine', hz(m), t, t + dur + .05).connect(g).connect(sale) };

/* ---- temas ----
   Cada compás tiene un acorde (bajo y notas). La melodía pasea por la escala con ritmos sencillos
   y silencios, así que nunca es exactamente la misma vuelta. */
const ESCALA = [65, 67, 69, 72, 74, 77, 79, 81, 84];
// nivel: volumen de la música de cada tema; los efectos van aparte.
export const TEMAS = {
  // Menús: tranquila y luminosa.
  casa: { nivel: .4, s: .46, pad: .026, bajo: .06, v: .15, dur: 3, humedo: .5, acordes: [[41, 57, 60, 64, 67], [38, 57, 60, 64, 65], [46, 58, 62, 65, 69], [48, 55, 60, 62, 67], [41, 57, 60, 64, 67], [45, 55, 60, 64, 67], [46, 58, 62, 65, 69], [48, 58, 60, 65, 67]],
    ritmos: [[0, 4], [0, 3, 5], [1, 5], [0, 4], [2, 4]], calla: 3 },
  // Preguntas: solo una melodía muy ligera sobre un fondo casi imperceptible.
  juego: { nivel: .5, s: .56, pad: .017, bajo: 0, v: .085, dur: 3.8, humedo: .65, acordes: [[0, 57, 60, 64, 67], [0, 55, 60, 64, 67], [0, 57, 60, 62, 65], [0, 58, 62, 65, 69]],
    ritmos: [[0, 4], [2], [0, 5], [3]], calla: 0 },
};
let sitio = 4;
const cerca = (i, acorde) => { const o = ESCALA.map((m, k) => [Math.abs(k - i) + (acorde.some(a => (a - m) % 12 == 0) ? 0 : 1.5), k]); return o.sort((a, b) => a[0] - b[0])[0][1] };
export const toca = (c, sale, T, n, t) => {
  const [b, ...ac] = T.acordes[n % T.acordes.length], largo = T.s * 8;
  colchon(c, sale, ac, t, largo, T.pad); if (b) grave(c, sale, b, t + .02, largo * .95, T.bajo);
  if (T.calla && n % T.calla == T.calla - 1) return fieltro(c, sale, ac[3] + 12, t + T.s * 2, T.v * .5, T.dur);
  T.ritmos[Math.random() * T.ritmos.length | 0].forEach((p, i) => {
    sitio = Math.max(0, Math.min(ESCALA.length - 1, sitio + (Math.random() * 5 | 0) - 2)); if (!i) sitio = cerca(sitio, ac);
    fieltro(c, sale, ESCALA[sitio], t + p * T.s + azar(0, .025), T.v * azar(.75, 1) * (i ? .85 : 1), T.dur);
  });
};

/* ---- mezcla ---- */
const suenaMusica = () => !ajustes.mudo && ajustes.musica && !document.hidden;
// Se programa un compás por delante para que el ritmo no dependa de lo ocupado que esté el móvil.
const avanza = () => {
  if (!ac || ac.state != 'running' || !tema || !suenaMusica()) return;
  if (cuando < ac.currentTime) cuando = ac.currentTime + .12;
  while (cuando < ac.currentTime + .6) { toca(ac, mezcla[tema], TEMAS[tema], compas++, cuando); cuando += TEMAS[tema].s * 8 }
};
const nivela = () => { if (ac) for (const k in TEMAS) { const g = mezcla[k].gain, a = ac.currentTime, v = k == tema && suenaMusica() ? TEMAS[k].nivel : 0; g.cancelScheduledValues(0); g.setValueAtTime(g.value, a); g.linearRampToValueAtTime(v, a + (v ? 1.2 : .7)) } };
const cambia = () => { if (!ac) return; if (document.hidden || ajustes.mudo) ac.suspend(); else ac.resume().then(() => { nivela(); avanza() }, () => { }); nivela() };
export const ajusta = a => { ajustes = { ...ajustes, ...a }; cambia() };
export const ambiente = k => { if (k == tema) return; tema = k; compas = 0; cuando = 0; nivela(); avanza() };
// Los navegadores solo dejan sonar algo después del primer toque.
const despierta = () => {
  if (ajustes.mudo) return;
  if (!ac) {
    try { ac = new (window.AudioContext || window.webkitAudioContext)() } catch { return }
    mesa = monta(ac); for (const k in TEMAS) mezcla[k] = pista(mesa, 1, TEMAS[k].humedo, 0); mezcla.fx = pista(mesa, 1, .22, 1);
    setInterval(avanza, 150); return cambia();
  }
  if (ac.state != 'running') cambia();
};
for (const e of ['touchend', 'click', 'keydown']) addEventListener(e, despierta, true);
document.addEventListener('visibilitychange', cambia);
// Donde el navegador lo permite (la app instalada, casi siempre), se puede sonar sin esperar al primer toque.
export const intenta = () => { despierta(); return ac?.state };
export const estado = () => ({ audio: ac?.state, tema, compas, ...ajustes, niveles: Object.fromEntries(Object.entries(mezcla).map(([k, g]) => [k, +g.gain.value.toFixed(2)])) });

/* ---- efectos: toques de marimba blanda, afinados con la música ---- */
export const nota = (m, t = 0, v = .16, dur = .7) => { if (!ajustes.mudo && ajustes.efectos && ac?.state == 'running') fieltro(ac, mezcla.fx, m, ac.currentTime + t, v, dur) };
const frase = (l, s, v, d) => l.forEach((m, i) => nota(m, i * s, v, d));
// Una gota: el tono sube un poco y desaparece.
const gota = (f, v, dur = .09, sube = 1.5) => { if (ajustes.mudo || !ajustes.efectos || ac?.state != 'running') return; const a = ac.currentTime, g = ac.createGain(), o = onda(ac, 'sine', f, a, a + dur + .03); o.frequency.exponentialRampToValueAtTime(f * sube, a + dur); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(v, a + .008); g.gain.exponentialRampToValueAtTime(.0004, a + dur); o.connect(g).connect(mezcla.fx) };
const listo = () => !ajustes.mudo && ajustes.efectos && ac?.state == 'running';
const chasco = (f, g, t, dur, v) => {
  if (!listo()) return; const a = ac.currentTime + t, n = ac.createGain(), q = ac.createBiquadFilter(); q.type = 'lowpass'; q.frequency.setValueAtTime(1100, a); q.frequency.exponentialRampToValueAtTime(380, a + dur);
  n.gain.setValueAtTime(0, a); n.gain.linearRampToValueAtTime(v, a + .03); n.gain.setValueAtTime(v, a + dur * .6); n.gain.linearRampToValueAtTime(0, a + dur);
  for (const d of [-6, 6]) { const o = onda(ac, 'sawtooth', f, a, a + dur + .03, d); o.frequency.exponentialRampToValueAtTime(g, a + dur); o.connect(q) } q.connect(n).connect(mezcla.fx);
};
// Un bloque de plastilina que cae: cuerpo grave y un chasquido para que se oiga también en el altavoz del móvil.
const golpe = (t, tono) => {
  if (!listo()) return; const a = ac.currentTime + t + .02;
  for (const [f, g, v, d] of [[170, 52, .55, .24], [420, 120, .22, .09]]) { const o = onda(ac, 'sine', f * tono, a, a + d + .03), n = ac.createGain(); o.frequency.exponentialRampToValueAtTime(g * tono, a + d * .7); n.gain.setValueAtTime(0, a); n.gain.linearRampToValueAtTime(v, a + .004); n.gain.exponentialRampToValueAtTime(.0005, a + d); o.connect(n).connect(mezcla.fx) }
};
export const son = {
  ok: () => frase([72, 77, 81], .085, .17, 1),
  // Acierto: campanillas que suben y se quedan brillando.
  bien: () => { frase([77, 81, 84], .07, .17, .5); [84, 89, 93].forEach(m => nota(m, .23, .13, 1.8)); nota(96, .36, .07, 1.4) },
  // Fallo: dos notas graves que se desinflan.
  mal: () => { chasco(233, 208, 0, .24, .1); chasco(196, 123, .27, .62, .12) },
  // PUM, PUM, PUM: un golpe por cada opción que cae.
  pum: cada => { for (let i = 0; i < 3; i++) golpe(i * cada, 1 + i * .12) },
  tic: () => gota(520, .035, .045, 1.15),
  plof: () => gota(300, .09),
  abre: () => frase([69, 76], .1, .11, .8),
  sabi: () => { gota(620, .07, .11, 1.35); setTimeout(() => gota(760, .06, .13, .8), 130) },
  fin: () => frase([65, 69, 72, 77], .13, .16, 1.4),
  mensaje: () => frase([76, 81], .08, .09, .7),
  // Sintonía de FranchAI Games: tres pliegues de papel y un arpegio.
  marca: () => {
    if (ajustes.mudo || !ajustes.efectos || ac?.state != 'running') return; const a = ac.currentTime, b = ac.createBuffer(1, ac.sampleRate * .3, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    [0, .24, .5].forEach((t, i) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = 1200 + i * 600; f.Q.value = 1.2; g.gain.setValueAtTime(.22, a + t); g.gain.exponentialRampToValueAtTime(.0008, a + t + .13); s.connect(f).connect(g).connect(mezcla.fx); s.start(a + t); s.stop(a + t + .15) });
    [[60, .86], [67, .86], [76, .86], [79, 1.02], [84, 1.18], [91, 1.36]].forEach(([m, t]) => nota(m, t, .13, 1.7));
  },
  corona: () => { frase([65, 69, 72, 77, 81], .12, .16, 1.6); [77, 81, 84].forEach(m => nota(m, .68, .11, 2.4)) },
};
