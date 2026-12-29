// Pixel art hecho con código, sobre las cajas del 3D: cada textura se pinta al abrir y no se descarga nada.
// El lienzo viene de Pumzaka. En estas texturas el alfa dice cuánto alumbra un píxel: 255 nada, 0 del todo.
import { Azar } from '../nucleo/azar';

export type RGB = readonly [number, number, number];
export const hex = (n: number): RGB => [(n >> 16) & 255, (n >> 8) & 255, n & 255];

/** Letras de 5 × 5, una fila por número en base 32. */
const LETRAS: Record<string, string> = {
	A: 'ehvhh', B: 'uhuhu', C: 'fgggf', D: 'uhhhu', E: 'vgugv', F: 'vgugg', G: 'fgjhf', H: 'hhvhh', I: 'e444e', J: '7222c', K: 'hioih', L: 'ggggv', M: 'hrlhh', N: 'hpljh', O: 'ehhhe', P: 'uhugg', Q: 'ehlid', R: 'uhuih', S: 'fge1u',
	T: 'v4444', U: 'hhhhe', V: 'hhha4', W: 'hhlrh', X: 'ha4ah', Y: 'ha444', Z: 'v248v', '0': 'ejlpe', '1': '4c44e', '2': 'u1egv', '3': 'u1e1u', '4': 'hhv11', '5': 'vgu1u', '6': 'eguhe', '7': 'v1244', '8': 'ehehe', '9': 'ehf1e', '-': '00e00', '!': '44404', '.': '00004', ' ': '00000'
};

export class Lienzo {
	readonly d: Uint8Array;
	constructor(readonly w: number, readonly h: number, base: RGB = [255, 255, 255], alfa = 255) {
		this.d = new Uint8Array(w * h * 4);
		for (let i = 0; i < w * h; i++) this.d.set([base[0], base[1], base[2], alfa], i * 4);
	}
	/** Y cuenta desde abajo, como en las texturas. */
	px(x: number, y: number, c: RGB, a = 255) {
		x = ((Math.floor(x) % this.w) + this.w) % this.w;
		y = Math.floor(y);
		if (y < 0 || y >= this.h) return;
		const i = (y * this.w + x) * 4;
		this.d[i] = c[0]; this.d[i + 1] = c[1]; this.d[i + 2] = c[2]; this.d[i + 3] = a;
	}
	caja(x: number, y: number, w: number, h: number, c: RGB, a = 255) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c, a); }
	/** Aclara u oscurece lo que ya está. */
	luz(x: number, y: number, w: number, h: number, k: number) {
		for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
			if (j < 0 || j >= this.h) continue;
			const q = (j * this.w + ((i % this.w) + this.w) % this.w) * 4;
			for (let c = 0; c < 3; c++) this.d[q + c] = Math.max(0, Math.min(255, this.d[q + c] * k));
		}
	}
	texto(x: number, y: number, s: string, c: RGB, escala = 1, a = 255) {
		for (const l of s.toUpperCase()) {
			const f = LETRAS[l] ?? '00000';
			for (let r = 0; r < 5; r++) { const v = parseInt(f[r], 32); for (let b = 0; b < 5; b++) if (v & (16 >> b)) this.caja(x + b * escala, y + (4 - r) * escala, escala, escala, c, a); }
			x += 6 * escala;
		}
	}
	/** Dibujo por filas: cada letra es un color de la paleta y el espacio no pinta. */
	sello(x: number, y: number, filas: string[], paleta: Record<string, RGB>, a = 255) {
		filas.forEach((f, r) => [...f].forEach((l, i) => { if (paleta[l]) this.px(x + i, y + filas.length - 1 - r, paleta[l], a); }));
	}
}

const gris = (v: number): RGB => [v, v, v];
/** Ruido de manchas que se repite sin costura, en tres tonos. */
function manchas(l: Lienzo, z: Azar, n: number, tam: number, k: number) {
	for (let i = 0; i < n; i++) {
		const x = z.entero(l.w), y = z.entero(l.h), r = 1 + z.entero(tam);
		for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + z.entero(3) - 1) l.luz(x + i, (y + j + l.h) % l.h, 1, 1, k);
	}
}


const V = 255, LUZ = 60;
/** Marco de luz y sombra: lo que hace que un píxel parezca tallado. */
function relieve(l: Lienzo, x: number, y: number, w: number, h: number, a = 1.16, b = 0.72) { l.luz(x, y + h - 1, w, 1, a); l.luz(x, y, 1, h, a * 0.97); l.luz(x, y, w, 1, b); l.luz(x + w - 1, y, 1, h, b * 1.08); }
function sucio(l: Lienzo, z: Azar, n: number, a = 0.86, b = 1.12) { for (let i = 0; i < n; i++) l.luz(z.entero(l.w), z.entero(l.h), 1, 1, z.entre(a, b)); }
/** Repello que se cayó y deja ver el ladrillo. */
function pelado(l: Lienzo, z: Azar, x: number, y: number, r: number) {
	for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i * 0.6 + j * j < r * r * z.entre(0.6, 1.1)) {
		const u = x + i, v = y + j; if (u < 0 || v < 0 || u >= l.w || v >= l.h) continue;
		const junta = v % 4 === 0 || (u + ((v >> 2) & 1) * 3) % 7 === 0, k = z.entre(0.85, 1.1);
		l.px(u, v, junta ? [120, 104, 104] : [176 * k, 92 * k, 74 * k]);
	}
}
function ventana(l: Lienzo, x: number, y: number, w: number, h: number, marco: RGB, prendida: boolean) {
	l.caja(x - 2, y - 2, w + 4, h + 4, marco); relieve(l, x - 2, y - 2, w + 4, h + 4);
	l.caja(x, y, w, h, prendida ? [255, 196, 96] : [38, 34, 62], prendida ? LUZ : V);
	if (prendida) { l.caja(x, y, w, 3, [255, 150, 70], LUZ); l.caja(x + 2, y, 3, h >> 1, [150, 84, 60], V); } else { l.luz(x, y + h - 4, w >> 1, 4, 1.5); for (let i = 0; i < h; i += 5) l.caja(x, y + i, w, 2, [96, 70, 60]); }
	l.caja(x + (w >> 1), y, 1, h, marco); l.caja(x, y + (h >> 1), w, 1, marco);
	l.caja(x - 3, y - 4, w + 6, 2, marco); l.luz(x - 3, y - 4, w + 6, 1, 0.6);
}
function porton(l: Lienzo, x: number, w: number, h: number, c: RGB) {
	l.caja(x - 2, 0, w + 4, h + 2, [92, 74, 78]); relieve(l, x - 2, 0, w + 4, h + 2);
	l.caja(x, 0, w, h, c); for (let i = 0; i < w; i += 4) { l.luz(x + i, 0, 1, h, 0.62); l.luz(x + i + 1, 0, 1, h, 1.14); }
	for (const y of [5, h - 8]) { l.caja(x + 1, y, w - 2, 2, [70, 60, 72]); l.luz(x + 1, y + 1, w - 2, 1, 1.4); }
	l.caja(x + w - 5, h >> 1, 2, 3, [232, 190, 90]);
}
function rayas(c: RGB): Lienzo { const l = new Lienzo(64, 64, [244, 230, 210]), z = new Azar(19); for (let i = 0; i < 4; i++) { l.caja(i * 16, 0, 8, 64, c); for (const [x, k] of [[0, 0.8], [1, 0.92], [4, 1.1], [5, 1.08], [7, 0.82]]) { l.luz(i * 16 + x, 0, 1, 64, k); l.luz(i * 16 + 8 + x, 0, 1, 64, k); } } l.luz(0, 0, 64, 5, 0.72); manchas(l, z, 10, 5, 0.92); sucio(l, z, 420, 0.9, 1.06); return l; }
const COLORES: [RGB, RGB, RGB][] = [[[232, 128, 116], [250, 232, 206], [64, 124, 120]], [[96, 172, 168], [246, 226, 190], [150, 72, 66]], [[240, 190, 104], [250, 236, 214], [70, 98, 150]], [[176, 142, 206], [248, 230, 214], [84, 128, 92]]];

const PINTAR = {
	/** Adoquines de la plaza, en abanico corrido, con musgo en las juntas. */
	adoquin() {
		const l = new Lienzo(128, 128, [70, 66, 88]), z = new Azar(3);
		for (let f = 0; f < 16; f++) for (let c = 0; c < 9; c++) {
			const x = c * 14.22 + (f % 2 ? 7 : 0), w = 13, k = z.entre(0.82, 1.14), t: RGB = z.n() < 0.16 ? [150 * k, 128 * k, 132 * k] : z.n() < 0.2 ? [112 * k, 118 * k, 146 * k] : [128 * k, 120 * k, 140 * k];
			l.caja(x, f * 8 + 1, w, 7, t); relieve(l, Math.floor(x), f * 8 + 1, w, 7, 1.16, 0.74);
			l.px(x, f * 8 + 1, [70, 66, 88]); l.px(x + w - 1, f * 8 + 7, [84, 80, 104]);
			if (z.n() < 0.22) for (let i = 0; i < 6; i++) l.px(x + z.entero(w), f * 8, [74, 106, 84]);
			if (z.n() < 0.1) { let a = x + 3; for (let i = 0; i < 5; i++) { l.px(a, f * 8 + 2 + i, [78, 74, 96]); a += z.entero(3) - 1 + 0.5; } }
		}
		sucio(l, z, 1400, 0.9, 1.08);
		return l;
	},
	pasto() {
		const l = new Lienzo(64, 64, [66, 98, 84]), z = new Azar(12);
		manchas(l, z, 26, 6, 0.88); manchas(l, z, 16, 4, 1.12);
		for (let i = 0; i < 420; i++) { const x = z.entero(64), y = z.entero(62); l.px(x, y, [58, 90, 80]); l.px(x, y + 1, [96, 138, 98]); }
		for (let i = 0; i < 9; i++) { const x = z.entero(62), y = z.entero(62); l.px(x, y, z.n() < 0.5 ? [250, 178, 70] : [214, 140, 240]); l.px(x + 1, y, [255, 214, 120]); }
		return l;
	},
	tierra() { const l = new Lienzo(64, 64, [112, 86, 92]), z = new Azar(31); manchas(l, z, 24, 7, 0.9); manchas(l, z, 18, 5, 1.1); sucio(l, z, 900); for (let i = 0; i < 20; i++) { const x = z.entero(60), y = z.entero(60); l.caja(x, y, 3, 2, [150, 134, 144]); l.luz(x, y, 3, 1, 0.7); } return l; },
	teja() {
		const l = new Lienzo(64, 64, [150, 70, 70]), z = new Azar(5);
		for (let f = 0; f < 8; f++) for (let c = 0; c < 8; c++) { const k = z.entre(0.8, 1.12), x = c * 8 + (f % 2 ? 4 : 0); for (let i = 0; i < 8; i++) { const s = [0.7, 0.95, 1.18, 1.22, 1.08, 0.94, 0.78, 0.6][i]; for (let h = 0; h < 8; h++) l.px(x + i, f * 8 + h, [178 * k * s, 86 * k * s, 78 * k * s]); } l.luz((x) & 63, f * 8, 8, 1, 0.5); l.luz(x & 63, f * 8 + 1, 8, 1, 1.2); }
		manchas(l, z, 7, 4, 0.86);
		return l;
	},
	madera() {
		const l = new Lienzo(64, 64, [150, 104, 72]), z = new Azar(9);
		for (let y = 0; y < 64; y += 8) { const k = z.entre(0.82, 1.12); l.luz(0, y, 64, 8, k); l.luz(0, y, 64, 1, 0.48); l.luz(0, y + 7, 64, 1, 1.2); for (let i = 0; i < 9; i++) l.luz(z.entero(64), y + 1 + z.entero(6), 5 + z.entero(12), 1, 0.84); const n = z.entero(60); l.caja(n, y + 3, 3, 2, [96, 62, 48]); l.px(6, y + 4, [220, 214, 226]); l.px(58, y + 4, [220, 214, 226]); }
		return l;
	},
	piedra() {
		const l = new Lienzo(64, 64, [92, 88, 112]), z = new Azar(17);
		let y = 0; while (y < 64) { const h = y > 48 ? 64 - y : 10 + z.entero(5); let x = z.entero(8); const x0 = x; while (x < x0 + 64) { const w = Math.min(x0 + 64 - x, 10 + z.entero(11)), k = z.entre(0.84, 1.12); for (let j = 1; j < h; j++) for (let i = 1; i < w; i++) l.px(x + i, y + j, [142 * k, 134 * k, 158 * k]); for (let i = 1; i < w; i++) { l.luz((x + i) & 63, y + h - 1, 1, 1, 1.2); l.luz((x + i) & 63, y + 1, 1, 1, 0.76); } x += w; } y += h; }
		sucio(l, z, 800, 0.88, 1.1); return l;
	},
	/** Tierra roja del cafetal, con hojarasca, piedritas y monte bajo. */
	surco() {
		const l = new Lienzo(128, 128, [104, 76, 70]), z = new Azar(83); manchas(l, z, 60, 8, 0.88); manchas(l, z, 40, 6, 1.1); sucio(l, z, 2400, 0.86, 1.12);
		for (let i = 0; i < 130; i++) { const x = z.entero(128), y = z.entero(126), c: RGB = [[74, 112, 70], [92, 132, 78], [150, 104, 66], [122, 84, 58]][z.entero(4)] as unknown as RGB; l.caja(x, y, 3, 1, c); l.px(x + 1, y + 1, c); l.luz(x, y, 3, 1, 0.82); }
		for (let i = 0; i < 46; i++) { const x = z.entero(128), y = z.entero(120), h = 2 + z.entero(4); for (let k = 0; k < 3; k++) for (let j = 0; j < h - (k % 2); j++) l.px(x + k * 2 - 2 + (k - 1) * (j > 2 ? 1 : 0), y + j, j > h - 2 ? [122, 162, 92] : [70, 108, 70]); }
		return l;
	},
	/** Patio de secado: cemento con el grano tendido en camas y rayado con el rastrillo. */
	secado() {
		const l = new Lienzo(128, 128, [150, 138, 142]), z = new Azar(37); manchas(l, z, 40, 7, 0.94); sucio(l, z, 1500, 0.92, 1.07); for (const q of [0, 64]) { l.luz(0, q, 128, 1, 0.6); l.luz(q, 0, 1, 128, 0.6); l.luz(0, q + 1, 128, 1, 1.12); l.luz(q + 1, 0, 1, 128, 1.12); }
		const G: RGB[] = [[196, 158, 104], [176, 136, 86], [214, 178, 124], [158, 112, 74], [186, 84, 66]];
		for (const [X, Y] of [[0, 0], [64, 64]]) for (let y = 6; y < 58; y++) for (let x = 6; x < 58; x++) { if (Math.min(x - 6, 57 - x, y - 6, 57 - y) < z.entero(4)) continue; const k = y % 5 === 0 ? 0.74 : y % 5 === 1 ? 1.08 : 1, c = G[z.n() < 0.06 ? 4 : z.entero(4)]; l.px(X + x, Y + y, [c[0] * k, c[1] * k, c[2] * k]); }
		for (let i = 0; i < 60; i++) l.px(z.entero(128), z.entero(128), G[z.entero(5)]);
		return l;
	},
	estuco() { const l = new Lienzo(64, 64, [214, 206, 214]), z = new Azar(6); manchas(l, z, 18, 6, 0.94); manchas(l, z, 9, 4, 1.05); sucio(l, z, 500, 0.92, 1.06); pelado(l, z, 14, 16, 7); pelado(l, z, 46, 44, 5); return l; },
	/** Cuatro fachadas en una hoja: cada casa toma la suya. */
	casas() {
		const l = new Lienzo(256, 128, [200, 180, 180]), z = new Azar(21);
		COLORES.forEach(([pared, borde, puerta], n) => {
			const X = (n % 2) * 128, Y = n > 1 ? 64 : 0, q = new Lienzo(128, 64, pared);
			manchas(q, z, 16, 6, 0.93); manchas(q, z, 10, 5, 1.06); sucio(q, z, 700, 0.93, 1.06);
			q.caja(0, 0, 128, 11, [puerta[0] * 0.8, puerta[1] * 0.8, puerta[2] * 0.8]); q.luz(0, 10, 128, 1, 1.35); q.luz(0, 0, 128, 3, 0.66); sucio(q, z, 160);
			q.caja(0, 58, 128, 6, borde); q.luz(0, 58, 128, 1, 0.62);
			for (const x of [0, 122]) { q.caja(x, 0, 6, 64, borde); relieve(q, x, 0, 6, 64, 1.08, 0.78); }
			for (let i = 0; i < 4; i++) pelado(q, z, 10 + z.entero(108), 13 + z.entero(36), 3 + z.entero(4));
			for (let i = 0; i < 16; i++) { const x = 6 + z.entero(116); q.luz(x, 58 - 6 - z.entero(14), 1, 6 + z.entero(10), 0.84); }
			if (n % 2) { porton(q, 54, 20, 38, puerta); ventana(q, 20, 20, 16, 20, borde, n === 1); ventana(q, 92, 20, 16, 20, borde, n === 3); }
			else { porton(q, 18, 18, 38, puerta); ventana(q, 54, 20, 18, 20, borde, n === 0); ventana(q, 92, 20, 18, 20, borde, n === 2); q.caja(50, 14, 26, 3, [120, 84, 66]); for (let i = 0; i < 9; i++) { q.px(51 + i * 3, 17, [90, 140, 90]); q.px(51 + i * 3, 18, i % 2 ? [250, 160, 70] : [226, 110, 150]); } }
			for (let y = 0; y < 64; y++) for (let x = 0; x < 128; x++) { const i = (y * 128 + x) * 4; l.px(X + x, Y + y, [q.d[i], q.d[i + 1], q.d[i + 2]], q.d[i + 3]); }
		});
		return l;
	},
	iglesia() {
		const l = new Lienzo(128, 128, [226, 218, 226]), z = new Azar(44);
		manchas(l, z, 34, 7, 0.94); sucio(l, z, 1600, 0.93, 1.05);
		for (let i = 0; i < 6; i++) pelado(l, z, 8 + z.entero(112), 14 + z.entero(90), 4 + z.entero(4));
		l.caja(0, 0, 128, 12, [124, 112, 140]); l.luz(0, 11, 128, 1, 1.3);
		for (const x of [0, 26, 94, 120]) { l.caja(x, 12, 8, 104, [206, 194, 208]); relieve(l, x, 12, 8, 104, 1.12, 0.7); }
		l.caja(0, 76, 128, 5, [190, 176, 198]); relieve(l, 0, 76, 128, 5); l.caja(0, 116, 128, 12, [190, 176, 198]); relieve(l, 0, 116, 128, 12);
		// Puerta en arco y rosetón encendido con la llama violeta.
		for (let y = 0; y < 60; y++) for (let x = 44; x < 84; x++) { const d = y < 40 ? 0 : Math.hypot(x - 63.5, y - 40); if (d < 20) l.px(x, y, d > 17 || x < 47 || x > 80 ? [150, 132, 160] : (x - 47) % 5 === 0 ? [70, 42, 48] : [120, 72, 66]); }
		l.caja(63, 0, 2, 56, [50, 30, 40]); for (const y of [12, 34]) l.caja(48, y, 32, 2, [64, 58, 78]);
		for (let y = -13; y <= 13; y++) for (let x = -13; x <= 13; x++) { const d = Math.hypot(x, y), a = Math.atan2(y, x); if (d < 13) l.px(63 + x, 97 + y, d > 10.5 ? [150, 132, 160] : Math.abs(Math.sin(a * 4)) < 0.24 || d < 2.2 ? [110, 92, 130] : d > 6 ? [214, 120, 255] : [255, 206, 250], d > 10.5 || Math.abs(Math.sin(a * 4)) < 0.24 ? V : LUZ); }
		return l;
	},
	/** El bus, pintado como los de antes: colores, llamas y su nombre en letrero. */
	bus() {
		const l = new Lienzo(128, 48, [214, 60, 66]), z = new Azar(8);
		l.caja(0, 0, 128, 8, [58, 44, 72]); for (let x = 0; x < 128; x++) { const h = 6 + Math.abs(((x * 3) % 26) - 13) * 0.7 + z.entero(3); for (let y = 8; y < 8 + h; y++) l.px(x, y, y < 8 + h * 0.4 ? [255, 226, 110] : y < 8 + h * 0.75 ? [255, 160, 64] : [240, 96, 60]); }
		l.caja(0, 26, 128, 15, [46, 40, 72]); for (let i = 0; i < 8; i++) { l.caja(3 + i * 16, 27, 12, 13, i % 3 === 1 ? [120, 200, 214] : [62, 62, 104]); l.luz(3 + i * 16, 36, 7, 3, 1.5); relieve(l, 3 + i * 16, 27, 12, 13, 1.2, 0.7); }
		l.caja(0, 41, 128, 7, [84, 190, 180]); l.luz(0, 41, 128, 1, 0.6); l.luz(0, 47, 128, 1, 1.2);
		l.texto(20, 17, 'LA LLAMA', [255, 246, 220], 1); l.texto(72, 17, 'VIOLETA', [246, 200, 255], 1);
		for (const x of [22, 104]) for (let y = -9; y <= 9; y++) for (let i = -9; i <= 9; i++) { const d = Math.hypot(i, y); if (d < 9 && y + 4 >= -4) l.px(x + i, 4 + y, d < 3.4 ? [230, 230, 240] : d < 5 ? [150, 146, 164] : [34, 28, 44]); }
		sucio(l, z, 500, 0.88, 1.08); return l;
	},
	/** Losa de muelle: juntas, parches y manchas de aceite. */
	concreto() {
		const l = new Lienzo(128, 128, [112, 108, 130]), z = new Azar(52); manchas(l, z, 60, 8, 0.93); manchas(l, z, 44, 6, 1.07); sucio(l, z, 2200, 0.9, 1.1);
		for (const a of [0, 64]) { l.luz(0, a, 128, 1, 0.55); l.luz(0, a + 1, 128, 1, 1.18); l.luz(a, 0, 1, 128, 0.55); l.luz(a + 1, 0, 1, 128, 1.14); }
		for (let i = 0; i < 5; i++) { const x = z.entero(100), y = z.entero(100), w = 10 + z.entero(16), h = 6 + z.entero(10); l.luz(x, y, w, h, 0.84); relieve(l, x, y, w, h, 1.06, 0.86); }
		for (let i = 0; i < 9; i++) { let x = z.entero(128), y = z.entero(128); for (let k = 0; k < 16; k++) { l.luz(x & 127, y & 127, 1, 1, 0.62); x += z.entero(3) - 1; y += z.entero(2); } }
		for (let i = 0; i < 4; i++) { const x = z.entero(128), y = z.entero(128); for (let k = 0; k < 90; k++) { const a = z.entre(0, 6.28), r = z.n() * 9; l.luz((x + Math.cos(a) * r) & 127, (y + Math.sin(a) * r * 0.7) & 127, 1, 1, 0.72); } }
		return l;
	},
	/** Lámina acanalada, clara para que cada contenedor la tiña. Va con sus esquineros y su óxido. */
	contenedor() {
		const l = new Lienzo(128, 64, [214, 210, 222]), z = new Azar(77);
		for (let x = 0; x < 128; x++) l.luz(x, 0, 1, 64, [1.12, 1.12, 1.04, 0.84, 0.66, 0.66, 0.86, 1.02][x % 8]);
		for (const y of [0, 58]) { l.caja(0, y, 128, 6, [196, 192, 206]); relieve(l, 0, y, 128, 6, 1.2, 0.6); } for (const x of [0, 122]) { l.caja(x, 0, 6, 64, [196, 192, 206]); relieve(l, x, 0, 6, 64, 1.18, 0.6); }
		for (let i = 0; i < 26; i++) { const x = z.entero(124), y = 6 + z.entero(50), h = 2 + z.entero(12); for (let j = 0; j < h; j++) if (y - j > 0) l.px(x + (z.n() < 0.25 ? 1 : 0), y - j, [168, 116, 96]); }
		l.caja(74, 26, 40, 20, [236, 232, 240]); l.texto(77, 38, 'ZDK', [120, 112, 140], 1); l.texto(77, 30, '7031', [120, 112, 140], 1); sucio(l, z, 700, 0.88, 1.08); return l;
	},
	/** Agua de noche: rizos anchos con la luna rota encima. */
	agua() { const l = new Lienzo(64, 64, [38, 44, 96]), z = new Azar(61); manchas(l, z, 20, 7, 0.88); for (let i = 0; i < 60; i++) { const x = z.entero(64), y = z.entero(64), w = 5 + z.entero(13), c: RGB = z.n() < 0.3 ? [150, 146, 226] : [74, 88, 164]; for (let k = 0; k < w; k++) l.px((x + k) & 63, (y + (k > w * 0.3 && k < w * 0.7 ? 1 : 0)) & 63, c); } return l; },
	/** Aserrín de feria: pisado, con paja, confeti, vasos aplastados y boletos rotos. */
	aserrin() {
		const l = new Lienzo(128, 128, [128, 98, 98]), z = new Azar(71); manchas(l, z, 60, 8, 0.9); manchas(l, z, 44, 6, 1.1); sucio(l, z, 2600, 0.86, 1.14);
		for (let i = 0; i < 260; i++) { const x = z.entero(128), y = z.entero(128), c: RGB = z.n() < 0.5 ? [186, 150, 112] : [98, 72, 78]; for (let k = 0; k < 2 + z.entero(3); k++) l.px(x + k, (y + (k >> 1) * (i % 2)) & 127, c); }
		const F: RGB[] = [[255, 98, 122], [255, 200, 74], [92, 214, 190], [188, 120, 255], [255, 160, 74], [110, 176, 255], [246, 236, 220]];
		for (let i = 0; i < 150; i++) { const x = z.entero(128), y = z.entero(127), c = F[z.entero(7)]; l.px(x, y, c); if (i % 3 === 0) l.px(x + 1, y, c); if (i % 5 === 0) l.px(x, y + 1, c); }
		for (let i = 0; i < 7; i++) { const x = z.entero(120), y = z.entero(122), c = F[z.entero(7)]; l.caja(x, y, 6, 3, c); relieve(l, x, y, 6, 3, 1.12, 0.7); l.caja(x + 2, y, 1, 3, [120, 92, 96]); }
		for (let i = 0; i < 9; i++) { const x = z.entero(118), y = z.entero(118); l.luz(x, y, 4, 6, 0.86); l.luz(x, y + 7, 3, 2, 0.84); }
		return l;
	},
	/** Lona rayada de toldo, con sus pliegues. */
	lona() { return rayas([206, 58, 70]); },
	lona2() { return rayas([46, 146, 142]); },
	penca() { const l = new Lienzo(64, 64, [150, 116, 74]), z = new Azar(27); for (let y = 0; y < 64; y += 8) { l.luz(0, y, 64, 2, 0.6); for (let i = 0; i < 40; i++) { const x = z.entero(64), h = 5 + z.entero(6), c: RGB = [[186, 150, 92], [150, 112, 66], [122, 90, 60], [204, 172, 112]][z.entero(4)] as unknown as RGB; for (let k = 0; k < h; k++) l.px(x + (k > 4 ? 1 : 0), (y + k) & 63, c); } } return l; },
	/** Piso del baile: cuadros de color que alumbran. */
	baile() { const l = new Lienzo(64, 64, [30, 24, 50]), F: RGB[] = [[255, 90, 130], [255, 196, 74], [80, 214, 200], [176, 110, 255], [90, 150, 255]]; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const c = F[(i * 2 + j * 3) % 5], v = (i + j) % 2; l.caja(i * 16 + 1, j * 16 + 1, 14, 14, v ? c : [c[0] * 0.4, c[1] * 0.4, c[2] * 0.4], v ? 90 : 190); l.luz(i * 16 + 3, j * 16 + 9, 6, 4, 1.25); } return l; },
	/** Los letreros de la Feria, uno por fila, con sus bombillos en la orilla. */
	letreros() {
		const l = new Lienzo(128, 128, [38, 28, 66]); ['LA FERIA', 'TIRO AL BLANCO', 'BOLETOS', 'EL BAILE', 'FONDA LOLA', 'FONDA TITO', 'RASPAO', 'TAGADA'].forEach((s, i) => {
			const y = i * 16, c: RGB = [[255, 214, 110], [255, 120, 140], [110, 230, 210], [214, 150, 255]][i % 4] as unknown as RGB, k = s.length < 9 ? 2 : 1, w = s.length * 6 * k - k, x = (128 - w) >> 1;
			l.caja(0, y, 128, 16, i % 2 ? [58, 36, 84] : [44, 32, 78]); for (let b = 1; b < 128; b += 5) for (const h of [y, y + 14]) l.caja(b, h, 2, 2, b % 2 ? [255, 236, 170] : [255, 170, 120], LUZ); l.texto(x + 1, y + (k > 1 ? 3 : 5) - 1, s, [16, 10, 30], k); l.texto(x, y + (k > 1 ? 3 : 5), s, c, k, LUZ);
		}); return l;
	},
	zinc() { const l = new Lienzo(64, 64, [176, 168, 190]), z = new Azar(15); for (let x = 0; x < 64; x++) l.luz(x, 0, 1, 64, [1.14, 1.04, 0.9, 0.74, 0.8, 0.96, 1.06, 1.14][x % 8]); for (let i = 0; i < 14; i++) { const x = z.entero(60), y = z.entero(50), h = 3 + z.entero(12); for (let j = 0; j < h; j++) l.px(x + (z.n() < 0.3 ? 1 : 0), y + j, [150, 92, 76]); } return l; }
};
export type NombreTextura = keyof typeof PINTAR;
export const pintar = (n: NombreTextura): Lienzo => PINTAR[n]();

/** Detalle de los cuerpos: cuatro cuadros de 32 × 32 en grises, uno por material. 0 tela, 1 piel, 2 cuero, 3 metal o madera. */
export function telas(): Lienzo {
	const l = new Lienzo(128, 32, gris(196)), z = new Azar(77);
	const en = (n: number, f: (x: number, y: number) => number) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) l.px(n * 32 + x, y, gris(Math.max(0, Math.min(255, f(x, y))))); };
	en(0, (x, y) => 196 + ((x + y) % 4 === 0 ? -16 : 0) + ((x * 7 + y * 13) % 11 === 0 ? 14 : 0) + (z.n() < 0.05 ? -34 : 0));
	for (let i = 0; i < 4; i++) { const x = z.entero(24), y = z.entero(24), w = 5 + z.entero(4); l.caja(x, y, w, w, gris(170 + z.entero(50))); for (let k = 0; k < w; k += 2) { l.px(x + k, y, gris(110)); l.px(x + k, y + w - 1, gris(110)); l.px(x, y + k, gris(110)); l.px(x + w - 1, y + k, gris(110)); } }
	en(1, (x, y) => 200 + (z.n() < 0.12 ? -26 : 0) + (Math.sin(x * 0.7) * Math.sin(y * 0.9 + 1) > 0.72 ? -40 : 0));
	en(2, (x, y) => 190 + (z.n() < 0.16 ? -22 : z.n() < 0.1 ? 26 : 0) + (y % 16 === 0 ? -40 : 0) + (y % 16 === 2 && x % 3 === 0 ? 46 : 0));
	en(3, (x, y) => 196 + (z.n() < 0.08 ? 34 : 0) + (y % 8 === 0 ? -30 : y % 8 === 1 ? 20 : 0) + (z.n() < 0.05 ? -44 : 0));
	return l;
}
/** Dibujitos de las chispas: cuadros de 16 × 16 en una hoja de 128 × 64, más los números de cinco píxeles. */
export const DIBUJO = { cuadro: 0, bola: 1, estrella: 2, petalo: 3, humo: 4, aro: 5, sombra: 6, rayo: 7, clavo: 8, huella: 9, llama: 10, olla: 11, cruz: 12, tierra: 13 } as const;
export function dibujitos(): Lienzo {
	const l = new Lienzo(128, 64, [255, 255, 255], 0), z = new Azar(5);
	const en = (n: number, f: (x: number, y: number, d: number) => number | [RGB, number]) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5), r = f(x, y, d); if (typeof r === 'number') l.px((n % 8) * 16 + x, (n >> 3) * 16 + y, [255, 255, 255], Math.max(0, Math.min(255, r))); else l.px((n % 8) * 16 + x, (n >> 3) * 16 + y, r[0], r[1]); } };
	en(0, () => 255);
	en(1, (_x, _y, d) => 255 * Math.max(0, 1 - d / 7.8) ** 1.6);
	en(2, (x, y, d) => (Math.min(Math.abs(x - 7.5), Math.abs(y - 7.5)) < 1.1 && d < 7.6 ? 255 : d < 3 ? 255 : 0));
	en(3, (x, y) => { const u = (x - 7.5) / 5, v = (y - 7.5) / 7; return u * u + v * v < 1 && Math.abs(u) < 1 - Math.abs(v) * 0.5 ? (Math.abs(x - 7.5) < 1 ? 200 : 255) : 0; });
	en(4, (x, y, d) => (d < 5.4 + ((x * 5 + y * 3) % 5) * 0.5 ? 215 - ((x + y) % 3) * 14 : 0));
	en(5, (_x, _y, d) => (d > 5.8 && d < 7.6 ? 255 : 0));
	en(6, (_x, _y, d) => 220 * Math.max(0, 1 - (d / 7.8) ** 2));
	en(7, (x) => (Math.abs(x - 7.5) < 1 ? 255 : Math.abs(x - 7.5) < 3 ? 120 : Math.abs(x - 7.5) < 6 ? 36 : 0));
	en(8, (x, y) => (Math.abs(x - 7.5) < 1.1 || (y > 12 && Math.abs(x - 7.5) < 3.1) ? 255 : 0));
	en(9, (x, y, d) => (d < 7 && z.n() < 0.72 ? 190 : 0));
	en(10, (x, y) => { const h = y / 15, w = h < 0.35 ? 3 + h * 9 : 6.2 * (1 - (h - 0.35) / 0.65) ** 0.8; return Math.abs(x - 7.5 + (h > 0.6 ? (h - 0.6) * 4 : 0)) < w ? 255 : 0; });
	const OL: Record<string, RGB> = { n: [52, 38, 60], g: [120, 116, 140], c: [176, 172, 196], s: [255, 178, 84], v: [122, 190, 110] };
	l.sello(3 * 16 + 1, 16 + 2, ['..............', '...svs.svs....', '..nnnnnnnnnn..', '.nssvsssssvsn.', 'nnccccccccccnn', 'n.ngcgggggngn.', '..ngcggggggn..', '..ngcggggggn..', '..nggggggggn..', '...ngggggnn...', '....nnnnnn....'], OL);
	en(12, (x, y) => (Math.abs(x - y) < 1.5 || Math.abs(x + y - 15) < 1.5 ? 255 : 0));
	en(13, (x, y, d) => (d < 6.5 && (x * 3 + y * 5) % 4 ? 255 : d < 4 ? 255 : 0));
	for (let i = 0; i < 10; i++) l.texto(i * 6 + 1, 33, String(i), [255, 255, 255]);
	return l;
}
/** Dónde está un número en la hoja: [u0, v0, u1, v1]. */
export const cifra = (n: number): [number, number, number, number] => [(n * 6) / 128, 32 / 64, (n * 6 + 7) / 128, 39 / 64];
