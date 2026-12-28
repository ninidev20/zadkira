// Todos los sonidos se fabrican al abrir: ruido, golpes y tonos sumados a mano. No se descarga nada.
// La fábrica viene de Pumzaka; las recetas son de aquí.
import { Azar } from '../nucleo/azar';

const FS = 32000;
type Onda = (t: number, z: Azar) => number;
const ex = (t: number, k: number) => Math.exp(-t * k);
const T = Math.PI * 2;
/** Tono que baja de f0 a f1; k es qué tan rápido. */
const baja = (t: number, f0: number, f1: number, k: number) => Math.sin(T * (f1 * t + ((f0 - f1) * (1 - Math.exp(-k * t))) / k));

/** Ruido con filtro que se cierra: el cuerpo de un disparo. */
function ruido(corte: (t: number) => number, env: (t: number) => number): Onda {
	let a = 0, b = 0;
	return (t, z) => { const f = Math.min(0.99, corte(t) / FS * T); a += (z.n() * 2 - 1 - a) * f; b += (a - b) * f; return b * env(t); };
}
const junta = (...o: Onda[]): Onda => (t, z) => o.reduce((s, f) => s + f(t, z), 0);
const tras = (d: number, o: Onda): Onda => (t, z) => (t < d ? 0 : o(t - d, z));
const clic = (f: number, k: number, v: number): Onda => (t) => Math.sin(T * f * t) * ex(t, k) * v;

/** Campana de iglesia: parciales que no cuadran del todo y se apagan a distinto ritmo. */
const bronce = (f: number, k: number, v = 1): Onda => (t) => { let s = 0; for (const [r, a, d] of [[0.5, 0.5, 0.55], [1, 1, 1], [1.19, 0.6, 1.3], [1.5, 0.4, 1.7], [2, 0.7, 1.6], [2.67, 0.3, 2.6], [4.1, 0.2, 4.5]]) s += Math.sin(T * f * r * t) * a * ex(t, k * d); return s * 0.34 * v * Math.min(1, t * 400); };
const garganta = (f: number, w: number, d: number): Onda => (t) => Math.tanh(Math.sin(T * f * t + Math.sin(T * w * t) * d) * 2 + Math.sin(T * f * 1.52 * t) * 0.8);

const RECETAS: Record<string, [number, () => Onda]> = {
	clavo: [0.2, () => junta(ruido((t) => 1100 + 9000 * ex(t, 75), (t) => ex(t, 36) * 1.4), (t) => baja(t, 340, 90, 70) * ex(t, 32) * 0.8, clic(3300, 150, 0.35), tras(0.03, clic(1500, 80, 0.16)))],
	torreta: [0.18, () => junta(ruido((t) => 1500 + 7000 * ex(t, 80), (t) => ex(t, 44) * 1.1), (t) => baja(t, 520, 160, 70) * ex(t, 40) * 0.6)],
	grapas: [0.34, () => junta(ruido((t) => 700 + 7000 * ex(t, 40), (t) => ex(t, 20) * 1.6), (t) => baja(t, 230, 55, 40) * ex(t, 18) * 1.2, tras(0.2, clic(1100, 60, 0.3)))],
	chispazo: [0.45, () => junta((t) => Math.tanh(baja(t, 2600, 180, 16) * 3) * ex(t, 11) * 0.5, (t, z) => (z.n() < 0.3 ? z.n() * 2 - 1 : 0) * ex(t, 14), (t) => baja(t, 200, 45, 30) * ex(t, 14) * 1.1)],
	dardo: [0.16, () => junta(ruido((t) => 900 + 2600 * ex(t, 30), (t) => Math.min(1, t * 300) * ex(t, 30) * 1.2), clic(520, 70, 0.2))],
	tajo: [0.2, () => junta(ruido((t) => 2200 + 6500 * ex(t, 40), (t) => ex(t, 30) * 1.4), clic(2900, 60, 0.18), (t) => baja(t, 260, 90, 60) * ex(t, 34) * 0.8)],
	vidrio: [0.4, () => junta(ruido((t) => 1200 + 7000 * ex(t, 20), (t) => ex(t, 16) * 1.1), ...[2350, 3140, 4180, 2790].map((f, i) => tras(i * 0.022, clic(f, 26, 0.18))), (t) => baja(t, 240, 70, 30) * ex(t, 18) * 0.8)],
	fuego: [0.8, () => ruido((t) => 400 + 1800 * ex(t, 5), (t) => Math.min(1, t * 20) * ex(t, 5) * 1.3)],
	cura: [0.5, () => junta(...[988, 1319].map((f, i) => tras(i * 0.07, clic(f, 9, 0.22))))],
	corro: [1.4, () => junta(...[330, 440, 554, 659].map((f, i) => tras(i * 0.08, bronce(f, 3, 0.3))), ruido((t) => 500 + 1500 * t, (t) => Math.min(1, t * 6) * ex(t, 3) * 0.4))],
	ola: [0.8, () => ruido((t) => 300 + 2600 * Math.sin(Math.min(1, t * 3) * 3.14), (t) => Math.min(1, t * 14) * ex(t, 4.5) * 1.5)],
	zumba: [0.3, () => ruido((t) => 500 + 2600 * Math.sin(Math.min(1, t * 7) * 3.14), (t) => Math.sin(Math.min(1, t * 4.4) * 3.14) * 0.9)],
	zumbon: [0.42, () => ruido((t) => 300 + 2100 * Math.sin(Math.min(1, t * 4) * 3.14), (t) => Math.sin(Math.min(1, t * 2.8) * 3.14) * 1.1)],
	mazazo: [0.34, () => junta((t) => baja(t, 210, 52, 34) * ex(t, 15) * 1.5, ruido((t) => 500 + 5200 * ex(t, 50), (t) => ex(t, 26) * 1.5), clic(980, 34, 0.24), clic(1720, 46, 0.14))],
	mazote: [0.7, () => junta((t) => baja(t, 170, 36, 20) * ex(t, 7.5) * 1.7, ruido((t) => 380 + 4800 * ex(t, 30), (t) => ex(t, 13) * 1.7), bronce(610, 9, 0.5))],
	pica: [0.1, () => junta(ruido((t) => 1200 + 3000 * ex(t, 60), (t) => ex(t, 52) * 1.3), (t) => baja(t, 300, 130, 60) * ex(t, 50) * 0.7)],
	cabeza: [0.22, () => junta(clic(2350, 28, 0.5), clic(3525, 32, 0.35), ruido(() => 6000, (t) => ex(t, 110) * 0.6))],
	clan: [0.34, () => junta(bronce(1180, 14, 0.9), ruido(() => 6500, (t) => ex(t, 90) * 0.7))],
	arregla: [0.3, () => junta(bronce(890, 16, 0.6), (t) => baja(t, 190, 80, 40) * ex(t, 30) * 0.8, ruido(() => 2600, (t) => ex(t, 60) * 0.7))],
	muere: [0.5, () => junta((t) => garganta(150 - 90 * t, 21, 2.4)(t, null as never) * Math.min(1, t * 40) * ex(t, 7) * 0.5, (t) => baja(t, 170, 50, 20) * ex(t, 12) * 0.9, tras(0.09, ruido((t) => 1400 + 900 * ex(t, 9), (t) => ex(t, 11) * 0.6)))],
	gemido: [1.2, () => junta((t) => garganta(104 + 22 * Math.sin(t * 4.6), 19, 1.7)(t, null as never) * Math.min(1, t * 5) * ex(t, 2.2) * 0.45, ruido((t) => 420 + 260 * Math.sin(t * 8), (t) => Math.min(1, t * 5) * ex(t, 2.8) * 0.6))],
	zarpa: [0.4, () => junta((t) => garganta(190 - 120 * t, 34, 2)(t, null as never) * Math.min(1, t * 24) * ex(t, 6.5) * 0.5, ruido((t) => 800 + 600 * Math.sin(t * 38), (t) => Math.min(1, t * 18) * ex(t, 8) * 0.7))],
	chilla: [0.45, () => (t) => garganta(420 + 260 * Math.sin(t * 14), 44, 1.6)(t, null as never) * Math.min(1, t * 26) * ex(t, 6) * 0.4],
	sopla: [0.55, () => ruido((t) => 500 + 2400 * Math.sin(Math.min(1, t * 2.2) * 3.14), (t) => Math.sin(Math.min(1, t * 1.9) * 3.14) * 0.8)],
	sale: [0.7, () => junta(ruido((t) => 260 + 900 * t, (t) => Math.min(1, t * 8) * ex(t, 4) * 1.3), (t) => baja(t, 90, 40, 8) * ex(t, 6) * 0.8)],
	campana: [3.4, () => junta(bronce(196, 1.15, 1), tras(1.05, bronce(196, 1.4, 0.8)))],
	campanita: [0.9, () => junta(bronce(784, 5, 0.6), tras(0.1, bronce(1175, 5, 0.5)))],
	gana: [3.6, () => junta(...[392, 494, 587, 784, 988, 1175].map((f, i) => tras(i * 0.16, bronce(f, 1.5, 0.34))))],
	pierde: [2.6, () => junta(...[294, 277, 220, 147].map((f, i) => tras(i * 0.32, bronce(f, 2, 0.5))))],
	rayo: [0.5, () => junta((t, z) => (z.n() < 0.22 ? z.n() * 2 - 1 : 0) * ex(t, 8) * 1.5, (t) => Math.tanh(Math.sin(T * 120 * t) * 5) * ex(t, 9) * 0.3, ruido((t) => 3000 + 7000 * ex(t, 12), (t) => ex(t, 13) * 0.8))],
	corriente: [0.4, () => junta((t, z) => (z.n() < 0.3 ? z.n() * 2 - 1 : 0) * ex(t, 11) * 1.4, (t) => baja(t, 260, 60, 20) * ex(t, 13) * 1, ruido((t) => 900 + 5000 * ex(t, 22), (t) => ex(t, 15)))],
	yunque: [1.5, () => junta((t) => baja(t, 130, 28, 11) * ex(t, 4.4) * 1.6, ruido((t) => 260 + 4400 * ex(t, 15), (t) => ex(t, 5.5) * 1.8), bronce(330, 3.4, 0.9))],
	cae: [1, () => junta((t) => baja(t, 120, 30, 12) * ex(t, 5) * 1.5, ruido((t) => 300 + 2600 * ex(t, 16), (t) => ex(t, 6.5) * 1.6))],
	ruge: [1.9, () => junta((t) => garganta(74 + 20 * Math.sin(t * 3.4), 27, 2.6)(t, null as never) * Math.min(1, t * 7) * ex(t, 1.5) * 0.8, ruido((t) => 380 + 420 * Math.sin(t * 6), (t) => Math.min(1, t * 6) * ex(t, 1.8) * 0.9))],
	suena: [0.6, () => (t) => garganta(110 + 60 * t, 18, 1.8)(t, null as never) * Math.min(1, t * 12) * ex(t, 4) * 0.6],
	duele: [0.26, () => junta((t) => baja(t, 190, 70, 30) * ex(t, 15) * 1.2, ruido(() => 800, (t) => ex(t, 22) * 1))],
	tumba: [0.9, () => junta((t) => baja(t, 300, 50, 5) * ex(t, 4) * 0.8, tras(0.3, ruido(() => 420, (t) => ex(t, 12) * 1.2)))],
	levanta: [0.9, () => junta(...[392, 523, 659].map((f, i) => tras(i * 0.09, bronce(f, 4, 0.5))))],
	pone: [0.4, () => junta(...[0, 0.12, 0.22].map((d) => tras(d, junta((t) => baja(t, 260, 90, 60) * ex(t, 40), ruido(() => 2400, (t) => ex(t, 70) * 0.8)))))],
	rota: [0.6, () => junta(ruido((t) => 700 + 3200 * ex(t, 14), (t, ) => ex(t, 8) * 1.4), ...[0, 0.06, 0.13, 0.2].map((d, i) => tras(d, (t: number) => baja(t, 330 - i * 40, 110, 50) * ex(t, 36) * 0.9)))],
	madera: [0.16, () => junta((t) => baja(t, 230, 100, 50) * ex(t, 38), ruido(() => 1900, (t) => ex(t, 55) * 0.9))],
	farol: [0.4, () => junta(bronce(523, 9, 0.7), ruido(() => 5200, (t) => ex(t, 40) * 0.5))],
	olla: [0.7, () => junta(clic(660, 9, 0.35), tras(0.09, clic(880, 8, 0.35)), tras(0.18, clic(1320, 7, 0.3)))],
	mejora: [1, () => junta(...[523, 659, 784, 1047].map((f, i) => tras(i * 0.07, bronce(f, 5, 0.32))))],
	nope: [0.18, () => (t) => Math.tanh(Math.sin(T * 150 * t) * 3) * ex(t, 16) * 0.5],
	vacio: [0.07, () => junta(clic(1500, 120, 0.4), ruido(() => 6000, (t) => ex(t, 150) * 0.4))],
	recarga: [0.5, () => junta(ruido(() => 4200, (t) => ex(t, 80)), clic(640, 60, 0.35), tras(0.34, junta(clic(420, 50, 0.5), ruido(() => 3600, (t) => ex(t, 60) * 1.2))), tras(0.42, clic(1150, 90, 0.35)))],
	esquiva: [0.26, () => ruido((t) => 700 + 3200 * t, (t) => Math.min(1, t * 40) * ex(t, 11) * 0.9)],
	paso: [0.09, () => junta(ruido(() => 1100, (t) => ex(t, 60) * 1.1), (t) => baja(t, 130, 70, 60) * ex(t, 50) * 0.4)],
	herradura: [0.3, () => (t) => Math.sin(T * (900 + 500 * Math.sin(t * 60)) * t) * Math.min(1, t * 40) * ex(t, 9) * 0.35],
	boton: [0.07, () => clic(720, 60, 0.35)],
	bombo: [0.34, () => junta((t) => baja(t, 150, 52, 26) * ex(t, 11) * 1.1, ruido(() => 1200, (t) => ex(t, 90) * 0.4))],
	caja: [0.16, () => junta((t) => baja(t, 330, 190, 50) * ex(t, 30) * 0.6, ruido((t) => 2600 + 2000 * ex(t, 40), (t) => ex(t, 34) * 0.8))],
	maraca: [0.08, () => ruido(() => 9000, (t) => Math.min(1, t * 200) * ex(t, 60) * 0.9)],
	bajo: [0.5, () => (t) => Math.tanh(Math.sin(T * 55 * t) * 1.8 + Math.sin(T * 110 * t) * 0.4) * ex(t, 5) * 0.7 * Math.min(1, t * 200)]
};
/** Fabrica una onda. Va aparte para poder revisarla en las pruebas sin parlantes. */
export function fabricar(n: string, semilla = 1): Float32Array {
	const [dura, f] = RECETAS[n], o = f(), z = new Azar(semilla), d = new Float32Array(Math.floor(dura * FS));
	let pico = 0;
	for (let i = 0; i < d.length; i++) { const v = Math.tanh(o(i / FS, z) * 1.5); d[i] = v; pico = Math.max(pico, Math.abs(v)); }
	const fin = 0.01 * FS;
	for (let i = 0; i < d.length; i++) d[i] = (d[i] / (pico || 1)) * 0.9 * Math.min(1, (d.length - i) / fin);
	return d;
}
export const SONIDOS = Object.keys(RECETAS);

let ctx: AudioContext | null = null, sale: GainNode, musica: GainNode;
const listos = new Map<string, AudioBuffer>();
let volumen = 0.7, volMusica = 0.35;
const oido = { x: 0, y: 0, z: 0, giro: 0 };

/** Los navegadores solo dejan sonar después de un clic o un toque. */
export function despertar() {
	try {
		if (!ctx) {
			ctx = new AudioContext();
			sale = ctx.createGain();
			musica = ctx.createGain();
			const c = ctx.createDynamicsCompressor();
			c.threshold.value = -14; c.ratio.value = 5; c.attack.value = 0.002; c.release.value = 0.12;
			sale.connect(c); musica.connect(c); c.connect(ctx.destination);
			ponerVolumen(volumen, volMusica);
			// Primero lo que suena al primer tiro; el resto, de a poco.
			const l = [...SONIDOS];
			const sigue = () => { const n = l.shift(); if (!n) return; bufer(n); setTimeout(sigue, 4); };
			bufer('mazazo'); bufer('clavo');
			sigue();
		}
		void ctx.resume().catch(() => {});
	} catch { ctx = null; }
}
export function ponerVolumen(v: number, m: number) { volumen = v; volMusica = m; if (ctx) { sale.gain.value = v * v; musica.gain.value = m * m; } }
export const dormir = () => void ctx?.suspend().catch(() => {});

function bufer(n: string): AudioBuffer {
	let b = listos.get(n);
	if (!b) { const d = fabricar(n); b = ctx!.createBuffer(1, d.length, FS); b.getChannelData(0).set(d); listos.set(n, b); }
	return b;
}
export function oir(x: number, y: number, z: number, giro: number) { oido.x = x; oido.y = y; oido.z = z; oido.giro = giro; }

export function sonar(n: string, v = 1, donde?: { x: number; y: number; z: number }, tono = 1, cuando = 0, alMusica = false) {
	if (!ctx || ctx.state !== 'running' || (!volumen && !alMusica)) return;
	let pan = 0, corte = 0;
	if (donde) {
		const dx = donde.x - oido.x, dy = donde.y - oido.y, dz = donde.z - oido.z, d = Math.hypot(dx, dy, dz);
		v *= 1 / (1 + (d / 9) ** 1.5);
		if (v < 0.006) return;
		if (d > 0.5) pan = ((dx * Math.cos(oido.giro) - dz * Math.sin(oido.giro)) / d) * 0.8;
		corte = d;
	}
	const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner();
	s.buffer = bufer(n);
	s.playbackRate.value = tono * (0.96 + Math.random() * 0.08);
	g.gain.value = v;
	p.pan.value = pan;
	let u: AudioNode = s;
	// Lejos se pierde el brillo.
	if (corte > 8) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.max(700, 14000 / (1 + corte / 9)); u.connect(f); u = f; }
	u.connect(g).connect(p).connect(alMusica ? musica : sale);
	s.start(cuando);
}

// Tamborito de la noche: aprieta según lo que haya encima.
let paso = 0, sigue = 0;
const BOMBO = 'x..x..x.x..x..x.', CAJA = '..x..xx...x..xxx', MARACA = 'x.x.x.x.x.x.x.x.', BAJO = [0, -1, -1, 3, -1, -1, 5, -1, 0, -1, -1, 7, -1, -1, 5, 3];
/** `fuerza` de 0 a 1: en calma solo el bajo y las maracas. */
export function tamborito(fuerza: number, aprieta = false) {
	if (!ctx || ctx.state !== 'running' || !volMusica) return;
	if (sigue < ctx.currentTime - 0.3) sigue = ctx.currentTime + 0.05;
	while (sigue < ctx.currentTime + 0.12) {
		const i = paso % 16, c = Math.floor(paso / 64) % 2;
		if (fuerza > 0.3 && BOMBO[i] === 'x') sonar('bombo', 0.75 * fuerza, undefined, i % 8 === 6 ? 1.25 : 1, sigue, true);
		if (fuerza > 0.5 && CAJA[i] === 'x') sonar('caja', 0.42 * fuerza, undefined, i % 3 ? 1 : 1.15, sigue, true);
		if (MARACA[i] === 'x') sonar('maraca', 0.12 + 0.16 * fuerza, undefined, i % 4 ? 1 : 0.85, sigue, true);
		if (BAJO[i] >= 0 && (fuerza > 0.3 || i % 8 === 0)) sonar('bajo', 0.36 + 0.24 * fuerza, undefined, 2 ** ((BAJO[i] + (c ? -2 : 0)) / 12), sigue, true);
		sigue += 60 / (aprieta ? 126 : 104) / 4; paso++;
	}
}
