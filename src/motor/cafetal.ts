// El Cafetal que se ve: hileras de matas con su grano rojo, el patio de secado, el beneficio y la ladera.
// Se juega en plano; lo que sube son las terrazas del norte y lo que baja es el valle, al sur.
import { Azar } from '../nucleo/azar';
import type { Caja, DatosMapa } from '../nucleo/mundo';
import { Forma } from './forma';
import { farol, poste, type Vestido } from './plaza';
import { Tablero } from './tablero';

const PALO = 0x6b4636, OSCURO = 0x4a3428, ROJO = 0xe0413f, HOJA = [0x3f7d4a, 0x4f9455, 0x2f6641, 0x67a85c], VALLE = -7;

/** Una mata de café: tronquitos, follaje en dos pisos, ramas que se salen y granos maduros. */
export function mata(f: Forma, x: number, z: number, a: Azar, alto = 1.5, ancho = 1.15, lejos = false) {
	const g = a.entre(0, 6.28), k = alto / 1.5;
	f.en(x, 0, z, 0, g, 0, () => {
		if (!lejos) for (const [i, w] of [[0.02, 0]]) f.en(i, 0, w, 0, 0, 0, () => f.torno([[0.05, 0], [0.04, 0.4 * k]], OSCURO, 4));
		f.torno([[0, 0.2 * k], [ancho * 0.44, 0.34 * k], [ancho * 0.5, 0.62 * k], [ancho * 0.36, 0.84 * k]], [HOJA[2], HOJA[0], HOJA[1]], 6); f.en(0, 0, 0, 0, 0.5, 0, () => f.torno([[ancho * 0.44, 0.78 * k], [ancho * 0.4, 1.04 * k], [ancho * 0.24, 1.32 * k], [0, 1.44 * k]], [HOJA[0], HOJA[1], HOJA[3]], 6));
		for (let i = 0; i < (lejos ? 4 : 8); i++) { const q = i * (lejos ? 1.57 : 0.79) + a.n() * 0.4, y = (0.42 + (i % 3) * 0.32) * k, r = ancho * (0.44 - (i % 3) * 0.05); f.en(Math.cos(q) * r, y, Math.sin(q) * r, 0, -q, -0.45 + a.n() * 0.5, () => { f.hoja(0.16, 0, 0, 0.42, 0.24, HOJA[(i + 1) % 4]); }); }
		if (!lejos) for (let i = 0; i < 4; i++) { const q = i * 1.57 + a.n(), y = (0.5 + a.n() * 0.62) * k, r = ancho * (0.5 - Math.max(0, y / k - 0.62) * 0.26); f.en(Math.cos(q) * r, y, Math.sin(q) * r, 0, 0, 0, () => f.torno([[0, -0.06], [0.06, 0], [0, 0.06]], i % 4 ? ROJO : 0xf0a53c, 4)); }
	});
}
/** Mata de guineo: tallo grueso y hojas anchas que caen. */
function guineo(f: Forma, x: number, z: number, h: number, a: Azar) {
	f.en(x, 0, z, a.entre(-0.08, 0.08), a.entre(0, 6), a.entre(-0.08, 0.08), () => {
		f.torno([[0.19, 0], [0.15, h * 0.6], [0.1, h]], 0x8a9a5c, 7);
		for (let i = 0; i < 7; i++) f.en(0, h - 0.05, 0, 0, i * 0.9, 0, () => { f.en(0, 0, 0, 0, 0, 0.55, () => f.hoja(0.55, 0, 0, 1.1, 0.46, HOJA[i % 2 ? 1 : 3], 1)); f.en(0.94, 0.57, 0, 0, 0, -0.5, () => f.hoja(0.5, 0, 0, 1.05, 0.46, HOJA[i % 2 ? 0 : 1], 0.2)); });
		if (h > 2.6) f.en(0.22, h - 0.55, 0, 0, 0, 0.2, () => { for (let i = 0; i < 4; i++) f.torno([[0.05, -i * 0.13], [0.17, -0.04 - i * 0.13], [0.05, -0.12 - i * 0.13]], 0xb8b04a, 6); });
	});
}

export function vestirCafetal(m: DatosMapa): Vestido {
	const t = new Tablero(), f = new Forma(), L = m.lado, a = new Azar(29), faroles: Vestido['faroles'] = [], S = L + 1.2;
	t.piso('surco', -L - 6, -L - 6, L + 6, S, 0, 5);
	// Caminos de tierra en cruz, y el patio de cemento con el café tendido alrededor del farol.
	t.piso('tierra', -2.7, -L - 30, 2.7, L + 26, 0.008, 4, 0xe8b898); t.piso('tierra', -L - 6, -2.7, L + 30, 2.7, 0.009, 4, 0xe8b898);
	t.piso('secado', -7, -7, 7, 7, 0.014, 7); t.piso('piedra', -2.6, -2.6, 2.6, 2.6, 0.02, 2.6, 0xe8d0c0);
	for (const s of [-1, 1]) { f.tabla(s * 7.05, 0.05, 0, 0.14, 0.1, 14.2, 0xa89a98); f.tabla(0, 0.05, s * 7.05, 14.2, 0.1, 0.14, 0xa89a98); }
	for (const [x, z, g] of [[-5.2, -5.4, 0.7], [5.6, 4.9, -0.5]]) f.en(x, 0.09, z, 0, g, 0, () => { f.tubo(0, 0, -0.9, 0.7, 0.022, PALO, 6); f.tabla(0, 0.02, -0.95, 0.75, 0.05, 0.12, 0x8a5f48); });
	const hileras: Caja[] = [];
	for (const b of m.cajas) {
		const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
		if (b.pieza === 'mata') { hileras.push(b); const n = Math.max(2, Math.round((b.x1 - b.x0) / 1.02)); for (let i = 0; i < n; i++) mata(f, b.x0 + ((i + 0.5) * (b.x1 - b.x0)) / n, cz + a.entre(-0.06, 0.06), a, b.alto * a.entre(0.92, 1.06)); }
		else if (b.pieza === 'terraza') terraza(t, f, b, a);
		else if (b.pieza === 'beneficio') beneficio(t, f, b);
		else if (b.pieza === 'baranda') { for (let x = b.x0 + 0.2; x < b.x1; x += 1.9) f.tabla(x, 0.55, cz, 0.13, 1.1, 0.13, PALO); for (const y of [0.45, 0.9]) f.tabla(cx, y, cz, b.x1 - b.x0, 0.1, 0.08, 0x8a5f48); }
		else if (b.pieza === 'orilla') { t.caja('piedra', b.x0, 0, b.z0, b.x1, b.alto, b.z1, 2.2, 0xe0c8bc); f.tabla(cx, b.alto + 0.06, cz, b.x1 - b.x0 + 0.2, 0.14, b.z1 - b.z0 + 0.2, 0xa07a68); }
		else if (b.pieza === 'cajas') cajuelas(t, f, b, cx, cz);
		else if (b.pieza === 'sacos') sacos(f, cx, cz, b.v ?? 0);
		else if (b.pieza === 'maquina') despulpadora(f, cx, cz);
		else if (b.pieza === 'tanque') tanque(f, cx, cz, b.alto);
		else if (b.pieza === 'poste') { poste(f, cx, cz); faroles.push({ x: cx, y: 3.75, z: cz }); }
		else if (b.pieza === 'farol') farol(f, cx, cz);
	}
	// Bombillos de fiesta entre los postes: aquí se cosechaba de noche.
	const [p, q, r, s] = faroles; if (s) for (const [u, v] of [[p, q], [q, s], [s, r], [r, p]]) guirnalda(f, u, v);
	ladera(t, f, L, a); valle(t, f, L, S, a);
	return { tablero: t, cosas: f, faroles };
}
/** Bombillos colgados entre dos puntos. Con `c`, uno de cada color. */
export function guirnalda(f: Forma, u: { x: number; z: number }, v: { x: number; z: number }, c = [0xffcf80], arriba = 4, cae = 0.7) {
	const n = Math.round(Math.hypot(v.x - u.x, v.z - u.z) / 0.8), g = Math.atan2(v.x - u.x, v.z - u.z);
	const alto = (k: number) => arriba - Math.sin(k * Math.PI) * cae, l = Math.hypot(v.x - u.x, v.z - u.z) / n;
	for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, y0 = alto(i / n), y1 = alto((i + 1) / n); f.en(u.x + (v.x - u.x) * k, (y0 + y1) / 2, u.z + (v.z - u.z) * k, 0, g, 0, () => { f.en(0, 0, 0, -Math.atan2(y1 - y0, l), 0, 0, () => f.hilo(-l * 0.52, l * 0.52, 0.013, 0x2a2440)); if (i % 2) f.luce(1, () => f.foco(0, -0.11, 0, 0.075, c[(i >> 1) % c.length])); }); }
}
/** Muro de piedra seca que aguanta la ladera, con monte encima que cuelga. */
function terraza(t: Tablero, f: Forma, b: Caja, a: Azar) {
	t.caja('piedra', b.x0, 0, b.z0, b.x1, b.alto, b.z1, 2.4, 0xd8bcae, 'surco');
	const ns = b.x1 - b.x0 > b.z1 - b.z0, de = ns ? b.x0 : b.z0, ha = ns ? b.x1 : b.z1, cara = ns ? b.z1 : b.x0, s = ns ? 1 : -1;
	for (let k = de + 0.3; k < ha; k += 0.8) { const h = a.entre(0.15, 0.7), c = cara + s * 0.03; if (ns) f.en(k, b.alto, c, 0, 0, a.entre(-0.3, 0.3), () => f.tabla(0, -h / 2 + 0.08, 0, 0.4, h, 0.05, HOJA[a.entero(4)], 1)); else f.en(c, b.alto, k, a.entre(-0.3, 0.3), 0, 0, () => f.tabla(0, -h / 2 + 0.08, 0, 0.05, h, 0.4, HOJA[a.entero(4)], 1)); }
	for (let k = de + 0.8; k < ha; k += 1.5) { if (ns) mata(f, k, cara - 1, a, 1.2, 1.1, true); else mata(f, cara + 1, k, a, 1.2, 1.1, true); }
	if (ns) f.en(de + (ha - de) * 0.4, 0, cara, 0, 0, 0, () => { for (let i = 0; i < 4; i++) f.caja(0, 0.12 + i * 0.18, 0.5 - i * 0.12, 1.5, 0.2, 0.3, 0xa07a68, 0.03); });
}
/** El beneficio: paredes blancas con zócalo, balcón de madera, techo de zinc y ventanas prendidas. */
function beneficio(t: Tablero, f: Forma, b: Caja) {
	const x = b.x1, h = b.alto, l = b.z1 - b.z0, azul = b.v ? 0x3f7f8f : 0xb8493f, tab = (z: number, y: number, s: number, w: number, a: number, d: number, k: number) => f.tabla(x + s, y, b.z0 + z, d, a, w, k);
	t.caja('estuco', b.x0, 0, b.z0, x, h, b.z1, 3.4, 0xffe8dc); t.caja('madera', x - 0.02, 2.62, b.z0, x + 0.06, h, b.z1, 1.6, 0xf0d0b8);
	tab(l / 2, 0.42, 0.05, l, 0.84, 0.1, azul); tab(l / 2, 2.6, 0.35, l, 0.16, 0.9, OSCURO); for (let z = 0.3; z < l; z += 0.62) tab(z, 3, 0.74, 0.09, 0.75, 0.07, 0x8a5f48); tab(l / 2, 3.4, 0.74, l, 0.1, 0.12, PALO); for (let z = 0.2; z < l + 0.1; z += (l - 0.4) / 4) tab(z, 1.3, 0.74, 0.15, 2.6, 0.15, PALO);
	for (const z of [l * 0.26, l * 0.74]) { tab(z, 1.15, 0.05, 1.7, 2.3, 0.1, OSCURO); for (const s of [-0.42, 0.42]) tab(z + s, 1.12, 0.11, 0.76, 2.15, 0.06, azul); for (const y of [0.5, 1.7]) tab(z, y, 0.15, 1.5, 0.1, 0.03, 0xe8d0b8); }
	f.luce(0.75, () => { for (let z = 1.6; z < l - 0.6; z += 2.6) tab(z, 3.55, 0.09, 1, 0.85, 0.06, 0xffc070); }); for (let z = 1.6; z < l - 0.6; z += 2.6) { tab(z, 3.55, 0.13, 0.07, 0.9, 0.03, OSCURO); tab(z, 3.55, 0.13, 1, 0.07, 0.03, OSCURO); }
	// Techo a dos aguas, bajo por el frente.
	const y = h + 0.02; t.cuadro('zinc', [[x + 1.2, y - 0.25, b.z1 + 0.3], [x + 1.2, y - 0.25, b.z0 - 0.3], [x - 2.4, y + 1.5, b.z0 - 0.3], [x - 2.4, y + 1.5, b.z1 + 0.3]], [[0, 0], [l / 3, 0], [l / 3, 1.3], [0, 1.3]], 0xd88a78); t.cuadro('zinc', [[x - 2.4, y + 1.5, b.z1 + 0.3], [x - 2.4, y + 1.5, b.z0 - 0.3], [x - 6, y - 0.25, b.z0 - 0.3], [x - 6, y - 0.25, b.z1 + 0.3]], [[0, 0], [l / 3, 0], [l / 3, 1.3], [0, 1.3]], 0xb87468);
	for (const z of [b.z0, b.z1]) f.en(x - 2.4, y, z, 0, 0, 0, () => { for (let i = 0; i < 6; i++) f.tabla(0, i * 0.24 + 0.1, 0, 4.6 - i * 0.78, 0.24, 0.1, 0xd8c0b4); });
	// Buganvilia en la esquina.
	for (let i = 0; i < 26; i++) { const k = (i * 0.618) % 1, u = (i * 0.37) % 1; f.en(x + 0.8 + u * 0.12, 1.1 + k * 2.7, b.v ? b.z0 + 0.1 + u * 1.3 * k : b.z1 - 0.1 - u * 1.3 * k, i, i * 2, 0, () => f.hoja(0, 0, 0, 0.32, 0.26, i % 3 ? 0xd8488a : HOJA[i % 4])); }
}
function cajuelas(t: Tablero, f: Forma, b: Caja, cx: number, cz: number) {
	t.caja('madera', b.x0, 0, b.z0, b.x1, b.alto, b.z1, 1.4); for (const x of [b.x0, b.x1]) for (const w of [b.z0, b.z1]) f.tabla(x, b.alto / 2, w, 0.1, b.alto + 0.04, 0.1, OSCURO);
	f.en(cx, b.alto, cz, 0, 0, 0, () => { f.torno([[0.52, 0], [0.4, 0.14], [0, 0.24]], ROJO, 9); for (let i = 0; i < 16; i++) { const q = i * 2.4, r = 0.1 + (i % 5) * 0.09; f.tabla(Math.cos(q) * r, 0.24 - r * 0.3, Math.sin(q) * r, 0.08, 0.08, 0.08, i % 3 ? 0xf0584c : 0xb02c38); } });
}
function sacos(f: Forma, x: number, z: number, v: number) {
	const saco = (a: number, y: number, w: number, g: number) => f.en(x + a, y, z + w, 0, g, 0, () => { f.caja(0, 0.2, 0, 0.86, 0.4, 0.56, 0xcfae7c, 0.15); f.tabla(0, 0.405, 0, 0.34, 0.01, 0.24, 0x8a5f48); f.caja(0.45, 0.24, 0, 0.12, 0.14, 0.2, 0xb8945f, 0.04); });
	saco(-0.46, 0, 0.24, 0.05); saco(0.46, 0, 0.26, -0.08); saco(-0.44, 0, -0.28, 0.1); saco(0.48, 0, -0.26, 0); saco(-0.4, 0.38, 0, 1.5); saco(0.42, 0.38, 0.02, v ? 0.2 : 1.7); if (v !== 1) saco(0, 0.74, 0, 0.3);
	if (v === 1) f.en(x + 0.1, 0.8, z, 0, 0, 0, () => { f.torno([[0.2, 0], [0.34, 0.3], [0.3, 0.3], [0, 0.22]], [0xb8945f, 0x8a5f48, ROJO], 10); });
}
/** La despulpadora: tolva, volante grande y el canal por donde sale el grano. */
function despulpadora(f: Forma, x: number, z: number) {
	f.en(x, 0, z, 0, 0, 0, () => {
		for (const [a, b] of [[-1.1, -0.7], [1.1, -0.7], [-1.1, 0.7], [1.1, 0.7]]) f.tabla(a, 0.55, b, 0.2, 1.1, 0.2, PALO); f.tabla(0, 1.08, 0, 2.7, 0.16, 1.8, 0x8a5f48);
		f.en(-0.2, 1.4, 0, 0, Math.PI / 2, 0, () => f.tubo(0, 0, -0.8, 0.8, 0.4, 0xb8493f, 12)); f.torno([[0.28, 1.72], [0.74, 2.24], [0.68, 2.24], [0.2, 1.8]], [0xc9a24d, 0xc9a24d, OSCURO], 4); f.tabla(-0.2, 1.72, 0, 1.2, 0.14, 0.7, 0x8f3a34);
		f.en(1.28, 1.4, 0, 0, 0, 0, () => { for (let i = 0; i < 14; i++) f.en(0, 0, 0, i * 0.449, 0, 0, () => f.tabla(0, 0.62, 0, 0.12, 0.09, 0.3, 0x3f4a62)); for (let i = 0; i < 3; i++) f.en(0, 0, 0, i * 1.047, 0, 0, () => f.tabla(0, 0, 0, 0.07, 1.24, 0.07, 0x55608c)); f.tabla(0.14, 0, 0, 0.3, 0.12, 0.12, 0x8f97ac); f.tabla(0.24, 0.5, 0, 0.26, 0.08, 0.08, PALO); });
		f.en(-0.2, 0.95, 1.05, 0.5, 0, 0, () => { f.tabla(0, 0, 0, 0.7, 0.05, 1.3, 0x8f97ac); for (const s of [-1, 1]) f.tabla(s * 0.35, 0.1, 0, 0.05, 0.2, 1.3, 0x6e7488); }); for (let i = 0; i < 20; i++) f.tabla(-0.4 + ((i * 0.618) % 1) * 0.5, 0.06 + (i % 3) * 0.05, 1.3 + ((i * 0.37) % 1) * 0.4, 0.09, 0.08, 0.09, i % 3 ? 0xe8cfa0 : ROJO);
	});
}
function tanque(f: Forma, x: number, z: number, h: number) {
	f.en(x, 0, z, 0, 0, 0, () => {
		for (const [a, b] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) f.tabla(a, 0.75, b, 0.18, 1.5, 0.18, PALO); f.tabla(0, 1.54, 0, 2.1, 0.14, 2.1, 0x8a5f48);
		f.torno([[0, 1.6], [0.98, 1.6], [0.94, h - 0.1], [1.04, h - 0.06], [0, h + 0.5]], [0x8a5f48, 0xa8785a, 0x5c4038, 0x8f97ac], 12); for (const y of [1.9, 2.5, 3.1]) f.torno([[0.985, y], [1.01, y + 0.02], [1.005, y + 0.08], [0.97, y + 0.1]], 0x4a4a60, 12); f.tabla(1.05, 1.3, 0, 0.1, 0.7, 0.1, 0x8f97ac);
	});
}
/** El monte: la ladera sube en terrazas sembradas y se pierde en la neblina; al este, la quebrada. */
function ladera(t: Tablero, f: Forma, L: number, a: Azar) {
	for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
		const z = -L - 4 - i * 5.4, y = 2.6 + i * 2, x0 = s > 0 ? 5.6 + i * 0.6 : -46, x1 = s > 0 ? 46 : -5.6 - i * 0.6;
		if (i) t.caja('piedra', x0, 0, z - 6, x1, y, z, 2.4, 0xb89c94, 'surco'); else t.caja('piedra', x0, 0, z - 6, x1, 2.55, z, 2.4, 0xb89c94, 'surco');
		if (i) for (let k = 0; k < 9; k++) { const x = s * (7.2 + i + k * 2.1); f.en(0, y, 0, 0, 0, 0, () => mata(f, x, z - 0.9, a, 1.1, 1.3, true)); }
		f.en(s * (9 + i * 8 + a.n() * 3), y - 0.1, z - 3, 0, 0, 0, () => guarumo(f, a.entre(4.5, 6.5), a));
	}
	for (let i = 0; i < 8; i++) f.en((i % 2 ? 1 : -1) * a.entre(3.4, 4.4), 0, -L - 8 - i * 1.9, 0, 0, 0, () => (i % 3 ? guineo(f, 0, 0, a.entre(2, 3), a) : guarumo(f, 5, a)));
	// La quebrada: agua que baja, piedras y guineos a los lados.
	t.piso('surco', L + 6, -40, L + 34, 40, -0.02, 5, 0xb8c0a8); t.piso('agua', L + 8.4, -40, L + 11.6, 40, 0.012, 5, 0xb8d8f0);
	for (let i = 0; i < 26; i++) { const z = -26 + i * 2.1, s = i % 2 ? 8.2 : 11.8; if (Math.abs(z) > 3) f.bola(L + s + a.entre(-0.4, 0.4), 0, z, a.entre(0.3, 0.75), [0x8a7f98, 0x9c90a4, 0x776d88][i % 3], 0.7, 1, 7); }
	for (let i = 0; i < 3; i++) f.tabla(L + 10, 0.12, -1.6 + i * 1.6, 4.6, 0.12, 1.2, i % 2 ? 0x8a5f48 : PALO);
	for (const [x, z] of [[4.4, -7.4], [5.4, 7], [7, -12], [7, 13], [13.4, -5], [13.6, 5.6], [15, -9.5], [15.5, 11]]) guineo(f, L + x, z, a.entre(2.2, 3.4), a);
}
/** Árbol flaco de sombra, con la copa en sombrillas. */
function guarumo(f: Forma, h: number, a: Azar) {
	f.torno([[0.16, 0], [0.11, h * 0.7], [0.07, h]], 0xa89c98, 7);
	for (let i = 0; i < 4; i++) { const q = i * 1.57 + a.n(), r = i ? 0.95 : 0, y = h + (i ? a.entre(-0.7, -0.1) : 0.15); if (i) f.en(Math.cos(q) * r * 0.5, y - 0.25, Math.sin(q) * r * 0.5, 0, -q, 0.5, () => f.tabla(0, 0, 0, 1.1, 0.06, 0.06, 0xa89c98)); f.en(Math.cos(q) * r, y, Math.sin(q) * r, 0, q, 0, () => f.torno([[0, 0.24], [0.5, 0.12], [0.85, -0.12], [0, 0]], [HOJA[3], HOJA[1], HOJA[2]], 7)); }
}
/** El sur se cae: el camino sigue por un filo y abajo quedan las luces del pueblo. */
function valle(t: Tablero, f: Forma, L: number, S: number, a: Azar) {
	t.pared('piedra', L + 34, S, -L - 34, S, VALLE, 0, 3, 0x9c8480);
	for (const s of [-1, 1]) { const x = s * 5.6, pie = s * 15; t.cuadro('surco', s > 0 ? [[pie, VALLE, L + 40], [pie, VALLE, S], [x, 0, S], [x, 0, L + 40]] : [[pie, VALLE, S], [pie, VALLE, L + 40], [x, 0, L + 40], [x, 0, S]], [[0, 0], [8, 0], [8, 2], [0, 2]], 0xb8a898); }
	t.piso('surco', -5.6, S, 5.6, L + 40, -0.01, 5); t.piso('surco', -95, S, 95, 110, VALLE, 9, 0x788478);
	for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1; f.en(s * a.entre(3.6, 5), 0, L + 6.5 + i * 1.9, 0, 0, 0, () => (i % 3 ? mata(f, 0, 0, a, 1.1, 1.2, true) : guineo(f, 0, 0, a.entre(1.8, 2.6), a))); }
	for (let i = 0; i < 9; i++) f.en(-34 + i * 8.6 + (Math.abs(-34 + i * 8.6) < 12 ? 16 : 0), VALLE, S + 7 + a.n() * 12, 0, 0, 0, () => guarumo(f, a.entre(5, 8), a));
	// El pueblo: casitas prendidas entre la neblina, con su iglesia.
	for (let i = 0; i < 30; i++) { const x = -52 + ((i * 0.618) % 1) * 104, z = S + 26 + ((i * 0.37) % 1) * 34; if (Math.abs(x) < 14) continue; f.en(x, VALLE, z, 0, a.entre(-0.4, 0.4), 0, () => { f.tabla(0, 1.1, 0, 3, 2.2, 2.6, 0x8a7f98); f.en(0, 2.5, 0, 0, 0, 0, () => f.torno([[2.3, -0.3], [0, 1]], 0x8f4a48, 4)); f.luce(1, () => { for (const q of [-0.7, 0.7]) f.tabla(q, 1.2, -1.33, 0.5, 0.6, 0.06, 0xffc070); }); }); }
	f.en(-24, VALLE, S + 44, 0, 0, 0, () => { f.tabla(0, 3, 0, 5, 6, 7, 0xb8acc0); f.tabla(0, 7, -3, 2, 8, 2, 0xb8acc0); f.en(0, 11, -3, 0, 0.78, 0, () => f.torno([[1.5, 0], [0, 2.6]], 0x8f4a48, 4)); f.luce(1, () => f.tabla(0, 8.6, -4.03, 0.8, 1.2, 0.06, 0xd6a6ff)); });
}
