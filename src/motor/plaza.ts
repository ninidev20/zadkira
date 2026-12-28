// La plaza que se ve: las mismas cajas del mapa, vestidas.
import { Azar } from '../nucleo/azar';
import type { Caja, DatosMapa } from '../nucleo/mundo';
import { Forma } from './forma';
import { Tablero } from './tablero';

const TEJA = 0xffffff, PIEDRA = 0x8f88a8, HIERRO = 0x39344c, MADERA = 0x8a5f48;
/** De qué lado de la plaza está algo: hacia dónde mira su frente. */
export const lado = (b: Caja) => { const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2; return Math.abs(z) > Math.abs(x) ? (z < 0 ? 0 : 2) : x > 0 ? 1 : 3; };
/** Pared del frente y de los costados, dichas desde la casa: `f` va de izquierda a derecha viéndola de frente. */
function frente(b: Caja): { ax: number; az: number; bx: number; bz: number; nx: number; nz: number } {
	const l = lado(b);
	return l === 0 ? { ax: b.x0, az: b.z1, bx: b.x1, bz: b.z1, nx: 0, nz: 1 } : l === 2 ? { ax: b.x1, az: b.z0, bx: b.x0, bz: b.z0, nx: 0, nz: -1 } : l === 1 ? { ax: b.x0, az: b.z0, bx: b.x0, bz: b.z1, nx: -1, nz: 0 } : { ax: b.x1, az: b.z1, bx: b.x1, bz: b.z0, nx: 1, nz: 0 };
}

export interface Vestido { tablero: Tablero; cosas: Forma; faroles: { x: number; y: number; z: number }[] }
export function vestirPlaza(m: DatosMapa): { tablero: Tablero; cosas: Forma; faroles: { x: number; y: number; z: number }[] } {
	const t = new Tablero(), f = new Forma(), L = m.lado, z = new Azar(91), faroles: { x: number; y: number; z: number }[] = [];
	t.piso('adoquin', -L, -L, L, L, 0, 3.9);
	// Ronda de piedra alrededor del farol y acera junto a las casas.
	t.piso('piedra', -2.6, -2.6, 2.6, 2.6, 0.012, 2.6, 0xd8d0ea);
	for (const [a, b, c, d] of [[-L, -L, L, -L + 1.5], [-L, L - 1.5, L, L], [-L, -L + 1.5, -L + 1.5, L - 1.5], [L - 1.5, -L + 1.5, L, L - 1.5]]) t.piso('piedra', a, b, c, d, 0.014, 3.2, 0xc4bcd6);
	for (const g of m.puertas) {
		const w = 3.2, a = L, b = L + 30;
		if (g.dz) t.piso('tierra', -w - 8, g.z < 0 ? -b : a, w + 8, g.z < 0 ? -a : b, 0.004, 4); else t.piso('tierra', g.x < 0 ? -b : a, -w - 8, g.x < 0 ? -a : b, w + 8, 0.004, 4);
		// Lenguas de tierra que entran a la plaza, por donde han pasado.
		for (let i = 0; i < 9; i++) { const k = L - 0.6 - z.n() * 5, s = z.entre(-2.6, 2.6), r = z.entre(0.4, 1.3) * (1 - (L - k) / 9); t.piso('tierra', (g.dz ? s : Math.sign(g.x) * k) - r, (g.dz ? Math.sign(g.z) * k : s) - r * 0.7, (g.dz ? s : Math.sign(g.x) * k) + r, (g.dz ? Math.sign(g.z) * k : s) + r * 0.7, 0.018 + i * 0.001, 4); }
	}
	for (const b of m.cajas) {
		const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
		if (b.pieza === 'casa' || b.pieza === 'iglesia') casa(t, f, b);
		else if (b.pieza === 'jardinera') jardinera(t, f, b, cx, cz, z);
		else if (b.pieza === 'bus') bus(t, f, b);
		else if (b.pieza === 'cajas') { t.caja('madera', b.x0, 0, b.z0, b.x1, b.alto, b.z1, 1.4); for (const x of [b.x0, b.x1]) for (const w of [b.z0, b.z1]) f.tabla(x, b.alto / 2, w, 0.1, b.alto + 0.04, 0.1, 0x5c4038); }
		else if (b.pieza === 'orilla') { t.caja('piedra', b.x0, 0, b.z0, b.x1, b.alto, b.z1, 2.6); t.caja('piedra', b.x0 - 0.15, b.alto, b.z0 - 0.15, b.x1 + 0.15, b.alto + 0.3, b.z1 + 0.15, 2.6, 0xe8def6); f.bola(cx, b.alto + 0.62, cz, 0.34, PIEDRA, 1, 1, 10); }
		else if (b.pieza === 'banca') banca(f, b, cx, cz);
		else if (b.pieza === 'pozo') pozo(f, cx, cz);
		else if (b.pieza === 'carreta') carreta(f, cx, cz);
		else if (b.pieza === 'tumba') lapida(f, cx, cz, z.entre(-0.16, 0.16), b.v ?? 0);
		else if (b.pieza === 'poste') { poste(f, cx, cz); faroles.push({ x: cx, y: 3.75, z: cz }); }
		else if (b.pieza === 'farol') farol(f, cx, cz);
	}
	banderines(f, faroles); afuera(f, m, z);
	return { tablero: t, cosas: f, faroles };
}

function casa(t: Tablero, f: Forma, b: Caja) {
	const q = frente(b), h = b.alto, n = (b.v ?? 0) % 4, u = (n % 2) * 0.5, v = n > 1 ? 0.5 : 0, w = Math.hypot(q.bx - q.ax, q.bz - q.az), dx = (q.bx - q.ax) / w, dz = (q.bz - q.az) / w;
	const pt = (a: number, y: number, fuera: number): [number, number, number] => [q.ax + dx * a + q.nx * fuera, y, q.az + dz * a + q.nz * fuera];
	if (b.pieza === 'iglesia') {
		t.pared('iglesia', q.ax, q.az, q.bx, q.bz, 0, h, [0, 0, 1, 1]);
		for (const [a, s] of [[0, 1], [w, -1]]) { const p = pt(a, 0, 0), r = pt(a, 0, -4), [i, j] = s > 0 ? [r, p] : [p, r]; t.pared('estuco', i[0], i[2], j[0], j[2], 0, h, 3.4, 0xd8c4c4); }
		// Frontón escalonado y campanario.
		const caja = (a: number, c: number, y0: number, y1: number, s: number, e: number, col = 0xffffff) => { const p = pt(a, 0, s), r = pt(c, 0, e); t.caja('estuco', Math.min(p[0], r[0]), y0, Math.min(p[2], r[2]), Math.max(p[0], r[0]), y1, Math.max(p[2], r[2]), 3.4, col); };
		caja(1.5, w - 1.5, h, h + 1.1, 0.05, -1); caja(3.2, w - 3.2, h + 1.1, h + 2.1, 0.05, -1); caja(-0.1, w + 0.1, h - 0.1, h + 0.12, 0.18, -4.1, 0xcfc0dc);
		const c = w / 2, T = h + 2.1;
		for (const s of [-1, 1]) caja(c + s * 1.15 - 0.3, c + s * 1.15 + 0.3, T, T + 2.3, 0.05, -1.3);
		caja(c - 1.7, c + 1.7, T + 2.3, T + 2.75, 0.2, -1.5, 0xdccfe6);
		const p = pt(c, T + 2.75, -0.65);
		for (const [a, e] of [[-1, 0], [0, -1], [1, 0], [0, 1]]) { const k = 1.75, x = p[0], y = p[1], zz = p[2]; t.cuadro('teja', [[x + (a - e) * k, y, zz + (e + a) * k], [x + (a + e) * k, y, zz + (e - a) * k], [x, y + 2, zz], [x, y + 2, zz]], [[0, 0], [1.5, 0], [0.75, 1], [0.75, 1]], TEJA); }
		f.tabla(p[0], p[1] + 2.6, p[2], 0.12, 1.4, 0.12, 0xe8c46a); f.tabla(p[0], p[1] + 2.85, p[2], q.nz ? 0.75 : 0.12, 0.12, q.nz ? 0.12 : 0.75, 0xe8c46a);
		const g = pt(c, T + 1.95, -0.62); f.en(g[0], g[1], g[2], 0, 0, 0, () => f.torno([[0, 0.02], [0.2, 0], [0.32, -0.2], [0.38, -0.7], [0.56, -0.98], [0.5, -1.02], [0, -0.9]], 0xd9a441, 14, false));
		return;
	}
	t.pared('casas', q.ax, q.az, q.bx, q.bz, 0, h, [u + 0.004, v + 0.004, u + 0.496, v + 0.496]);
	// Los lados, y el triángulo que cierra justo debajo de las tejas.
	for (const [a, s] of [[0, 1], [w, -1]]) {
		const p = pt(a, 0, 0), r = pt(a, 0, -4), y = h + 0.24, [i, j] = s > 0 ? [r, p] : [p, r], c = pt(a, h + 1.7, -2.1), u = (z: number) => z / 3.4;
		t.pared('estuco', i[0], i[2], j[0], j[2], 0, y, 3.4, 0xd8c4c4);
		t.cuadro('estuco', [[i[0], y, i[2]], [j[0], y, j[2]], c, c], [[0, u(y)], [u(4), u(y)], [u(s > 0 ? 1.9 : 2.1), u(h + 1.7)], [u(s > 0 ? 1.9 : 2.1), u(h + 1.7)]], 0xd8c4c4);
	}
	// Techo de dos aguas, con alero sobre la acera.
	const a = pt(-0.35, h - 0.12, 0.75), c = pt(w + 0.35, h - 0.12, 0.75), d = pt(w + 0.35, h + 1.75, -2.1), e = pt(-0.35, h + 1.75, -2.1), r = w / 2.2;
	t.cuadro('teja', [a, c, d, e], [[0, 0], [r, 0], [r, 1.5], [0, 1.5]], TEJA);
	t.cuadro('madera', [pt(-0.35, h - 0.14, 0.75), pt(-0.35, h + 0.36, 0), pt(w + 0.35, h + 0.36, 0), pt(w + 0.35, h - 0.14, 0.75)], [[0, 0], [0, 0.4], [r, 0.4], [r, 0]], 0x8a7480);
	t.cuadro('teja', [d, pt(w + 0.35, h - 0.2, -4.6), pt(-0.35, h - 0.2, -4.6), e], [[r, 1.5], [r, 0], [0, 0], [0, 1.5]], TEJA);
	for (let k = 0.2; k < w; k += 0.9) { const p = pt(k, h - 0.02, 0.36); f.tabla(p[0], p[1], p[2], q.nz ? 0.1 : 0.8, 0.1, q.nz ? 0.8 : 0.1, 0x5e4440); }
	for (const k of [0.3, w - 0.3]) { const p = pt(k, (h - 0.2) / 2, 0.66); f.tabla(p[0], p[1], p[2], 0.15, h - 0.2, 0.15, MADERA); const s = pt(k, 0.12, 0.66); f.caja(s[0], s[1], s[2], 0.28, 0.24, 0.28, PIEDRA, 0.03); }
}
function jardinera(t: Tablero, f: Forma, b: Caja, x: number, z: number, a: Azar) {
	t.caja('piedra', b.x0, 0, b.z0, b.x1, b.alto, b.z1, 2.4, 0xe6dcf4, 'piedra'); t.piso('pasto', b.x0 + 0.22, b.z0 + 0.22, b.x1 - 0.22, b.z1 - 0.22, b.alto + 0.012, 3);
	const oro = b.v === 0, c = oro ? [0xf2b233, 0xffcf5a, 0xd98f2c] : [0xe58fc4, 0xf7b9dc, 0xb868a8], g = a.entre(0, 6);
	f.en(x, b.alto - 0.1, z, 0, g, 0, () => {
		f.torno([[0.34, 0], [0.22, 0.4], [0.17, 1.2], [0.2, 2]], 0x5b4350, 9, true);
		for (const [r, s, l] of [[0.5, 0.7, 1.5], [2.7, 0.6, 1.4], [4.6, 0.8, 1.3]]) f.en(0, 1.7, 0, 0, r, 0, () => f.en(0, 0, 0, s, 0, 0, () => f.torno([[0.12, 0], [0.07, l]], 0x5b4350, 7)));
		const copa: [number, number, number, number][] = [[0, 3.2, 0, 1.15], [0.95, 2.75, 0.3, 0.85], [-0.8, 2.8, -0.55, 0.92], [-0.35, 2.65, 0.95, 0.8], [0.4, 2.7, -0.95, 0.78], [0.2, 3.95, 0.15, 0.75]];
		copa.forEach(([px, py, pz, r], i) => { for (let k = 0; k < 13; k++) { const u = a.entre(0, 6.28), w = a.entre(-0.8, 1), s = r * a.entre(0.38, 0.66), q = Math.sqrt(1 - w * w * 0.8); f.en(px + Math.cos(u) * r * 0.72 * q, py + w * r * 0.62, pz + Math.sin(u) * r * 0.72 * q, a.entre(-0.5, 0.5), u, a.entre(-0.5, 0.5), () => f.caja(0, 0, 0, s, s * 0.78, s, c[(i + k) % 3], s * 0.12)); } });
	});
	for (let i = 0; i < 16; i++) { const px = a.entre(b.x0 + 0.3, b.x1 - 0.3), pz = a.entre(b.z0 + 0.3, b.z1 - 0.3); f.tabla(px, b.alto + 0.12, pz, 0.05, 0.24, 0.05, 0x5f9a68); f.caja(px, b.alto + 0.26, pz, 0.15, 0.1, 0.15, i % 2 ? 0xffa53d : 0xd77bff, 0.03); }
}
function bus(t: Tablero, f: Forma, b: Caja) {
	const h = 2.75, y = 0.3;
	t.pared('bus', b.x0, b.z0, b.x0, b.z1, 0.05, h, [0, 0, 1, 1], 0xffffff, 1); t.pared('bus', b.x1, b.z1, b.x1, b.z0, 0.05, h, [0, 0, 1, 1], 0xffffff, 1);
	t.piso('zinc', b.x0, b.z0, b.x1, b.z1, h, 2, 0x86c4bc);
	const cx = (b.x0 + b.x1) / 2;
	for (const [z, s] of [[b.z0, -1], [b.z1, 1]]) {
		f.tabla(cx, y + (h - y) / 2, z + s * 0.02, b.x1 - b.x0, h - y, 0.05, 0xc93a44); f.tabla(cx, 1.95, z + s * 0.05, b.x1 - b.x0 - 0.35, 0.85, 0.05, 0x2f2c52); f.tabla(cx, 0.45, z + s * 0.12, b.x1 - b.x0 + 0.1, 0.24, 0.2, 0xe0dcec);
		for (const x of [-1, 1]) f.luce(s < 0 ? 0.6 : 0, () => f.bola(cx + x * 0.95, 0.88, z + s * 0.06, 0.17, s < 0 ? 0xffd890 : 0xff5a4a, 1, 0.5, 10));
		f.tabla(cx, 2.55, z + s * 0.06, 1.6, 0.24, 0.05, 0xffd35c);
	}
	for (let i = 0; i < 5; i++) f.caja(cx, h + 0.16, b.z0 + 1.4 + i * 1.4, 1.5, 0.26 + (i % 2) * 0.12, 0.9, [0xa8705a, 0x5f8a86, 0x9b7bb8][i % 3], 0.06);
	f.tabla(cx - 1.1, h + 0.2, (b.z0 + b.z1) / 2, 0.05, 0.05, 7.6, 0xd8d4e6); f.tabla(cx + 1.1, h + 0.2, (b.z0 + b.z1) / 2, 0.05, 0.05, 7.6, 0xd8d4e6);
}
function banca(f: Forma, b: Caja, x: number, z: number) { for (let i = 0; i < 3; i++) f.caja(x, 0.46, z - 0.22 + i * 0.22, b.x1 - b.x0, 0.07, 0.18, 0xa87452, 0.02); for (const s of [-1, 1]) f.caja(x + s * 0.9, 0.21, z, 0.16, 0.42, 0.6, PIEDRA, 0.04); }
function pozo(f: Forma, x: number, z: number) {
	f.en(x, 0, z, 0, 0, 0, () => {
		f.torno([[1.02, 0], [1, 0.9], [1.08, 0.94], [1.08, 1.05], [0.78, 1.05], [0.78, 0.5], [0, 0.5]], [0x857d9c, 0x9d95b4, 0x9d95b4, 0xaea6c6, 0x4a4562, 0x1a1530], 14);
		for (const s of [-1, 1]) f.tabla(s * 0.92, 1.7, 0, 0.14, 2, 0.14, MADERA);
		for (const s of [-1, 1]) f.en(0, 2.75, s * 0.5, s * 0.62, 0, 0, () => f.caja(0, 0, 0, 2.4, 0.08, 1.3, 0xa04c4c, 0.02));
		f.en(0, 2.1, 0, 0, 0, Math.PI / 2, () => f.torno([[0.12, -0.8], [0.12, 0.8]], 0x6b4a40, 9)); f.tabla(0, 1.65, 0, 0.03, 0.9, 0.03, 0xd8c9a0);
	});
}
/** La carreta de raspao, que se quedó con los siropes puestos. */
function carreta(f: Forma, x: number, z: number) {
	f.en(x, 0, z, 0, 0.12, 0, () => {
		f.caja(0, 0.82, 0, 2.5, 0.62, 1.2, 0x4aa8a4, 0.05); f.caja(0, 1.16, 0, 2.7, 0.08, 1.34, 0xf3e6d0, 0.02); for (let i = 0; i < 6; i++) f.tabla(-1.05 + i * 0.42, 0.82, 0.61, 0.2, 0.6, 0.02, i % 2 ? 0xf3e6d0 : 0xe05a5a);
		[0xff4f5e, 0xffc23d, 0x58d17a, 0xb36bff, 0x4fc4ff].forEach((c, i) => f.en(-0.9 + i * 0.3, 1.2, 0.3, 0, 0, 0, () => f.luce(0.2, () => f.torno([[0, 0], [0.09, 0], [0.09, 0.24], [0.04, 0.32], [0.04, 0.42], [0, 0.42]], c, 8))));
		f.caja(0.7, 1.42, -0.1, 0.7, 0.46, 0.6, 0xd6ecff, 0.06);
		for (const s of [-1, 1]) f.en(-0.6, 0.45, s * 0.66, Math.PI / 2, 0, 0, () => { f.torno([[0.36, -0.05], [0.45, -0.05], [0.45, 0.05], [0.36, 0.05]], 0x3b2f3c, 14); f.tabla(0, 0, 0, 0.8, 0.05, 0.06, 0xb98a5e); f.tabla(0, 0, 0, 0.06, 0.05, 0.8, 0xb98a5e); });
		f.tabla(0, 2.1, 0, 0.06, 1.9, 0.06, 0xd8d4e6); f.en(0, 2.7, 0, 0, 0, 0, () => { for (let i = 0; i < 8; i++) f.en(0, 0, 0, 0, (i / 8) * 6.283, 0, () => f.en(0, 0.14, -0.72, 0.36, 0, 0, () => f.caja(0, 0, 0, 1.06, 0.05, 1.44, i % 2 ? 0xf7ead6 : 0xe05a5a, 0.01, [1, 1]))); });
	});
}
export function lapida(f: Forma, x: number, z: number, rz: number, v: number) {
	f.en(x, 0, z, 0, 0, rz, () => { const c = [0x8e88a6, 0x7f7a9a, 0x9c94ae][v]; f.caja(0, 0.08, 0, 1.05, 0.18, 0.55, 0x6c6684, 0.03); f.caja(0, 0.55, 0, 0.8, 0.85, 0.2, c, 0.04); if (v !== 1) f.en(0, 0.95, 0, Math.PI / 2, 0, 0, () => f.torno([[0, -0.1], [0.4, -0.1], [0.4, 0.1], [0, 0.1]], c, 14)); else { f.caja(0, 1.2, 0, 0.16, 0.6, 0.16, c, 0.03); f.caja(0, 1.26, 0, 0.5, 0.15, 0.16, c, 0.03); } f.tabla(0, 0.75, 0.11, 0.42, 0.05, 0.02, 0x4b4660); f.tabla(0, 0.62, 0.11, 0.3, 0.05, 0.02, 0x4b4660); for (let i = 0; i < 4; i++) f.caja(-0.3 + i * 0.2, 0.2, 0.34, 0.13, 0.1, 0.13, i % 2 ? 0xffa53d : 0xffc861, 0.03); });
}
export function poste(f: Forma, x: number, z: number) {
	f.en(x, 0, z, 0, 0, 0, () => {
		f.torno([[0.2, 0], [0.18, 0.3], [0.09, 0.42], [0.065, 3.3], [0.12, 3.36], [0.12, 3.44]], HIERRO, 9);
		f.luce(0.85, () => f.caja(0, 3.72, 0, 0.26, 0.42, 0.26, 0xffc978, 0.03, [1.25, 1.25]));
		for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.en(a * 0.17, 3.72, b * 0.17, b * 0.07, 0, -a * 0.07, () => f.tabla(0, 0, 0, 0.03, 0.5, 0.03, HIERRO));
		f.torno([[0.3, 3.94], [0.1, 4.14], [0, 4.24]], HIERRO, 8);
	});
}
/** El farol de Zadkira: lo que se cuida toda la noche. La llama va aparte, con chispas. */
export function farol(f: Forma, x: number, z: number) {
	f.en(x, 0, z, 0, Math.PI / 8, 0, () => {
		f.torno([[1.25, 0], [1.25, 0.24], [1.02, 0.28], [1.02, 0.56], [0.7, 0.62], [0.42, 0.8], [0.34, 1.7], [0.52, 1.86], [0.52, 1.98]], [0x7d7598, 0x9d95b6, 0x8a82a4, 0xa9a1c2, 0x948cb0, 0x8a82a4, 0xa9a1c2, 0xc9a24d], 8);
		for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283, c = Math.cos(a), s = Math.sin(a); f.en(c * 0.5, 2.55, s * 0.5, 0, -a, 0, () => f.tabla(0, 0, 0, 0.055, 1.2, 0.055, 0xd3aa52)); }
		f.torno([[0.62, 3.1], [0.66, 3.18], [0.5, 3.3], [0.2, 3.62], [0.12, 3.66], [0.14, 3.8], [0, 3.98]], [0xe0b75c, 0x4d4468, 0x4d4468, 0xe0b75c, 0xe0b75c, 0xe0b75c], 8);
		for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; f.caja(Math.cos(a) * 1.13, 0.33, Math.sin(a) * 1.13, 0.17, 0.13, 0.17, i % 3 ? 0xffa53d : 0xd77bff, 0.03); }
	});
}
/** Banderines de papel, de poste a poste y hacia el farol. */
export function banderines(f: Forma, l: { x: number; y: number; z: number }[]) {
	const C = [0xff5d73, 0xffc23d, 0x52d1b8, 0xb56bff, 0xff9a3d], une = (a: number[], b: number[], cae: number) => {
		const n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.62), g = Math.atan2(b[0] - a[0], b[2] - a[2]);
		for (let i = 0; i <= n; i++) { const k = i / n, x = a[0] + (b[0] - a[0]) * k, z = a[2] + (b[2] - a[2]) * k, y = a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * cae; f.en(x, y, z, 0, g + Math.PI / 2, 0, () => { f.tabla(0, 0, 0, 0.64, 0.016, 0.016, 0x2a2440); if (i % 2) f.tabla(0, -0.17, 0, 0.3, 0.32, 0.012, C[(i >> 1) % 5], 1); }); }
	};
	const [a, b, c, d] = l.map((q) => [q.x, 4.05, q.z]);
	for (const [p, q] of [[a, b], [b, d], [d, c], [c, a]]) une(p, q, 0.55);
	for (const p of [a, b, c, d]) une(p, [Math.sign(p[0]) * 0.5, 3.55, Math.sign(p[2]) * 0.5], 0.3);
}
/** Lo que se ve por las cuatro entradas. */
function afuera(f: Forma, m: DatosMapa, z: Azar) {
	const L = m.lado;
	for (let i = 0; i < 26; i++) lapida(f, z.entre(-9, 9), -L - 7 - z.n() * 12, z.entre(-0.2, 0.2), z.entero(3));
	for (let i = 0; i < 90; i++) { const h = z.entre(2.2, 4), x = -L - 5.5 - z.n() * 7, w = z.entre(-9, 9); if (Math.abs(w) < 2.4 && x > -L - 9) continue; f.en(x, 0, w, z.entre(-0.12, 0.12), z.entre(0, 6), 0, () => { f.torno([[0.05, 0], [0.04, h]], 0x7d9a5c, 5); for (let k = 0; k < 3; k++) f.en(0, h * (0.6 + k * 0.18), 0, 0.9, k * 2.1, 0, () => f.tabla(0, 0.5, 0, 0.1, 1.1, 0.02, 0x6f9c60, 0.2)); }); }
	// El río: dos botes amarrados y palos.
	for (const s of [-1, 1]) f.en(s * 5.2, 0.35, L + 9, 0, 0.5 * s, 0, () => { f.caja(0, 0, 0, 1.3, 0.5, 4, 0x4f8c9a, 0.2, [1.15, 1.1]); f.caja(0, 0.2, 0, 1, 0.2, 3.4, 0x3a2f44, 0.05); });
	for (let i = 0; i < 10; i++) f.en((i % 2 ? 1 : -1) * 3.6, 0, L + 6 + i * 0.9, 0, 0, z.entre(-0.1, 0.1), () => f.torno([[0.12, 0], [0.1, 1.5]], 0x5e4440, 6));
	// El callejón: tendederos con ropa.
	for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) f.caja(L + 6 + i * 2.2, 3.4 - Math.sin((k / 5) * 3.14) * 0.3, -2.5 + k, 0.03, 0.7, 0.6, [0xf2e6d0, 0xe07a7a, 0x74b8c8, 0xc7a0e0][(i + k) % 4], 0.01);
}
