// Música y efectos creados al vuelo: sin archivos que descargar.
let ac, mezcla = {}, tema = null, paso = 0, cuando = 0, ajustes = { mudo: false, musica: true, efectos: true };
const hz = m => 440 * 2 ** ((m - 69) / 12);

// Una nota de láminas de madera, como una kalimba.
const lamina = (c, sale, m, t, dur, v) => {
  const g = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2200;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0004, t + dur);
  for (const [tipo, k, n] of [['triangle', 1, 1], ['sine', 2, .22]]) { const o = c.createOscillator(), h = c.createGain(); o.type = tipo; o.frequency.value = hz(m) * k; h.gain.value = n; o.connect(h).connect(f); o.start(t); o.stop(t + dur + .05) }
  f.connect(g).connect(sale);
};
/* Cada tema: segundos por paso (corchea), melodía y bajo en 64 pasos. Números MIDI; «.» es silencio. */
const lee = t => t.trim().split(/\s+/).map(x => x == '.' ? 0 : +x);
export const TEMAS = {
  // Menús: alegre y saltarina.
  casa: { s: .27, v: .15, dur: .7, bajo: .13, mel: lee(`
    72 . 76 79 . 76 79 .   81 . 79 76 . 72 74 .   77 . 81 84 . 81 77 .   79 . 77 74 . 71 74 .
    76 . 79 84 . 79 76 .   81 . 84 81 . 79 76 .   77 76 74 . 81 79 77 .   79 . 74 . 72 . . .`), base: lee(`
    48 . 55 . 52 . 55 .   45 . 52 . 48 . 52 .   41 . 48 . 45 . 48 .   43 . 50 . 47 . 50 .
    48 . 55 . 52 . 55 .   45 . 52 . 48 . 52 .   41 . 48 . 50 . 45 .   43 . 50 . 48 . 43 .`) },
  // Preguntas: pocas notas, lentas y muy suaves.
  juego: { s: .42, v: .075, dur: 2.4, bajo: .05, mel: lee(`
    . . 76 . . . 79 .   . . 74 . . . . .   . . 72 . . . 76 .   . . 69 . . . . .
    . . 74 . . . 79 .   . . 76 . . . . .   . . 72 . . . 74 .   . . 67 . . . . .`), base: lee(`
    60 . . . . . . .   57 . . . . . . .   53 . . . . . . .   57 . . . . . . .
    55 . . . . . . .   60 . . . . . . .   53 . . . . . . .   55 . . . . . . .`) },
};
export const toca = (c, sale, T, i, t) => { const m = T.mel[i % 64], b = T.base[i % 64]; if (m) lamina(c, sale, m, t, T.dur, T.v); if (b) lamina(c, sale, b, t, T.dur * 1.4, T.bajo) };

const suenaMusica = () => !ajustes.mudo && ajustes.musica && !document.hidden;
// Se programa un poco por delante para que el ritmo no dependa de lo ocupado que esté el móvil.
const avanza = () => {
  if (!ac || ac.state != 'running' || !tema || !suenaMusica()) return;
  if (cuando < ac.currentTime) cuando = ac.currentTime + .08;
  while (cuando < ac.currentTime + .5) { toca(ac, mezcla[tema], TEMAS[tema], paso++, cuando); cuando += TEMAS[tema].s }
};
const nivela = () => { if (ac) for (const k in TEMAS) { const g = mezcla[k].gain, a = ac.currentTime; g.cancelScheduledValues(0); g.setValueAtTime(g.value, a); g.linearRampToValueAtTime(k == tema && suenaMusica() ? 1 : 0, a + .5) } };
const cambia = () => { if (!ac) return; if (document.hidden || ajustes.mudo) ac.suspend(); else ac.resume().then(() => { nivela(); avanza() }, () => { }); nivela() };
export const ajusta = a => { ajustes = { ...ajustes, ...a }; cambia() };
export const ambiente = k => { if (k == tema) return; tema = k; paso = 0; cuando = 0; nivela(); avanza() };
// Los navegadores solo dejan sonar algo después del primer toque.
const despierta = () => {
  if (ajustes.mudo) return;
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)() } catch { return } for (const k in TEMAS) { mezcla[k] = ac.createGain(); mezcla[k].gain.value = 0; mezcla[k].connect(ac.destination) } setInterval(avanza, 120); return cambia() }
  if (ac.state != 'running') cambia();
};
for (const e of ['touchend', 'click', 'keydown']) addEventListener(e, despierta, true);
document.addEventListener('visibilitychange', cambia);
export const estado = () => ({ audio: ac?.state, tema, paso, ...ajustes, niveles: Object.fromEntries(Object.entries(mezcla).map(([k, g]) => [k, +g.gain.value.toFixed(2)])) });

export const nota = (f, t = 0, dur = .12, tipo = 'triangle', v = .14, sube = 1.12) => {
  if (ajustes.mudo || !ajustes.efectos || !ac || ac.state != 'running') return;
  const o = ac.createOscillator(), g = ac.createGain(), a = ac.currentTime + t; o.type = tipo;
  o.frequency.setValueAtTime(f, a); o.frequency.exponentialRampToValueAtTime(f * sube, a + dur);
  g.gain.setValueAtTime(.0001, a); g.gain.exponentialRampToValueAtTime(v, a + .008); g.gain.exponentialRampToValueAtTime(.001, a + dur);
  o.connect(g).connect(ac.destination); o.start(a); o.stop(a + dur + .02);
};
export const son = {
  ok: () => [523, 659, 784].forEach((f, i) => nota(f, i * .09, .18)),
  no: () => [262, 208].forEach((f, i) => nota(f, i * .15, .24, 'sine', .16, .94)),
  tic: () => nota(900, 0, .05, 'square', .03),
  plof: () => nota(330, 0, .08, 'sine', .11, 1.5),
  abre: () => [392, 587].forEach((f, i) => nota(f, i * .08, .14, 'triangle', .1)),
  fin: () => [523, 659, 784, 1047].forEach((f, i) => nota(f, i * .13, .28)),
  corona: () => [523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => nota(f, [0, .12, .24, .36, .52, .64, .78][i], i == 6 ? .6 : .16, 'triangle', .15, 1.02)),
};
