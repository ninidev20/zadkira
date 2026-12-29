// Todos los sonidos se fabrican al abrir: ruido, golpes y tonos sumados a mano. No se descarga nada.
// La fábrica viene de Pumzaka; las recetas son de aquí.
import { Azar } from '../nucleo/azar';
import type { ClaveMapa } from '../nucleo/mundo';
import { notasDe, segundosPaso, TEMAS, type ClaveTema } from './musica';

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
	red: [0.7, () => junta(ruido((t) => 1200 + 2600 * ex(t, 7), (t) => Math.min(1, t * 25) * ex(t, 7) * 0.9), ...[0.12, 0.17, 0.2, 0.26, 0.3].map((d, i) => tras(d, clic(1500 + i * 330, 46, 0.3))), tras(0.13, (t) => baja(t, 150, 60, 18) * ex(t, 12) * 0.8))],
	arponazo: [0.5, () => junta(ruido((t) => 700 + 3200 * ex(t, 26), (t) => Math.min(1, t * 400) * ex(t, 16) * 1.1), (t) => baja(t, 210, 80, 26) * ex(t, 17), tras(0.12, (t) => Math.sin(T * (320 + 260 * Math.sin(t * 70)) * t) * ex(t, 9) * 0.22))],
	sirena: [1.9, () => { let f = 0; return junta((t) => { const h = 380 + 520 * Math.sin(Math.min(1, t * 1.05) * 1.7) - 260 * Math.max(0, t - 1.1); f += h / FS; return Math.tanh(Math.sin(T * f) * 1.8 + Math.sin(T * f * 2.01) * 0.6) * Math.min(1, t * 9) * Math.min(1, (1.9 - t) * 2.6) * 0.4; }, ruido(() => 1800, (t) => Math.min(1, t * 9) * ex(t, 2) * 0.2)); }],
	sarten: [0.75, () => junta(bronce(523, 7, 0.8), bronce(1390, 12, 0.35), (t) => baja(t, 240, 95, 40) * ex(t, 22) * 1.1, ruido(() => 5200, (t) => ex(t, 80) * 0.9))],
	chorro: [0.3, () => ruido((t) => 1500 + 1300 * Math.sin(t * 40), (t) => Math.sin(Math.min(1, t * 3.4) * 3.14) * 0.9)],
	escarcha: [0.34, () => ruido((t) => 5200 - 4000 * t, (t) => Math.min(1, t * 60) * ex(t, 8) * 0.9)],
	sazon: [1.1, () => junta((t, z) => (z.n() < 0.12 ? z.n() * 2 - 1 : 0) * Math.min(1, t * 20) * ex(t, 3.4) * 0.8, ruido((t) => 4200 - 1800 * t, (t) => Math.min(1, t * 14) * ex(t, 3.6) * 0.6), ...[392, 494, 587, 784].map((f, i) => tras(0.06 + i * 0.07, clic(f, 5, 0.16))))],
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
	bajo: [0.5, () => (t) => Math.tanh(Math.sin(T * 55 * t) * 1.8 + Math.sin(T * 110 * t) * 0.4) * ex(t, 5) * 0.7 * Math.min(1, t * 200)],
	// Instrumentos. La nota de cada uno está en BASE, en `musica.ts`.
	clave: [0.09, () => junta(clic(2480, 60, 0.6), clic(3900, 90, 0.2))],
	platillo: [1.1, () => junta(ruido((t) => 5200 + 4600 * ex(t, 4), (t) => ex(t, 4.5)), (t) => Math.sin(T * 3170 * t) * Math.sin(T * 4410 * t) * ex(t, 6) * 0.3)],
	cuerda: [0.9, () => { const n = Math.floor(FS / 220), b = new Float32Array(n + 1); let i = -1; return (t, z) => { if (i < 0) { for (let k = 0; k <= n; k++) b[k] = z.n() * 2 - 1; i = 0; } const y = b[i], k = (i + 1) % n; b[i] = (y + b[k]) * 0.4985; i = k; return y * Math.min(1, t * 500) * ex(t, 1.5); }; }],
	marimba: [0.7, () => (t) => (Math.sin(T * 440 * t) * ex(t, 6.5) + Math.sin(T * 1760 * t) * ex(t, 20) * 0.32 + Math.sin(T * 4312 * t) * ex(t, 60) * 0.12) * Math.min(1, t * 700)],
	acordeon: [0.46, () => (t) => { let s = 0; for (const f of [438.4, 441.7]) for (let h = 1; h < 8; h++) s += (Math.sin(T * f * h * t) / h) * (h % 2 ? 1 : 0.6); return s * 0.3 * Math.min(1, t * 38) * Math.min(1, (0.46 - t) * 14); }],
	flauta: [0.6, () => { const a = ruido(() => 2600, () => 1); return (t, z) => { const v = 440 * t + 0.35 * Math.sin(T * 5.2 * t) * Math.min(1, t * 3); return (Math.sin(T * v) + Math.sin(T * 2 * v) * 0.22 + Math.sin(T * 3 * v) * 0.07 + a(t, z) * 0.3) * Math.min(1, t * 26) * Math.min(1, (0.6 - t) * 7); }; }],
	clarinete: [0.85, () => (t) => { let s = 0; for (const [h, a] of [[1, 1], [2, 0.08], [3, 0.55], [5, 0.3], [7, 0.16], [9, 0.07]]) s += Math.sin(T * 440 * h * t + 0.02 * Math.sin(T * 5 * t) * h) * a; return s * 0.5 * Math.min(1, t * 24) * Math.min(1, (0.85 - t) * 5); }],
	tuba: [0.6, () => (t) => Math.tanh((Math.sin(T * 110 * t) + Math.sin(T * 220 * t) * 0.5 + Math.sin(T * 330 * t) * 0.28) * (1 + 1.6 * ex(t, 7))) * Math.min(1, t * 32) * ex(t, 2.4) * Math.min(1, (0.6 - t) * 9)],
	coro: [2.2, () => (t) => { let s = 0; for (const [f, d] of [[219.1, 0], [220.6, 1.1], [221.4, 2.3]]) for (const [h, a] of [[1, 1], [2, 0.7], [3, 0.55], [4, 0.22], [5, 0.1]]) s += Math.sin(T * f * h * t + d * h + 0.12 * h * Math.sin(T * 4.6 * t + d)) * a; return s * 0.2 * Math.min(1, t * 6) * Math.min(1, (2.2 - t) * 1.4); }],
	organillo: [0.5, () => (t) => { let s = 0; for (const [f, v] of [[440, 1], [883, 0.55], [1320, 0.34], [2205, 0.12]]) s += Math.sin(T * f * t) * v; return s * 0.5 * (0.86 + 0.14 * Math.sin(T * 7 * t)) * Math.min(1, t * 60) * Math.min(1, (0.5 - t) * 12); }],
	campanon: [3, () => bronce(220, 1.3, 1)],
	// Voces: cada clase de muerto se reconoce sin verla.
	jadeo: [0.62, () => junta(...[0, 0.2, 0.38].map((d) => tras(d, junta(ruido((t) => 1300 + 1500 * Math.sin(Math.min(1, t * 8) * 3.14), (t) => Math.sin(Math.min(1, t * 7) * 3.14) * 0.9), (t) => garganta(330 - 300 * t, 52, 1.4)(t, null as never) * Math.sin(Math.min(1, t * 8) * 3.14) * 0.22))))],
	susurro: [1.5, () => { const a = ruido((t) => 1500 + 500 * Math.sin(t * 5), () => 1); return (t, z) => { const e = Math.sin(Math.min(1, t / 1.5) * 3.14); return (a(t, z) * 0.8 + Math.sin(T * (820 * t + 26 * Math.sin(t * 4.4))) * (0.4 + a(t, z)) * 0.4) * e; }; }],
	arrastra: [1.3, () => { let g = 0; const a = ruido((t) => 700 + 500 * Math.sin(t * 9), () => 1); return (t, z) => { if (z.n() < 0.002) g = 0.4 + z.n() * 0.9; g *= 0.9993; return (a(t, z) * g * 1.7 + garganta(66 + 10 * Math.sin(t * 5), 17, 2)(t, z) * 0.28) * Math.min(1, t * 8) * Math.min(1, (1.3 - t) * 4); }; }],
	rasca: [1.1, () => junta(ruido((t) => 900 + 2400 * t, (t) => Math.min(1, t * 12) * ex(t, 2.2) * 1.1), tras(0.7, bronce(420, 7, 0.6)), (t) => garganta(62, 15, 2.4)(t, null as never) * Math.min(1, t * 5) * ex(t, 2) * 0.4)],
	// La Tulivieja llora: dos voces que se quiebran y bajan.
	solloza: [1.5, () => junta(...[0, 0.34, 0.62].map((d, i) => tras(d, (t: number) => { const f = (520 - i * 60) * t - 190 * t * t; return (Math.sin(T * f + 0.9 * Math.sin(T * 6.5 * t)) + 0.4 * Math.sin(T * 2 * f)) * Math.min(1, t * 22) * ex(t, 4.5) * 0.42; })), ruido((t) => 1800 - 700 * t, (t) => Math.min(1, t * 6) * ex(t, 3) * 0.3))],
	llanto: [1.7, () => junta(...[1, 1.26, 1.5, 2.02].map((r, i) => (t: number) => Math.sin(T * r * (640 * t - 90 * t * t) + 1.6 * Math.sin(T * (6 + i) * t)) * Math.min(1, t * 26) * ex(t, 1.9) * 0.24), ruido((t) => 5200 * ex(t, 1.6) + 500, (t) => Math.min(1, t * 30) * ex(t, 2.6) * 0.8), (t) => baja(t, 150, 48, 9) * ex(t, 5) * 0.7)],
	crujen: [0.7, () => junta(...[0, 0.09, 0.15, 0.27, 0.36, 0.48].map((d, i) => tras(d, ruido((t) => 2600 + i * 500, (t) => ex(t, 26) * (0.7 + (i % 2) * 0.4)))))],
	burbuja: [1.3, () => junta(...[0, 0.13, 0.22, 0.4, 0.52, 0.66, 0.9].map((d, i) => tras(d, (t: number) => Math.sin(T * (150 + i * 23) * t * (1 + t * 5)) * Math.min(1, t * 60) * ex(t, 17) * 0.8)), (t) => garganta(58 + 8 * Math.sin(t * 6), 13, 2.2)(t, null as never) * Math.min(1, t * 5) * ex(t, 1.8) * 0.4)],
	// La feria: el tambor que los apura, el chiflido del Globero y la risa de El Diablico.
	tambor: [0.95, () => junta(...[0, 0.16, 0.32, 0.56, 0.72].map((d, i) => tras(d, junta((t) => baja(t, i % 2 ? 290 : 210, i % 2 ? 150 : 88, 32) * ex(t, 15) * (i === 0 || i === 3 ? 1.1 : 0.7), ruido((t) => 1300 + 2600 * ex(t, 40), (t) => ex(t, 44) * 0.7)))))],
	chifla: [0.9, () => { const a = ruido(() => 3200, () => 1); return (t, z) => { const u = t < 0.36 ? t / 0.36 : (t - 0.42) / 0.48, f = t < 0.36 ? 1250 * t + 900 * t * t : 1900 * t - 760 * (t - 0.42) ** 2; return u < 0 || u > 1 ? 0 : (Math.sin(T * f + 0.5 * Math.sin(T * 6 * t)) * 0.7 + a(t, z) * 0.3) * Math.sin(u * 3.14); }; }],
	risa: [1.7, () => junta(...[0, 0.17, 0.33, 0.48, 0.63, 0.8, 1].map((d, i) => tras(d, (t: number) => garganta(150 - i * 9 - 130 * t, 31, 2.2)(t, null as never) * Math.min(1, t * 60) * ex(t, 12) * (0.75 - i * 0.05))), ...[0.02, 0.35, 0.65, 1].map((d) => tras(d, junta(clic(3100, 26, 0.12), clic(4300, 30, 0.1)))))],
	globo: [0.22, () => junta(ruido((t) => 1500 + 9000 * ex(t, 60), (t) => ex(t, 55) * 1.8), (t) => baja(t, 900, 240, 60) * ex(t, 44) * 0.9, tras(0.05, ruido(() => 2600, (t) => ex(t, 30) * 0.3)))],
	corcho: [0.16, () => junta((t) => baja(t, 760, 210, 46) * ex(t, 34) * 1.1, ruido((t) => 900 + 3600 * ex(t, 70), (t) => ex(t, 60) * 0.8))],
	prende: [1.5, () => { let f = 0; const r = ruido((t) => 500 + 900 * Math.min(1, t), (t) => Math.min(1, t * 3) * ex(Math.max(0, t - 0.8), 4) * 0.4); return junta((t) => { f += (48 + 120 * Math.min(1, t * 1.1)) / FS; return Math.tanh(Math.sin(T * f) * 2 + Math.sin(T * f * 2) * 0.7) * Math.min(1, t * 6) * Math.min(1, (1.5 - t) * 3) * 0.4; }, r, ...[523, 659, 784, 1047, 1319].map((q, i) => tras(0.12 + i * 0.1, bronce(q, 5, 0.34)))); }],
	apaga: [1.3, () => { let f = 0; return junta((t) => { f += (150 * ex(t, 1.8) + 24) / FS; return Math.tanh(Math.sin(T * f) * 2) * Math.min(1, t * 30) * Math.min(1, (1.3 - t) * 2) * 0.5; }, ...[784, 587, 440].map((q, i) => tras(i * 0.12, bronce(q, 6, 0.26)))); }],
	vuelo: [0.75, () => ruido((t) => 380 + 1500 * Math.sin(Math.min(1, t * 1.4) * 3.14), (t) => Math.sin(Math.min(1, t / 0.75) * 3.14) * 0.9)],
	// El farol: arde bajito, y cuando le queda poco se le oye el corazón.
	arde: [0.9, () => { let g = 0; const a = ruido(() => 2600, () => 1); return (t, z) => { if (z.n() < 0.0012) g = 0.5 + z.n(); g *= 0.994; return (a(t, z) * (0.12 + g) + Math.sin(T * 523 * t) * 0.05) * Math.sin(Math.min(1, t / 0.9) * 3.14); }; }],
	latido: [0.55, () => junta((t) => baja(t, 92, 42, 24) * ex(t, 13) * 1.2, tras(0.2, (t) => baja(t, 78, 38, 24) * ex(t, 14) * 0.9))],
	// Fondo. Los tres primeros se repiten sin que se note la costura.
	grillos: [4, () => (t) => { let s = 0; for (const [f, r, c, d] of [[4180, 31, 1, 0], [4610, 27, 0.75, 0.31], [3890, 34, 0.5, 0.62], [5030, 29, 1.25, 0.15]]) { const u = (t * c + d) % 1; if (u < 0.42) s += Math.sin(T * f * t) * Math.max(0, Math.sin(T * r * u)) * Math.sin((u / 0.42) * 3.14); } return s * 0.3; }],
	viento: [7, () => ruido((t) => 260 + 190 * Math.sin((t / 7) * T) + 90 * Math.sin((t / 7) * T * 3), (t) => 0.62 + 0.38 * Math.sin((t / 7) * T + 1))],
	mar: [8, () => { const a = ruido((t) => 380 + 900 * Math.max(0, Math.sin((t / 8) * T * 2)) ** 2, () => 1), b = ruido(() => 4200, () => 1); return (t, z) => { const o = Math.max(0, Math.sin((t / 8) * T * 2)) ** 2; return a(t, z) * (0.45 + 0.75 * o) + b(t, z) * o * 0.16; }; }],
	quebrada: [4, () => { const r = ruido((t) => 1500 + 500 * Math.sin(T * t * 0.5), () => 0.62), h = ruido(() => 420, () => 0.8); return (t, z) => { let s = r(t, z) + h(t, z); for (const [f, c, d] of [[610, 0.5, 0.1], [820, 0.8, 0.33], [980, 1, 0.71], [720, 0.667, 0.5]]) { const u = (t * (c === 0.667 ? 0.75 : c) + d) % 1; s += Math.sin(T * f * u * (1 + u * 1.5)) * ex(u, 22) * Math.min(1, u * 90) * 0.16; } return s; }; }],
	motor: [6, () => { const r = ruido((t) => 240 + 120 * Math.sin((t / 6) * T * 2), () => 0.5); return (t, z) => { let s = r(t, z) + (Math.sin(T * 58 * t) + 0.5 * Math.sin(T * 116 * t)) * (0.24 + 0.08 * Math.sin((t / 6) * T * 3)); for (const [d, f] of [[0.4, 1480], [2.4, 1320], [4.4, 1560]]) { const u = t - d; if (u > 0 && u < 0.5) s += Math.sin(T * (f * u + 90 * u * u)) * Math.sin((u / 0.5) * 3.14) ** 2 * 0.07; } return s; }; }],
	cajita: [3.4, () => junta(...[[0, 1319], [0.3, 1047], [0.6, 1319], [0.9, 1568], [1.5, 1397], [1.8, 1175], [2.1, 1245]].map(([d, f]) => tras(d, clic(f * 0.997 ** (d * 3), 4.5, 0.3))), ...[[0, 523], [0.9, 392], [1.5, 466]].map(([d, f]) => tras(d, clic(f, 3, 0.16))))],
	rana: [1, () => junta(...[0, 0.24, 0.5].map((d) => tras(d, (t: number) => Math.sin(T * (1150 * t + 900 * t * t)) * Math.sin(Math.min(1, t / 0.14) * 3.14) * 0.4)))],
	lamento: [2.4, () => (t) => (Math.sin(T * (430 * t - 38 * t * t) + 1.1 * Math.sin(T * 5.2 * t)) + 0.3 * Math.sin(T * 2 * (430 * t - 38 * t * t))) * Math.sin(Math.min(1, t / 2.3) * 3.14) * 0.34],
	buho: [1.6, () => junta(...[[0, 0.22], [0.42, 0.7]].map(([d, l]) => tras(d, (t: number) => Math.sin(T * (392 * t - 14 * t * t)) * Math.sin(Math.min(1, t / l) * 3.14) * 0.7)))],
	perro: [0.9, () => junta(...[0, 0.34].map((d) => tras(d, (t: number) => garganta(310 - 420 * t, 40, 1.2)(t, null as never) * Math.min(1, t * 60) * ex(t, 15) * 0.7)))],
	viga: [1.4, () => (t) => Math.sin(T * (190 + 60 * Math.sin(t * 5) + 30 * Math.sin(t * 13)) * t * 0.6) * Math.max(0, Math.sin(T * 23 * t)) ** 3 * Math.sin(Math.min(1, t / 1.4) * 3.14) * 0.6],
	boya: [2.6, () => junta(bronce(660, 2.2, 0.6), tras(0.9, bronce(587, 2.4, 0.4)))],
	barco: [2.8, () => (t) => Math.tanh((Math.sin(T * 98 * t) + Math.sin(T * 147 * t) * 0.7) * 1.4) * Math.min(1, t * 3) * Math.min(1, (2.8 - t) * 1.2) * 0.7]
};
/** Los que se repiten: la punta se mezcla con el principio. */
export const LAZOS = ['grillos', 'viento', 'mar', 'quebrada', 'motor'];
/** Fabrica una onda de a poco: suelta cada tanto para que el juego no se trabe. */
function* fabrica(n: string, semilla = 1): Generator<undefined, Float32Array> {
	const [dura, f] = RECETAS[n], o = f(), z = new Azar(semilla), d = new Float32Array(Math.floor(dura * FS));
	let pico = 0;
	for (let i = 0; i < d.length; i++) { const v = Math.tanh(o(i / FS, z) * 1.5); d[i] = v; const a = v < 0 ? -v : v; if (a > pico) pico = a; if ((i & 1023) === 1023) yield; }
	const sube = 0.9 / (pico || 1);
	if (LAZOS.includes(n)) { const c = Math.floor(0.4 * FS), r = d.slice(0, d.length - c); for (let i = 0; i < c; i++) { const k = i / c; r[i] = d[i] * Math.sqrt(k) + d[d.length - c + i] * Math.sqrt(1 - k); } for (let i = 0; i < r.length; i++) r[i] *= sube; return r; }
	const fin = 0.01 * FS;
	for (let i = 0; i < d.length; i++) d[i] *= sube * Math.min(1, (d.length - i) / fin);
	return d;
}
/** Fabrica una onda de una vez. Sirve para revisarla en las pruebas sin parlantes. */
export function fabricar(n: string, semilla = 1): Float32Array { const g = fabrica(n, semilla); for (;;) { const r = g.next(); if (r.done) return r.value; } }
export const SONIDOS = Object.keys(RECETAS);

let ctx: AudioContext | null = null, sale: GainNode, musica: GainNode, fondo: GainNode;
const listos = new Map<string, AudioBuffer>();
let volumen = 0.7, volMusica = 0.35, volAmbiente = 0.5;
const oido = { x: 0, y: 0, z: 0, giro: 0 };

/** Los navegadores solo dejan sonar después de un clic o un toque. */
export function despertar() {
	try {
		if (!ctx) {
			ctx = new AudioContext();
			sale = ctx.createGain();
			musica = ctx.createGain(); fondo = ctx.createGain();
			const c = ctx.createDynamicsCompressor();
			c.threshold.value = -14; c.ratio.value = 5; c.attack.value = 0.002; c.release.value = 0.12;
			sale.connect(c); musica.connect(c); fondo.connect(c); c.connect(ctx.destination);
			ponerVolumen(volumen, volMusica, volAmbiente);
			// Hay navegadores que no despiertan a la primera: se insiste con cada toque hasta que suene.
			for (const q of ['pointerup', 'touchend', 'keydown'] as const) addEventListener(q, () => { if (!dormido && ctx?.state === 'suspended') void ctx.resume().catch(() => {}); }, { passive: true });
			// Primero lo que suena al primer golpe; el resto, de a poquitos entre cuadro y cuadro.
			const l = [...SONIDOS]; let va: { n: string; g: ReturnType<typeof fabrica> } | null = null; guardar('mazazo', fabricar('mazazo'));
			const sigueFabricando = () => {
				for (const t = performance.now(); performance.now() - t < 5; ) {
					if (!va) { const n = l.shift(); if (!n) return; if (listos.has(n)) continue; va = { n, g: fabrica(n) }; }
					const r = va.g.next(); if (r.done) { if (!listos.has(va.n)) guardar(va.n, r.value); va = null; }
				}
				setTimeout(sigueFabricando, 6);
			};
			sigueFabricando();
		}
		dormido = false; void ctx.resume().catch(() => {});
	} catch { ctx = null; }
}
export function ponerVolumen(v: number, m: number, a: number) { volumen = v; volMusica = m; volAmbiente = a; if (ctx) { sale.gain.value = v * v; musica.gain.value = m * m * 0.75; fondo.gain.value = a * a; } }
let dormido = false;
export const dormir = () => { dormido = true; void ctx?.suspend().catch(() => {}); };

function guardar(n: string, d: Float32Array): AudioBuffer { const b = ctx!.createBuffer(1, d.length, FS); b.getChannelData(0).set(d); listos.set(n, b); return b; }
const bufer = (n: string): AudioBuffer => listos.get(n) ?? guardar(n, fabricar(n));
export function oir(x: number, y: number, z: number, giro: number) { oido.x = x; oido.y = y; oido.z = z; oido.giro = giro; }

export function sonar(n: string, v = 1, donde?: { x: number; y: number; z: number }, tono = 1, cuando = 0, alMusica = false, alFondo = false) {
	if (!ctx || ctx.state !== 'running' || (!volumen && !alMusica && !alFondo)) return;
	// La música y el fondo esperan a estar listos: nunca vale la pena trabar el juego por ellos.
	if ((alMusica || alFondo) && !listos.has(n)) return;
	let pan = 0, corte = 0, atras = 0;
	if (donde) {
		const dx = donde.x - oido.x, dy = donde.y - oido.y, dz = donde.z - oido.z, d = Math.hypot(dx, dy, dz);
		v *= 1 / (1 + (d / 9) ** 1.5);
		if (v < 0.006) return;
		if (d > 0.5) pan = ((dx * Math.cos(oido.giro) - dz * Math.sin(oido.giro)) / d) * 0.8;
		corte = d; atras = d > 1 ? Math.max(0, (dx * Math.sin(oido.giro) + dz * Math.cos(oido.giro)) / d) : 0;
	}
	const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner();
	s.buffer = bufer(n);
	s.playbackRate.value = alMusica ? tono : tono * (0.96 + Math.random() * 0.08);
	g.gain.value = v;
	p.pan.value = pan;
	let u: AudioNode = s;
	// Lejos se pierde el brillo, y lo que viene de atrás suena más tapado: así se sabe de dónde es.
	if (corte > 8 || atras > 0.2) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.max(700, (14000 / (1 + corte / 9)) * (1 - 0.72 * atras)); u.connect(f); u = f; }
	u.connect(g).connect(p).connect(alMusica ? musica : alFondo ? fondo : sale);
	s.start(cuando);
}

// ── La música ─────────────────────────────────────────────────────────────────────────────────────
let suena: ClaveTema = 'plaza', paso = 0, sigue = 0, siento = 0;
/** Se llama en cada cuadro: adelanta un pelo de música. El tema cambia al empezar un compás, salvo si sale el jefe. */
export function tocar(tema: ClaveTema, fuerza: number) {
	if (!ctx || ctx.state !== 'running' || !volMusica) return;
	if (sigue < ctx.currentTime - 0.3) { sigue = ctx.currentTime + 0.05; paso = 0; suena = tema; }
	while (sigue < ctx.currentTime + 0.12) {
		let t = TEMAS[suena];
		if (tema !== suena && (paso % t.pasos === 0 || tema === 'pala' || tema === 'capitan' || tema === 'tuli' || tema === 'diablico')) { suena = tema; t = TEMAS[tema]; paso = 0; siento = Math.min(siento, 0.6); }
		// El peligro sube rápido y baja despacio, y solo se mide en cada tiempo: así la música no tartamudea.
		if (paso % 4 === 0) siento += (fuerza - siento) * (fuerza > siento ? 0.45 : 0.08);
		for (const n of notasDe(t, paso, siento)) sonar(n.ins, n.vol, undefined, n.tono, sigue, true);
		sigue += segundosPaso(t); paso++;
	}
}

// ── El ambiente ───────────────────────────────────────────────────────────────────────────────────
const LUGAR: Record<ClaveMapa, { lazos: [string, number][]; sueltos: string[] }> = { plaza: { lazos: [['grillos', 0.5], ['viento', 0.45]], sueltos: ['buho', 'perro', 'viga'] }, puerto: { lazos: [['mar', 0.8], ['viento', 0.3]], sueltos: ['boya', 'viga', 'barco'] }, cafetal: { lazos: [['grillos', 0.4], ['quebrada', 0.5]], sueltos: ['buho', 'rana', 'lamento'] }, feria: { lazos: [['motor', 0.55], ['grillos', 0.28]], sueltos: ['cajita', 'viga', 'cajita', 'perro'] } };
let lugar: ClaveMapa | '' = '', lazos: { s: AudioBufferSourceNode; g: GainNode }[] = [], suelto = 6;
/** Lo que se oye de fondo en cada mapa, y de vez en cuando algo lejos. Con la pelea encima se aparta. */
export function ambientar(mapa: ClaveMapa, dt: number, apuro: number) {
	if (!ctx || ctx.state !== 'running' || !volAmbiente) return;
	if (lugar !== mapa && listos.has(LUGAR[mapa].lazos[0][0]) && listos.has(LUGAR[mapa].lazos[1][0])) {
		const ya = ctx.currentTime; for (const l of lazos) { l.g.gain.setTargetAtTime(0, ya, 0.4); l.s.stop(ya + 2.5); }
		lugar = mapa; lazos = LUGAR[mapa].lazos.map(([n, v]) => { const s = ctx!.createBufferSource(), g = ctx!.createGain(); s.buffer = bufer(n); s.loop = true; g.gain.value = 0; g.gain.setTargetAtTime(v, ya, 1.2); s.connect(g).connect(fondo); s.start(); return { s, g }; });
	}
	fondo.gain.setTargetAtTime(volAmbiente ** 2 * (1 - 0.55 * apuro), ctx.currentTime, 0.5);
	if ((suelto -= dt) > 0) return; suelto = 7 + Math.random() * 11;
	const a = Math.random() * 6.28, l = LUGAR[mapa].sueltos; sonar(l[Math.floor(Math.random() * l.length)], 0.85, { x: oido.x + Math.cos(a) * 9, y: 3, z: oido.z + Math.sin(a) * 9 }, 1, 0, false, true);
}
