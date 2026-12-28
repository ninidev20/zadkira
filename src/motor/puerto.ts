// El Puerto que se ve: contenedores, bodegas, la grúa sobre el farol y el mar por dos lados.
import { Azar } from '../nucleo/azar';
import type { Caja, DatosMapa } from '../nucleo/mundo';
import { Forma } from './forma';
import { farol, poste, type Vestido } from './plaza';
import { Tablero } from './tablero';

const COLOR = [0xd2584a, 0x3f8fa8, 0xe0a03c, 0x5a9a6a, 0x8a5fc0, 0xc85f8f, 0xd8d2e2], HIERRO = 0x3b4668, AMARILLO = 0xe8b23c, AGUA = -1.15;
/** Hasta dónde llega el agua, para los brillos que se mueven. */
export const MAR = AGUA + 0.02;

export function vestirPuerto(m: DatosMapa): Vestido {
	const t = new Tablero(), f = new Forma(), L = m.lado, z = new Azar(17), faroles: Vestido['faroles'] = [], R = L + 0.6;
	t.piso('concreto', -L - 6, -L - 6, R, R, 0, 6);
	t.piso('piedra', -2.6, -2.6, 2.6, 2.6, 0.012, 2.6, 0xc8d0ea);
	t.piso('concreto', -L - 34, -L - 34, -L - 6, L + 8, 0.002, 6, 0xb8b0cc); t.piso('concreto', -L - 6, -L - 34, L + 8, -L - 6, 0.002, 6, 0xb8b0cc);
	// Mar por el este y por el sur, con el borde del muelle y sus defensas de llanta.
	t.piso('agua', R - 0.1, -70, 95, 95, AGUA, 7); t.piso('agua', -70, R - 0.1, R - 0.1, 95, AGUA, 7);
	t.pared('piedra', R, R, R, -L - 8, AGUA, 0, 2.6, 0xb0a8cc); t.pared('piedra', -L - 8, R, R, R, AGUA, 0, 2.6, 0xb0a8cc);
	for (let k = -18; k < 21; k += 4.4) if (Math.abs(k) > 3.8) for (const [x, w, g] of [[R + 0.1, k, 0], [k, R + 0.1, 1]] as const) f.en(x, -0.45, w, 0, g ? 0 : Math.PI / 2, 0, () => f.en(0, 0, 0, Math.PI / 2, 0, 0, () => f.torno([[0.2, -0.13], [0.42, -0.13], [0.42, 0.13], [0.2, 0.13]], 0x24203a, 10)));
	// Rayas de maniobra en el piso, gastadas.
	const raya = (x: number, w: number, a: number, b: number, c = AMARILLO) => f.tabla(x, 0.012, w, a, 0.014, b, c);
	for (let i = -19; i < 20; i += 1.5) if (z.n() > 0.18) { if (Math.abs(i) > 3) { raya(3.4, i, 0.14, 1.1); raya(-3.4, i, 0.14, 1.1); raya(i, 3.4, 1.1, 0.14); raya(i, -3.4, 1.1, 0.14); } }
	for (const s of [1, -1]) for (let i = 0; i < 26; i++) if (Math.abs(-19 + i * 1.5) > 3.6) { f.en(s > 0 ? L - 0.55 : -19 + i * 1.5, 0.013, s > 0 ? -19 + i * 1.5 : L - 0.55, 0, s > 0 ? 0.7 : 0.85, 0, () => f.tabla(0, 0, 0, 0.8, 0.012, 0.22, AMARILLO)); }
	for (const b of m.cajas) {
		const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
		if (b.pieza === 'contenedor') contenedor(t, f, b, cx, cz);
		else if (b.pieza === 'bodega') bodega(t, f, b);
		else if (b.pieza === 'cajas') { t.caja('madera', b.x0, 0, b.z0, b.x1, b.alto, b.z1, 1.4); for (const x of [b.x0, b.x1]) for (const w of [b.z0, b.z1]) f.tabla(x, b.alto / 2, w, 0.1, b.alto + 0.04, 0.1, 0x5c4038); }
		else if (b.pieza === 'borde') { t.caja('piedra', b.x0, 0, b.z0, b.x1, b.alto, b.z1, 2.6, 0xd8d0ea); f.tabla(cx, b.alto + 0.01, cz, b.x1 - b.x0 - 0.1, 0.02, b.z1 - b.z0 - 0.1, AMARILLO); }
		else if (b.pieza === 'bita') { f.en(cx, 0, cz, 0, 0, 0, () => f.torno([[0.3, 0], [0.28, 0.12], [0.17, 0.18], [0.16, 0.5], [0.27, 0.56], [0.27, 0.68], [0, 0.72]], 0x4a4462, 12)); f.en(cx, 0.36, cz, 0, 0, 0, () => f.torno([[0.17, -0.1], [0.23, -0.07], [0.23, 0.07], [0.17, 0.1]], 0xc9b48a, 10)); }
		else if (b.pieza === 'orilla') { if (b.v) { f.en(cx, AGUA - 0.4, cz, 0, 0, 0, () => f.torno([[0.34, 0], [0.32, 2.6], [0.2, 2.7], [0, 2.7]], 0x5e4440, 10)); } else { t.caja('piedra', b.x0, 0, b.z0, b.x1, b.alto, b.z1, 2.6); f.tabla(cx, b.alto + 0.05, cz, b.x1 - b.x0 + 0.2, 0.12, b.z1 - b.z0 + 0.2, AMARILLO); } }
		else if (b.pieza === 'poste') { poste(f, cx, cz); faroles.push({ x: cx, y: 3.75, z: cz }); }
		else if (b.pieza === 'farol') farol(f, cx, cz);
	}
	grua(f); muelles(t, f, L); lejos(t, f, L, z);
	return { tablero: t, cosas: f, faroles };
}
function contenedor(t: Tablero, f: Forma, b: Caja, cx: number, cz: number) {
	const x = b.x1 - b.x0 > b.z1 - b.z0, pisos = Math.round(b.alto / 2.6);
	for (let i = 0; i < pisos; i++) {
		const c = COLOR[((b.v ?? 0) + i * 3) % COLOR.length], y = i * 2.6, a = y + 2.56, d = i ? 0.1 : 0, x0 = b.x0 + d, x1 = b.x1 - d, z0 = b.z0, z1 = b.z1, u: [number, number, number, number] = [0, 0, 1, 1], p: [number, number, number, number] = [0, 0, 0.42, 1];
		t.pared('contenedor', x0, z1, x1, z1, y, a, x ? u : p, c, i ? 1 : 0.7); t.pared('contenedor', x1, z0, x0, z0, y, a, x ? u : p, c, i ? 1 : 0.7); t.pared('contenedor', x1, z1, x1, z0, y, a, x ? p : u, c, i ? 1 : 0.7); t.pared('contenedor', x0, z0, x0, z1, y, a, x ? p : u, c, i ? 1 : 0.7);
		t.piso('zinc', x0, z0, x1, z1, a, 2, c);
		// Puertas con sus cuatro barras en una punta.
		for (const s of [-0.72, -0.28, 0.28, 0.72]) { if (x) { f.tabla(x1 + 0.03, y + 1.28, cz + s, 0.05, 2.3, 0.05, 0xd8d4e6); f.tabla(x1 + 0.05, y + 1.05, cz + s, 0.05, 0.06, 0.24, 0xd8d4e6); } else { f.tabla(cx + s, y + 1.28, z1 + 0.03, 0.05, 2.3, 0.05, 0xd8d4e6); f.tabla(cx + s, y + 1.05, z1 + 0.05, 0.24, 0.06, 0.05, 0xd8d4e6); } }
		for (const sx of [x0, x1]) for (const sz of [z0, z1]) for (const sy of [y + 0.09, a - 0.09]) f.tabla(sx, sy, sz, 0.2, 0.18, 0.2, 0x2f2c44);
	}
}
/** Bodega de zinc con portón, franja de color, ventanas prendidas arriba y techo. */
function bodega(t: Tablero, f: Forma, b: Caja) {
	const n = Math.abs(b.z0 + b.z1) > Math.abs(b.x0 + b.x1) && b.z1 < 0 ? 1 : 0, c = [0x7a9ac0, 0xc07a86, 0x8ab0a0, 0xb8a078][(b.v ?? 0) % 4], h = b.alto, w = n ? b.x1 - b.x0 : b.z1 - b.z0, pt = (a: number, y: number, s: number): [number, number, number] => (n ? [b.x0 + a, y, b.z1 + s] : [b.x1 + s, y, b.z1 - a]);
	t.caja('zinc', b.x0, 0, b.z0, b.x1, h, b.z1, 3, c); const tab = (a: number, y: number, s: number, l: number, alto: number, d: number, k: number) => { const p = pt(a, y, s); f.tabla(p[0], p[1], p[2], n ? l : d, alto, n ? d : l, k); };
	tab(w / 2, 0.35, 0.05, w, 0.7, 0.1, 0x57506e); tab(w / 2, h, 0.1, w + 0.3, 0.22, 0.5, 0xe6dff0); tab(w / 2, h - 0.75, 0.04, w, 0.36, 0.08, AMARILLO);
	for (const a of [w * 0.28, w * 0.74]) { tab(a, 1.55, 0.06, 4, 3.1, 0.1, 0x4a4462); for (let i = 0; i < 7; i++) tab(a, 0.3 + i * 0.42, 0.13, 3.7, 0.34, 0.06, i % 2 ? 0x8c86a8 : 0x9d97b8); for (const s of [-1, 1]) tab(a + s * 2.05, 1.6, 0.14, 0.2, 3.3, 0.16, AMARILLO); f.luce(0.9, () => tab(a, 3.62, 0.25, 0.5, 0.16, 0.3, 0xffd08a)); }
	f.luce(0.75, () => { for (let a = 1.4; a < w - 0.6; a += 2.1) if (Math.round(a * 3) % 4) tab(a, 3.95, 0.05, 1.1, 0.4, 0.08, 0xffc070); });
}
/** El pórtico que cruza sobre el farol, con el gancho y la cabina prendida. */
function grua(f: Forma) {
	const viga = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, g: number, c: number) => { const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, l = Math.hypot(dx, dy, dz); f.en((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, 0, Math.atan2(-dz, dx), 0, () => f.en(0, 0, 0, 0, 0, Math.asin(dy / l), () => f.tabla(0, 0, 0, l, g, g, c))); };
	for (const x of [-7.4, 7.4]) { for (const z of [-3.4, 3.4]) { f.tabla(x, 4.9, z, 0.6, 9.4, 0.6, HIERRO); f.tabla(x, 0.25, z, 1.1, 0.5, 1.1, 0x2c2a44); for (let i = 0; i < 4; i++) f.tabla(x, 0.75 + i * 0.4, z, 0.63, 0.2, 0.63, i % 2 ? 0x2c2a44 : AMARILLO); } viga(x, 4.2, -3.4, x, 4.2, 3.4, 0.3, HIERRO); viga(x, 4.2, -3.4, x, 9.4, 3.4, 0.18, HIERRO); viga(x, 4.2, 3.4, x, 9.4, -3.4, 0.18, HIERRO); }
	for (const z of [-3.4, 3.4]) { f.tabla(3, 9.8, z, 27, 0.55, 0.5, AMARILLO); for (let i = 0; i < 17; i++) f.en(-9.7 + i * 1.6, 10.45, z, 0, 0, i % 2 ? 0.75 : -0.75, () => f.tabla(0, 0, 0, 0.12, 1.5, 0.12, HIERRO)); f.tabla(3, 11, z, 27, 0.2, 0.2, HIERRO); }
	for (const x of [-10, -4, 3, 9, 16]) f.tabla(x, 9.8, 0, 0.3, 0.3, 6.8, HIERRO);
	f.caja(3.6, 9.2, 0, 2, 0.9, 5, 0x6b7696, 0.08); f.caja(5.4, 8.6, 1.9, 1.5, 1.4, 1.4, 0xd8d2e2, 0.08); f.luce(0.8, () => { f.tabla(5.4, 8.75, 1.17, 1.2, 0.6, 0.04, 0xffd08a); f.tabla(6.17, 8.75, 1.9, 0.04, 0.6, 1.1, 0xffd08a); });
	// Los cables y el gancho cuelgan a un lado, para no tapar la llama.
	for (const s of [-1, 1]) f.tabla(3.6 + s * 0.35, 7.4, -1, 0.04, 3, 0.04, 0x1d1a30); f.caja(3.6, 5.85, -1, 0.9, 0.36, 0.4, AMARILLO, 0.05); f.en(3.6, 5.4, -1, 0, 0, 0, () => { f.tabla(0, 0.15, 0, 0.12, 0.3, 0.12, 0x8f97ac); f.tabla(0.12, -0.05, 0, 0.32, 0.12, 0.12, 0x8f97ac); f.tabla(0.24, 0.07, 0, 0.1, 0.2, 0.12, 0x8f97ac); });
	f.luce(1, () => { for (const x of [-10, 16.3]) f.bola(x, 11.25, 0, 0.14, 0xff4a5a, 1, 1, 8); });
}
/** Los dos muelles de tabla por donde suben los del agua. */
function muelles(t: Tablero, f: Forma, L: number) {
	t.piso('madera', L + 0.5, -3.1, L + 13, 3.1, 0.02, 2.4); t.piso('madera', -3.1, L + 0.5, 3.1, L + 13, 0.02, 2.4);
	for (const s of [-1, 1]) for (let i = 0; i < 4; i++) for (const e of [0, 1]) { const a = L + 2 + i * 3.4, x = e ? s * 3 : a, z = e ? a : s * 3; if (i === 1) continue; f.en(x, AGUA - 0.4, z, 0, 0, 0, () => f.torno([[0.17, 0], [0.16, 2.3], [0, 2.36]], 0x5e4440, 8)); }
	for (const e of [0, 1]) for (const s of [-1, 1]) f.tabla(e ? s * 3.1 : L + 6.8, -0.14, e ? L + 6.8 : s * 3.1, e ? 0.14 : 12.6, 0.3, e ? 12.6 : 0.14, 0x6b4a40);
}
/** Lo que se ve de lejos: pilas en el patio, un barco pesquero, un carguero y las grúas del otro lado. */
function lejos(t: Tablero, f: Forma, L: number, z: Azar) {
	const pila = (x: number, w: number, n: number, g: boolean) => { for (let i = 0; i < n; i++) { const c = COLOR[z.entero(COLOR.length)]; t.caja('contenedor', x - (g ? 1.22 : 3), i * 2.6, w - (g ? 3 : 1.22), x + (g ? 1.22 : 3), i * 2.6 + 2.56, w + (g ? 3 : 1.22), 6, c, 'zinc'); } };
	for (let i = 0; i < 5; i++) { pila(-L - 9 - (i % 2) * 7, -13 + i * 6.4 + (Math.abs(-13 + i * 6.4) < 4 ? 7 : 0), 1 + z.entero(3), false); pila(-13 + i * 6.6 + (Math.abs(-13 + i * 6.6) < 4 ? 7 : 0), -L - 10 - (i % 2) * 6, 1 + z.entero(3), true); }
	// La lancha, amarrada al muelle del sur.
	f.en(-9, AGUA + 0.35, L + 5.5, 0, 0.12, 0, () => { f.caja(0, 0.25, 0, 7.4, 1.1, 2.4, 0xd8d2e2, 0.3, [1.06, 1.15]); f.caja(0, 0.72, 0, 7.6, 0.16, 2.8, 0xc9434a, 0.05); f.caja(-1.6, 1.6, 0, 2.2, 1.7, 1.7, 0x3f8fa8, 0.08); f.caja(-1.6, 2.5, 0, 2.6, 0.14, 2, 0xe6dff0, 0.04); f.luce(0.8, () => { f.tabla(-0.48, 1.8, 0, 0.04, 0.6, 1.3, 0xffd08a); f.tabla(-1.6, 1.8, -0.87, 1.5, 0.6, 0.04, 0xffd08a); }); f.tabla(1.4, 2.4, 0, 0.1, 3.4, 0.1, 0x6b4a40); f.en(1.4, 3.6, 0, 0, 0, -1, () => f.tabla(0, 0.9, 0, 0.07, 2, 0.07, 0x6b4a40)); f.luce(1, () => f.bola(1.4, 4.2, 0, 0.12, 0x8ff2c0, 1, 1, 8)); });
	// El carguero, prendido y quieto.
	f.en(L + 34, AGUA, -14, 0, 0.1, 0, () => { f.caja(0, 2.4, 0, 9, 5.4, 46, 0x35405f, 0.8, [1.05, 1.03]); f.tabla(0, 0.2, 0, 9.2, 0.7, 46.2, 0x8f3b46); f.tabla(0, 9, 19, 8.4, 8, 5, 0xc8c2d6); f.luce(0.9, () => { for (let k = 0; k < 4; k++) for (let i = 0; i < 6; i++) f.tabla(-3.4 + i * 1.35, 6.6 + k * 1.8, 16.45, 0.6, 0.6, 0.06, (i + k) % 3 ? 0xffd08a : 0x6a5f86); }); for (let k = 0; k < 12; k++) for (let y = 0; y < 1 + ((k * 7) % 3); y++) for (const s of [-1, 1]) f.tabla(s * 2.1, 6.4 + y * 2.5, -20 + k * 3, 4, 2.4, 2.7, COLOR[(k * 3 + y * 2 + (s > 0 ? 1 : 0)) % 7]); });
	for (const [x, w] of [[-26, 46], [-6, 58], [20, 62]]) f.en(x, AGUA, w, 0, 0.3, 0, () => { for (const s of [-1, 1]) { f.tabla(s * 3, 7, 0, 0.7, 16, 0.7, 0x46507a); f.tabla(s * 3, 7, 6, 0.7, 16, 0.7, 0x46507a); } f.tabla(0, 15, 3, 7.4, 1, 7, 0x46507a); f.tabla(0, 16, -9, 1.2, 0.9, 30, 0x55608c); f.en(0, 20, -4, 0.42, 0, 0, () => f.tabla(0, 0, 0, 0.3, 0.3, 18, 0x46507a)); f.luce(1, () => f.bola(0, 25, 4, 0.4, 0xff4a5a, 1, 1, 8)); });
	f.tabla(0, AGUA + 0.6, 88, 170, 3, 3, 0x2a2850); f.luce(0.9, () => { for (let i = 0; i < 40; i++) f.tabla(-80 + i * 4.1 + z.n() * 2, 0.6 + z.n() * 1.6, 86.2, 0.6, 0.4, 0.1, z.n() < 0.7 ? 0xffc070 : 0x9fd0ff); });
}
