// Lo que salta, brilla y se deshace. Solo adorna: nada de aquí cambia la partida.
import { cifra, DIBUJO } from '../motor/pixeles';
import type { Camara, Luz, Quads } from '../motor/pintor';

export type RGB = readonly [number, number, number];
export const COLOR = {
	violeta: [0.84, 0.46, 1], rosa: [1, 0.7, 1], oro: [1, 0.78, 0.36], naranja: [1, 0.5, 0.16], cian: [0.45, 0.92, 1], blanco: [1, 1, 1], polvo: [0.62, 0.56, 0.72], tierra: [0.42, 0.32, 0.36], rojo: [1, 0.3, 0.3], madera: [0.72, 0.5, 0.36], piedra: [0.66, 0.62, 0.78], verde: [0.55, 1, 0.55]
} satisfies Record<string, RGB>;
interface Chispa { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; vive: number; a: number; b: number; c: RGB; dib: number; suma: number; cae: number; roce: number; gira: number; ang: number; fuerza: number; piso: boolean }
interface Trazo { a: number[]; b: number[]; t: number; vive: number; w: number; c: RGB; corre: number }
interface Onda { x: number; z: number; r: number; t: number; vive: number; c: RGB; dib: number; ang: number; suma: number; de: number }
interface Numero { x: number; y: number; z: number; vx: number; vy: number; n: string; t: number; c: RGB; k: number }
interface Fogonazo { x: number; y: number; z: number; c: RGB; radio: number; t: number; vive: number }
const az = (a: number, b: number) => a + (b - a) * Math.random();
const TOPE = 900;

export class Efectos {
	private l: Chispa[] = []; private trazos: Trazo[] = []; private ondas: Onda[] = []; private numeros: Numero[] = []; private luces: Fogonazo[] = [];
	/** Con menos fuerza de tarjeta se sueltan menos chispas. */
	cuanto = 1;
	/** Estelas de las armas: pares de puntos, del más nuevo al más viejo. */
	estelas = new Map<number, { p: number[][]; c: RGB }>();
	limpiar() { this.l = []; this.trazos = []; this.ondas = []; this.numeros = []; this.luces = []; this.estelas.clear(); }

	chispa(x: number, y: number, z: number, vx: number, vy: number, vz: number, c: RGB, o: Partial<Chispa> = {}) {
		if (this.l.length >= TOPE) this.l.splice(0, 40);
		this.l.push({ x, y, z, vx, vy, vz, t: 0, vive: 0.5, a: 0.09, b: 0, c, dib: DIBUJO.cuadro, suma: 0, cae: 9, roce: 1.6, gira: az(-6, 6), ang: az(0, 6.28), fuerza: 1, piso: false, ...o });
	}
	estallar(n: number, x: number, y: number, z: number, v: number, c: RGB, o: Partial<Chispa> = {}, dx = 0, dz = 0, sube = 0.5) {
		n = Math.max(1, Math.round(n * this.cuanto));
		for (let i = 0; i < n; i++) { const a = az(0, 6.283), h = az(-0.4, 1), q = v * az(0.35, 1); this.chispa(x, y, z, Math.cos(a) * q * (1 - Math.abs(h) * 0.5) + dx * az(0.4, 1), (h + sube) * q, Math.sin(a) * q * (1 - Math.abs(h) * 0.5) + dz * az(0.4, 1), c, { ...o, vive: (o.vive ?? 0.5) * az(0.6, 1.3), a: (o.a ?? 0.09) * az(0.6, 1.3) }); }
	}
	trazo(a: number[], b: number[], w: number, c: RGB, vive = 0.09, corre = 0) { this.trazos.push({ a, b, t: 0, vive, w, c, corre }); }
	/** Corriente quebrada entre dos puntos. */
	rayo(a: number[], b: number[], c: RGB = COLOR.cian, w = 0.09, vive = 0.2) {
		const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(2, Math.ceil(l / 0.55));
		for (let v = 0; v < 2; v++) { let p = a; for (let i = 1; i <= n; i++) { const k = i / n, d = i === n ? 0 : 0.26; const q = [a[0] + (b[0] - a[0]) * k + az(-d, d), a[1] + (b[1] - a[1]) * k + az(-d, d), a[2] + (b[2] - a[2]) * k + az(-d, d)]; this.trazo(p, q, w * (v ? 0.5 : 1), v ? COLOR.blanco : c, vive * az(0.7, 1.2)); p = q; } }
	}
	onda(x: number, z: number, r: number, c: RGB, vive = 0.4, dib: number = DIBUJO.aro, de = 0.15, suma = 1) { this.ondas.push({ x, z, r, t: 0, vive, c, dib, ang: az(0, 6.28), suma, de }); if (this.ondas.length > 70) this.ondas.shift(); }
	mancha(x: number, z: number, r: number, c: RGB, vive = 7) { this.onda(x, z, r, c, vive, DIBUJO.huella, 1, 0); }
	numero(x: number, y: number, z: number, n: number, c: RGB, k = 1) { if (this.numeros.length > 26) this.numeros.shift(); this.numeros.push({ x: x + az(-0.18, 0.18), y: y + az(0, 0.2), z: z + az(-0.18, 0.18), vx: az(-0.7, 0.7), vy: 3.1, n: String(n), t: 0, c, k }); }
	luz(x: number, y: number, z: number, c: RGB, radio: number, vive: number) { this.luces.push({ x, y, z, c, radio, t: 0, vive }); }
	encendidas(): Luz[] { return this.luces.map((l) => { const k = (1 - l.t / l.vive) ** 1.5; return { x: l.x, y: l.y, z: l.z, r: l.c[0] * 5 * k, g: l.c[1] * 5 * k, b: l.c[2] * 5 * k, radio: l.radio }; }); }

	paso(dt: number) {
		for (const c of this.l) {
			c.t += dt; const r = Math.exp(-c.roce * dt); c.vx *= r; c.vz *= r; c.vy = c.vy * r - c.cae * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.ang += c.gira * dt;
			if (c.y < 0.03 && c.vy < 0) { c.y = 0.03; c.vy *= -0.32; c.vx *= 0.55; c.vz *= 0.55; c.gira *= 0.3; }
		}
		this.l = this.l.filter((c) => c.t < c.vive);
		for (const l of [this.trazos, this.ondas, this.luces, this.numeros]) for (const q of l) q.t += dt;
		this.trazos = this.trazos.filter((t) => t.t < t.vive); this.ondas = this.ondas.filter((t) => t.t < t.vive); this.luces = this.luces.filter((t) => t.t < t.vive); this.numeros = this.numeros.filter((t) => t.t < 0.8);
		for (const n of this.numeros) { n.vy -= 7.5 * dt; n.x += n.vx * dt; n.y += Math.max(n.vy, -0.4) * dt; }
	}
	dibujar(cam: Camara, piso: Quads, q: Quads) {
		const s = Math.sin(cam.giro), c = Math.cos(cam.giro), sa = Math.sin(cam.alza), ca = Math.cos(cam.alza), R = [c, 0, -s], U = [s * sa, ca, c * sa];
		for (const o of this.ondas) { const k = o.t / o.vive, r = o.dib === DIBUJO.aro ? o.r * (o.de + (1 - o.de) * (1 - (1 - k) ** 3)) : o.r, a = o.dib === DIBUJO.aro ? (1 - k) ** 1.4 : Math.min(1, (1 - k) * 3) * 0.5; plano(piso, o.x, 0.03, o.z, r, r, o.ang, o.dib, o.c, a, o.suma); }
		for (const p of this.l) { const k = p.t / p.vive, r = (p.a + (p.b - p.a) * k) * 0.5; if (q.lleno) return; carta(q, p.x, p.y, p.z, r, r, p.ang, R, U, uv(p.dib), p.c, p.fuerza * Math.min(1, (1 - k) * 2.6), p.suma); }
		for (const [id, e] of this.estelas) { cinta(q, e.p, e.c); if (e.p.length < 2) this.estelas.delete(id); }
		for (const t of this.trazos) {
			const k = t.t / t.vive, d = [t.b[0] - t.a[0], t.b[1] - t.a[1], t.b[2] - t.a[2]], u = t.corre ? Math.min(0.92, k * 1.05) : 0, v = t.corre ? Math.min(1, u + t.corre) : 1;
			const a = [t.a[0] + d[0] * u, t.a[1] + d[1] * u, t.a[2] + d[2] * u], b = [t.a[0] + d[0] * v, t.a[1] + d[1] * v, t.a[2] + d[2] * v], e = [a[0] - cam.x, a[1] - cam.y, a[2] - cam.z];
			let x = d[1] * e[2] - d[2] * e[1], y = d[2] * e[0] - d[0] * e[2], z = d[0] * e[1] - d[1] * e[0]; const l = Math.hypot(x, y, z) || 1, w = t.w * (1 - k * 0.6); x *= w / l; y *= w / l; z *= w / l;
			if (q.lleno) return; const [u0, v0, u1, v1] = uv(DIBUJO.rayo), f = 1 - k * k;
			q.pon(a[0] - x, a[1] - y, a[2] - z, u0, v0, ...t.c, f, 1); q.pon(a[0] + x, a[1] + y, a[2] + z, u1, v0, ...t.c, f, 1); q.pon(b[0] + x, b[1] + y, b[2] + z, u1, v1, ...t.c, f, 1); q.pon(b[0] - x, b[1] - y, b[2] - z, u0, v1, ...t.c, f, 1);
		}
		for (const n of this.numeros) {
			const k = n.t < 0.08 ? 0.5 + (n.t / 0.08) * 0.85 : Math.max(1, 1.35 - (n.t - 0.08) * 4), r = 0.105 * n.k * k * Math.min(1.7, 0.6 + Math.hypot(n.x - cam.x, n.z - cam.z) * 0.085), a = Math.min(1, (0.8 - n.t) * 5);
			for (const [o, col] of [[0.18, [0.08, 0.05, 0.16]], [0, n.c]] as [number, RGB][]) [...n.n].forEach((d, i) => { const x = (i - (n.n.length - 1) / 2) * r * 2 + o * r; carta(q, n.x + R[0] * x - U[0] * o * r, n.y - U[1] * o * r, n.z + R[2] * x - U[2] * o * r, r, r, 0, R, U, cifra(+d), col, a, 0); });
		}
	}
}
export const uv = (n: number): [number, number, number, number] => { const u = (n % 8) / 8, v = (n >> 3) / 4, e = 0.02 / 8; return [u + e, v + e, u + 1 / 8 - e, v + 1 / 4 - e]; };
/** Cuadro que siempre mira a la cámara. */
export function carta(q: Quads, x: number, y: number, z: number, w: number, h: number, ang: number, R: number[], U: number[], t: number[], c: RGB, a: number, suma: number) {
	if (q.lleno) return;
	const s = Math.sin(ang), k = Math.cos(ang), rx = (R[0] * k + U[0] * s) * w, ry = (R[1] * k + U[1] * s) * w, rz = (R[2] * k + U[2] * s) * w, ux = (U[0] * k - R[0] * s) * h, uy = (U[1] * k - R[1] * s) * h, uz = (U[2] * k - R[2] * s) * h;
	q.pon(x - rx - ux, y - ry - uy, z - rz - uz, t[0], t[1], c[0], c[1], c[2], a, suma); q.pon(x + rx - ux, y + ry - uy, z + rz - uz, t[2], t[1], c[0], c[1], c[2], a, suma); q.pon(x + rx + ux, y + ry + uy, z + rz + uz, t[2], t[3], c[0], c[1], c[2], a, suma); q.pon(x - rx + ux, y - ry + uy, z - rz + uz, t[0], t[3], c[0], c[1], c[2], a, suma);
}
export function sprite(q: Quads, x: number, y: number, z: number, r: number, dib: number, cam: Camara, c: RGB, a: number, suma: number, alto = r) { const s = Math.sin(cam.giro), k = Math.cos(cam.giro), sa = Math.sin(cam.alza), ca = Math.cos(cam.alza); carta(q, x, y, z, r, alto, 0, [k, 0, -s], [s * sa, ca, k * sa], uv(dib), c, a, suma); }
/** Cuadro acostado en el piso. */
export function plano(q: Quads, x: number, y: number, z: number, w: number, d: number, ang: number, dib: number, c: RGB, a: number, suma: number) {
	if (q.lleno) return;
	const s = Math.sin(ang), k = Math.cos(ang), [u0, v0, u1, v1] = uv(dib), p = (i: number, j: number, u: number, v: number) => q.pon(x + i * w * k + j * d * s, y, z - i * w * s + j * d * k, u, v, c[0], c[1], c[2], a, suma);
	p(-1, 1, u0, v0); p(1, 1, u1, v0); p(1, -1, u1, v1); p(-1, -1, u0, v1);
}
/** Lo que se marca en el piso antes de un ataque: se llena mientras se acerca la hora. */
/** Dónde va a caer un golpe, y dónde se está a salvo. */
export const PELIGRO: RGB = [1, 0.34, 0.2], SALVO: RGB = [0.3, 1, 0.55];
export function marcar(q: Quads, a: { clase: number; x: number; z: number; giro: number; r: number; ancho: number; t: number; dura: number }) {
	const k = Math.min(1, Math.max(0, 1 - a.t / a.dura)), c: [number, number, number] = [PELIGRO[0], PELIGRO[1], PELIGRO[2]], late = 0.16 + 0.1 * Math.sin(a.t * 0.5), [u0, v0] = uv(DIBUJO.cuadro), y = 0.036;
	const tri = (p: [number, number][], f: number) => { for (const [x, z] of p) q.pon(x, y, z, u0 + 0.05, v0 + 0.05, c[0], c[1], c[2], f, 0.55); };
	if (a.clase === 2) {
		const fx = -Math.sin(a.giro), fz = -Math.cos(a.giro), rx = -fz, rz = fx, w = a.ancho / 2, p = (l: number, s: number): [number, number] => [a.x + fx * l + rx * s, a.z + fz * l + rz * s];
		tri([p(0.4, -w), p(0.4, w), p(a.r, w), p(a.r, -w)], late); tri([p(0.4, -w), p(0.4, w), p(0.4 + (a.r - 0.4) * k, w), p(0.4 + (a.r - 0.4) * k, -w)], 0.3); for (const s of [-1, 1]) tri([p(0.4, s * w - 0.05), p(0.4, s * w + 0.05), p(a.r, s * w + 0.05), p(a.r, s * w - 0.05)], 0.95); return;
	}
	if (a.clase === 3) {
		// Aro: adentro se está a salvo, y por eso el borde de adentro va en verde.
		const n = 36, p = (i: number, r: number): [number, number] => { const g = (i / n) * Math.PI * 2; return [a.x - Math.sin(g) * r, a.z - Math.cos(g) * r]; }, banda = (i: number, r0: number, r1: number, f: number) => tri([p(i, r0), p(i + 1, r0), p(i + 1, r1), p(i, r1)], f);
		for (let i = 0; i < n && !q.lleno; i++) { banda(i, a.ancho, a.r, late); banda(i, a.ancho, a.ancho + (a.r - a.ancho) * k, 0.24); banda(i, a.r - 0.1, a.r, 0.9); c[0] = SALVO[0]; c[1] = SALVO[1]; c[2] = SALVO[2]; banda(i, a.ancho - 0.16, a.ancho, 0.95); c[0] = PELIGRO[0]; c[1] = PELIGRO[1]; c[2] = PELIGRO[2]; }
		return;
	}
	const n = a.clase === 1 ? 14 : 26, de = a.clase === 1 ? -a.ancho : 0, ha = a.clase === 1 ? a.ancho : Math.PI * 2, p = (i: number, r: number): [number, number] => { const g = a.giro + de + ((ha - de) * i) / n; return [a.x - Math.sin(g) * r, a.z - Math.cos(g) * r]; };
	for (let i = 0; i < n && !q.lleno; i++) { tri([p(i, 0), p(i, 0), p(i + 1, a.r), p(i, a.r)], late); tri([p(i, 0), p(i, 0), p(i + 1, a.r * k), p(i, a.r * k)], 0.3); tri([p(i, a.r - 0.09), p(i + 1, a.r - 0.09), p(i + 1, a.r), p(i, a.r)], 0.95); }
}
function cinta(q: Quads, p: number[][], c: RGB) {
	const [u0, v0, u1, v1] = uv(DIBUJO.bola), um = (u0 + u1) / 2, vm = (v0 + v1) / 2;
	for (let i = 0; i + 1 < p.length && !q.lleno; i++) { const a = p[i], b = p[i + 1], f = (1 - i / (p.length - 1)) ** 1.5 * 0.62, g = (1 - (i + 1) / (p.length - 1)) ** 1.5 * 0.62; q.pon(a[0], a[1], a[2], um, vm, ...c, f, 0.85); q.pon(a[3], a[4], a[5], um, vm, ...c, f * 0.12, 0.85); q.pon(b[3], b[4], b[5], um, vm, ...c, g * 0.12, 0.85); q.pon(b[0], b[1], b[2], um, vm, ...c, g, 0.85); }
}
