// La Feria que se ve: aserrín con confeti, toldos rayados, fondas prendidas, carritos regados y, detrás de
// la cerca, la rueda grande dando vueltas sola. Lo que se mueve va en mallas aparte, con sus huesos.
import { Azar } from '../nucleo/azar';
import { JUEGOS } from '../nucleo/juegos';
import type { Caja, DatosMapa } from '../nucleo/mundo';
import { guirnalda } from './cafetal';
import { Forma } from './forma';
import { banderines, farol, poste, type Vestido } from './plaza';
import { Tablero } from './tablero';

const PALO = 0x7a5140, OSCURO = 0x33284a, CREMA = 0xf2e2c8, ORO = 0xffd36a;
export const FIESTA = [0xff5d73, 0xffc23d, 0x52d1b8, 0xb56bff, 0xff9a3d, 0x5aa8ff];
/** Filas de la hoja de letreros, de abajo hacia arriba. */
const LETRERO = { feria: 0, tiro: 1, boletos: 2, baile: 3, lola: 4, tito: 5, raspado: 6, tagada: 7 } as const;
/** Dónde está la rueda grande y de qué porte es. */
export const RUEDA = { x: 0, y: 10.4, z: -40, r: 8.6 };
const vuelta = (n: number, f: (a: number, i: number) => void) => { for (let i = 0; i < n; i++) f((i / n) * 6.283, i); };

export function vestirFeria(m: DatosMapa): Vestido {
	const t = new Tablero(), f = new Forma(), L = m.lado, a = new Azar(47), faroles: Vestido['faroles'] = [];
	const letra = (k: keyof typeof LETRERO, ax: number, az: number, bx: number, bz: number, y0: number, y1: number) => t.pared('letreros', ax, az, bx, bz, y0, y1, [0, LETRERO[k] / 8, 1, (LETRERO[k] + 1) / 8]);
	t.piso('aserrin', -L - 6, -L - 6, L + 6, L + 6, 0, 6);
	t.piso('piedra', -2.6, -2.6, 2.6, 2.6, 0.012, 2.6, 0xe4d4e6);
	for (const [x0, z0, x1, z1] of [[-L - 34, -L - 46, L + 34, -L - 6], [-L - 34, L + 6, L + 34, L + 40], [-L - 34, -L - 6, -L - 6, L + 6], [L + 6, -L - 6, L + 34, L + 6]]) t.piso('tierra', x0, z0, x1, z1, -0.01, 5, 0xa89ac0);
	// Caminos de tabla en las cuatro entradas, donde el piso se hace barro.
	for (const g of m.puertas) for (let i = 0; i < 7; i++) { const k = L - 3.4 + i * 1.3; f.en(g.dz ? 0 : Math.sign(g.x) * k, 0.012, g.dz ? Math.sign(g.z) * k : 0, 0, (g.dz ? 0 : Math.PI / 2) + a.entre(-0.04, 0.04), 0, () => f.tabla(0, 0, 0, 5, 0.03, 0.9, [0x9a7560, 0x866352, 0xa8826a][i % 3])); }
	for (const b of m.cajas) {
		const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, v = b.v ?? 0;
		if (b.pieza === 'cerca') cerca(f, b, cz, a);
		else if (b.pieza === 'carpa') carpa(t, f, b);
		else if (b.pieza === 'fonda') { fonda(t, f, b, v, a); letra(v ? 'tito' : 'lola', b.x1 + 0.16, cz + 3, b.x1 + 0.16, cz - 3, 3.5, 4.25); }
		else if (b.pieza === 'orilla') pilar(f, cx, cz, b.alto, v);
		else if (b.pieza === 'caseta') { caseta(t, f, b, cx, a); letra('tiro', b.x0 + 0.5, b.z1 + 0.58, b.x1 - 0.5, b.z1 + 0.58, 3.02, 3.62); }
		else if (b.pieza === 'taquilla') { taquilla(t, f, b, cx, cz); letra('boletos', cx - 0.8, b.z1 + 0.13, cx + 0.8, b.z1 + 0.13, 2.25, 2.6); }
		else if (b.pieza === 'sillas') palo(f, cx, cz, b.alto);
		else if (b.pieza === 'raspao') { raspao(f, cx, cz, v); }
		else if (b.pieza === 'chocon') chocon(f, cx, cz, v);
		else if (b.pieza === 'bocina') bocina(f, b, cx, cz);
		else if (b.pieza === 'cajas') { t.caja('madera', b.x0, 0, b.z0, b.x1, b.alto, b.z1, 1.4); for (const x of [b.x0, b.x1]) for (const w of [b.z0, b.z1]) f.tabla(x, b.alto / 2, w, 0.1, b.alto + 0.04, 0.1, 0x5c4038); for (let i = 0; i < 9; i++) f.en(cx - 0.4 + (i % 3) * 0.4, b.alto, cz - 0.4 + Math.floor(i / 3) * 0.4, 0, 0, 0, () => f.torno([[0.07, 0], [0.07, 0.2], [0.03, 0.27], [0.03, 0.34], [0, 0.34]], [FIESTA[i % 6], FIESTA[i % 6], CREMA], 6)); }
		else if (b.pieza === 'poste') { poste(f, cx, cz); faroles.push({ x: cx, y: 3.75, z: cz }); }
		else if (b.pieza === 'farol') farol(f, cx, cz);
	}
	// Ruedos de los juegos: hasta dónde llegan, pintado en el piso con bombillos.
	for (const j of m.juegos ?? []) {
		const r = j.k === 'sillas' ? JUEGOS.sillas.radio : j.k === 'tagada' ? JUEGOS.tagada.radio + 0.3 : 0; if (!r) continue;
		vuelta(j.k === 'sillas' ? 34 : 24, (g, i) => f.en(j.x + Math.sin(g) * r, 0.02, j.z + Math.cos(g) * r, 0, g, 0, () => { f.tabla(0, 0, 0, (r * 6.283) / (j.k === 'sillas' ? 34 : 24) + 0.02, 0.05, 0.2, i % 2 ? 0xd8434f : CREMA); if (i % 2) f.luce(0.9, () => f.tabla(0, 0.05, 0, 0.12, 0.05, 0.12, ORO)); }));
	}
	banderines(f, faroles); const [p, , , s] = faroles, g = (x: number, z: number) => ({ x, z });
	if (s) for (const [u, w] of [[p, g(-11.5, -10.5)], [faroles[1], g(11.5, -14.6)], [faroles[2], g(-20, 6)], [s, g(20, 6)]] as [{ x: number; z: number }, { x: number; z: number }][]) guirnalda(f, u, w, FIESTA);
	afuera(t, f, L, a, letra);
	return { tablero: t, cosas: f, faroles };
}

/** Cerca de estacas pintadas, con su hilera de bombillos. */
function cerca(f: Forma, b: Caja, z: number, a: Azar) {
	const w = b.x1 - b.x0, n = Math.round(w / 0.42);
	for (let i = 0; i < n; i++) { const x = b.x0 + ((i + 0.5) * w) / n; f.en(x, 0, z, a.entre(-0.03, 0.03), 0, a.entre(-0.03, 0.03), () => f.tabla(0, b.alto / 2, 0, 0.26, b.alto - (i % 2) * 0.12, 0.07, i % 2 ? CREMA : [0xd8434f, 0x3f9f94, 0xe0a83a][Math.floor(i / 6) % 3], 0.7)); }
	for (const y of [0.35, 0.8]) f.tabla((b.x0 + b.x1) / 2, y, z - 0.09, w, 0.09, 0.06, PALO);
	for (let i = 0; i <= 4; i++) { const x = b.x0 + (i * w) / 4; f.tabla(x, 1.3, z, 0.14, 2.6, 0.14, PALO); if (i < 4) guirnalda(f, { x, z }, { x: x + w / 4, z }, FIESTA, 2.6, 0.45); }
}
/** Los dos pilares de cada entrada: barril rayado con una bola prendida. */
function pilar(f: Forma, x: number, z: number, h: number, v: number) {
	for (let i = 0; i < 6; i++) f.en(x, (i * h) / 6, z, 0, 0, 0, () => f.torno([[0.86 - i * 0.03, 0], [0.83 - i * 0.03, h / 6]], i % 2 ? CREMA : v ? 0x3f9f94 : 0xd8434f, 12));
	f.en(x, h, z, 0, 0, 0, () => { f.torno([[0.95, -0.02], [0.95, 0.18], [0.4, 0.3]], [0xe0a83a, 0xc48a2c], 12); f.luce(1, () => f.bola(0, 0.62, 0, 0.36, v ? 0x9ff0e0 : 0xffc890, 1, 1, 10)); vuelta(8, (g) => f.luce(1, () => f.foco(Math.cos(g) * 0.9, 0.22, Math.sin(g) * 0.9, 0.082, ORO))); });
}
/** El toldo grande del baile: lona rayada, faldón de ondas y tres puntas con bandera. */
function carpa(t: Tablero, f: Forma, b: Caja) {
	const x = b.x0, h = b.alto, l = b.z1 - b.z0, lona = b.v ? 'lona2' : 'lona' as const, hondo = 9;
	t.pared(lona, x, b.z0, x, b.z1, 0, h, [0, 0, l / 5.6, 1]); t.pared(lona, x + hondo, b.z0, x, b.z0, 0, h, [0, 0, hondo / 5.6, 1]); t.pared(lona, x, b.z1, x + hondo, b.z1, 0, h, [0, 0, hondo / 5.6, 1]);
	// Techo en tres picos, y el faldón que cuelga por el frente.
	for (let i = 0; i < 3; i++) { const z0 = b.z0 + (i * l) / 3 - 0.2, z1 = b.z0 + ((i + 1) * l) / 3 + 0.2, X0 = x - 0.7, X1 = x + hondo, cz = (z0 + z1) / 2, cx = x + hondo / 2, y = h - 0.05, Y = h + 4.2; for (const q of [[[X0, z0], [X0, z1]], [[X0, z1], [X1, z1]], [[X1, z0], [X0, z0]]] as [number, number][][]) t.cuadro(lona, [[q[0][0], y, q[0][1]], [q[1][0], y, q[1][1]], [cx, Y, cz], [cx, Y, cz]], [[0, 0], [1.4, 0], [0.7, 1], [0.7, 1]], 0xffffff, [1, 0.8]); f.tabla(cx, Y + 0.8, cz, 0.1, 1.8, 0.1, PALO); f.tabla(cx, Y + 1.4, cz + 0.55, 0.03, 0.5, 1, FIESTA[i]); }
	const n = Math.round(l / 0.7); for (let i = 0; i < n; i++) { const z = b.z0 + ((i + 0.5) * l) / n; f.en(x - 0.7, h - 0.36, z, 0, 0, 0, () => { f.tabla(0, 0, 0, 0.05, 0.66, l / n - 0.02, i % 2 ? CREMA : b.v ? 0x2f8f8a : 0xc83c4a); f.luce(1, () => f.foco(-0.03, -0.38, 0, 0.082, i % 3 ? ORO : FIESTA[i % 6])); }); }
	// Entradas de cortina, con la luz del baile que se escapa.
	for (const k of [0.26, 0.74]) { const z = b.z0 + l * k; f.luce(0.55, () => f.tabla(x - 0.02, 1.35, z, 0.06, 2.7, 1.9, b.v ? 0x7f4fd8 : 0xe0803a)); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) f.en(x - 0.1, 2.7, z + s * (1.05 - i * 0.24), 0, 0, 0, () => f.en(0, 0, 0, -s * (0.02 + i * 0.1), 0, 0, () => f.tabla(0, -1.32, 0, 0.09, 2.7, 0.25, i % 2 ? 0x8f2c4a : 0xb03a56))); f.tabla(x - 0.12, 2.78, z, 0.14, 0.2, 2.6, 0xe0a83a); }
	for (let i = 0; i <= 4; i++) { const z = b.z0 + (i * l) / 4; f.tabla(x - 0.68, h / 2, z, 0.12, h, 0.12, i % 2 ? 0xe0a83a : CREMA); }
}
/** Fondas de tabla y penca: mostrador, ollas al fuego, banquitos y su menú. */
function fonda(t: Tablero, f: Forma, b: Caja, v: number, a: Azar) {
	const x = b.x1, h = b.alto, l = b.z1 - b.z0, tono = v ? 0xe0b088 : 0xb8d0c0;
	t.caja('madera', b.x0, 0, b.z0, x - 1, h, b.z1, 1.8, tono); t.caja('madera', x - 1, 0, b.z0, x, 1.12, b.z1, 1.8, tono); f.tabla(x - 0.35, 1.17, (b.z0 + b.z1) / 2, 1.1, 0.12, l + 0.1, 0x9a6a4c);
	f.luce(0.42, () => f.tabla(x - 0.98, 2.1, (b.z0 + b.z1) / 2, 0.04, 1.7, l - 0.6, 0xc07848));
	// Techo de penca en dos caídas, con flecos.
	const y = h + 0.1; t.cuadro('penca', [[x + 1.1, y - 0.35, b.z1 + 0.3], [x + 1.1, y - 0.35, b.z0 - 0.3], [x - 2.2, y + 1.5, b.z0 - 0.3], [x - 2.2, y + 1.5, b.z1 + 0.3]], [[0, 0], [l / 2, 0], [l / 2, 1.8], [0, 1.8]]); t.cuadro('penca', [[x - 2.2, y + 1.5, b.z1 + 0.3], [x - 2.2, y + 1.5, b.z0 - 0.3], [x - 5.2, y - 0.35, b.z0 - 0.3], [x - 5.2, y - 0.35, b.z1 + 0.3]], [[0, 0], [l / 2, 0], [l / 2, 1.8], [0, 1.8]], 0xc0b0b8);
	for (let i = 0; i < 40; i++) f.en(x + 1.1, y - 0.36, b.z0 - 0.2 + (i * (l + 0.4)) / 39, 0, 0, a.entre(-0.2, 0.2), () => f.tabla(0, -0.16, 0, 0.04, a.entre(0.3, 0.5), 0.3, i % 2 ? 0xb89458 : 0x96753f, 1));
	const n = 4; for (let i = 0; i <= n; i++) f.tabla(x + 0.1, h / 2, b.z0 + 0.1 + (i * (l - 0.2)) / n, 0.16, h, 0.16, PALO);
	for (let i = 0; i < n; i++) {
		const z = b.z0 + ((i + 0.5) * l) / n;
		// Ollas, pailas, platos y una bandeja con frituras.
		if ((i + v) % 2) f.en(x - 0.4, 1.23, z - 0.7, 0, 0, 0, () => { f.torno([[0.26, 0], [0.34, 0.1], [0.34, 0.42], [0.38, 0.46], [0.3, 0.46], [0, 0.4]], [0x4a4660, 0x5c5876, 0x6e6a88, 0x4a4660, 0xc8763a], 10); f.luce(0.6, () => f.tabla(0, 0.02, 0, 0.6, 0.04, 0.6, 0xff7a2a)); });
		else f.en(x - 0.35, 1.23, z - 0.7, 0, 0, 0, () => { f.tabla(0, 0.03, 0, 0.6, 0.05, 1, 0xb8b4c8); for (let k = 0; k < 10; k++) f.caja(-0.18 + (k % 3) * 0.18, 0.1, -0.38 + Math.floor(k / 3) * 0.24, 0.15, 0.09, 0.2, k % 4 ? 0xe0a040 : 0xc87a30, 0.03); });
		for (let k = 0; k < 3; k++) f.en(x - 0.3, 1.23, z + 0.2 + k * 0.32, 0, 0, 0, () => f.torno([[0.05, 0], [0.08, 0.22], [0, 0.2]], [FIESTA[(i + k) % 6], 0xd89a4a], 6));
		f.en(x + 0.95, 0, z, 0, 0, 0, () => { f.torno([[0, 0.62], [0.26, 0.62], [0.26, 0.7], [0, 0.72]], [PALO, 0xd8434f, 0xd8434f], 9); f.torno([[0.2, 0], [0.05, 0.08], [0.05, 0.62]], 0x5c5876, 7); });
		f.luce(1, () => f.bola(x + 0.55, h - 0.55, z, 0.15, 0xffd08a, 1.2, 1, 8)); f.tabla(x + 0.55, h - 0.25, z, 0.02, 0.4, 0.02, OSCURO);
		for (const [k, h] of [[-1, 1.75], [1, 1.75], [-1, 2.45]] as const) { f.tabla(x - 0.9, h, z + k * 1.35, 0.2, 0.06, 1.3, PALO); for (let c = 0; c < 6; c++) f.foco(x - 0.9, h + 0.16, z + k * 1.35 - 0.5 + c * 0.2, 0.11, FIESTA[(c * 5 + i + k + 7) % 6]); }
		// Racimos, sartas de chorizo y un pizarrón.
		f.tabla(x - 0.92, 2.3, z, 0.05, 0.8, 1.2, 0x2f4a44); f.luce(0.2, () => { for (let k = 0; k < 4; k++) f.tabla(x - 0.88, 2.56 - k * 0.17, z - 0.1 + (k % 2) * 0.08, 0.02, 0.05, 0.7 - (k % 3) * 0.14, k ? CREMA : ORO); });
		for (let k = 0; k < 4; k++) f.bola(x - 0.2, h - 0.3 - k * 0.17, z + 1.1, 0.07, 0xa8483a, 1.4, 1, 6);
	}
	f.en(x - 3.4, h + 0.6, b.z0 + 2, 0, 0, 0, () => f.torno([[0.24, 0], [0.24, 1.6], [0.34, 1.6], [0, 1.9]], [0x6e6a88, 0x4a4660], 8));
}
/** El tiro al blanco: toldo rayado, repisas con premios y blancos que se mueven solos. */
function caseta(t: Tablero, f: Forma, b: Caja, x: number, a: Azar) {
	const z = b.z1, w = b.x1 - b.x0, h = b.alto; t.caja('madera', b.x0, 0, b.z0, b.x1, 1.05, z, 1.6, 0xb8d8f0); f.tabla(x, 1.1, z - 0.2, w + 0.2, 0.12, 0.8, 0xe0a83a);
	t.caja('madera', b.x0, 1.05, b.z0, b.x1, h, b.z0 + 0.3, 1.6, 0x8068a8); for (const s of [b.x0, b.x1 - 0.2]) t.caja('madera', s, 1.05, b.z0, s + 0.2, h, z, 1.6, 0x8068a8);
	f.luce(0.4, () => f.tabla(x, 2, b.z0 + 0.33, w - 0.5, 1.7, 0.04, 0x5a4a9a));
	t.cuadro('lona', [[b.x0 - 0.3, h - 0.1, z + 0.9], [b.x1 + 0.3, h - 0.1, z + 0.9], [b.x1 + 0.3, h + 1.1, b.z0], [b.x0 - 0.3, h + 1.1, b.z0]], [[0, 0], [1.2, 0], [1.2, 1], [0, 1]]); const n = 11; for (let i = 0; i < n; i++) f.tabla(b.x0 - 0.3 + ((i + 0.5) * (w + 0.6)) / n, h - 0.26, z + 0.9, (w + 0.6) / n - 0.02, 0.36, 0.04, i % 2 ? CREMA : 0xc83c4a);
	f.tabla(x, 3.32, z + 0.54, w - 0.8, 0.74, 0.06, OSCURO);
	// Tres filas de blancos: patos, botellas y dianas.
	for (let r = 0; r < 3; r++) { const y = 1.28 + r * 0.55; f.tabla(x, y - 0.05, b.z0 + 0.62 - r * 0.06, w - 0.5, 0.06, 0.34, 0x4a3a78); for (let i = 0; i < 8; i++) { const q = b.x0 + 0.6 + (i * (w - 1.2)) / 7; f.en(q, y, b.z0 + 0.62 - r * 0.06, 0, 0, 0, () => { if (r === 0) { f.caja(0, 0.1, 0, 0.3, 0.16, 0.1, 0xffc93a, 0.04); f.caja(0.12, 0.24, 0, 0.15, 0.15, 0.1, 0xffc93a, 0.04); f.tabla(0.23, 0.22, 0, 0.1, 0.05, 0.06, 0xff7a2a); } else if (r === 1) f.torno([[0.07, 0], [0.07, 0.2], [0.03, 0.28], [0.03, 0.36], [0, 0.36]], FIESTA[i % 6], 6); else f.en(0, 0.17, 0, Math.PI / 2, 0, 0, () => { f.torno([[0.17, 0], [0.17, 0.04], [0.11, 0.045]], CREMA, 10); f.torno([[0.11, 0.05], [0, 0.05]], 0xd8434f, 10); }); }); } }
	// Peluches colgados y las tres escopetas de corcho.
	for (let i = 0; i < 6; i++) { const q = b.x0 + 0.35 + (i * (w - 0.7)) / 5; f.en(q, h - 0.72, z + 0.2, 0, a.entre(-0.4, 0.4), 0, () => { const c = FIESTA[i % 6]; f.tabla(0, 0.5, 0, 0.015, 0.4, 0.015, OSCURO); f.bola(0, 0.18, 0, 0.13, c, 1, 1, 8); f.bola(0, -0.06, 0, 0.16, c, 1.05, 0.9, 8); for (const s of [-1, 1]) { f.bola(s * 0.1, 0.3, 0, 0.05, c, 1, 1, 6); f.tabla(s * 0.05, 0.2, 0.125, 0.035, 0.04, 0.02, OSCURO); f.bola(s * 0.09, -0.2, 0.05, 0.07, c, 1, 1, 6); } }); }
	for (const s of [-1.6, 0, 1.6]) f.en(x + s, 1.22, z - 0.1, -0.12, a.entre(-0.3, 0.3), 0, () => { f.tubo(0, 0, -0.75, 0.2, 0.03, 0x8f97ac, 6); f.caja(0, -0.03, 0.4, 0.07, 0.13, 0.5, 0x8a4f34, 0.03); });
}
function taquilla(t: Tablero, f: Forma, b: Caja, x: number, z: number) {
	t.caja('madera', b.x0, 0, b.z0, b.x1, b.alto, b.z1, 1.6, 0xf0a0a8); f.luce(0.8, () => f.tabla(x, 1.7, b.z1 + 0.02, 1, 0.72, 0.04, 0xffc880)); f.tabla(x, 1.28, b.z1 + 0.16, 1.3, 0.08, 0.4, 0xe0a83a); for (let i = -2; i <= 2; i++) f.tabla(x + i * 0.22, 1.7, b.z1 + 0.06, 0.03, 0.72, 0.03, OSCURO); f.tabla(x, 2.42, b.z1 + 0.08, 1.74, 0.46, 0.06, OSCURO);
	f.en(x, b.alto, z, 0, 0, 0, () => { for (let i = 0; i < 12; i++) f.en(0, 0, 0, 0, i * 0.5236, 0, () => f.en(0, 0.42, 0.72, 0.62, 0, 0, () => f.tabla(0, 0, 0, 0.74, 0.05, 1.5, i % 2 ? CREMA : 0xd8434f, 1))); f.luce(1, () => f.bola(0, 0.95, 0, 0.2, ORO, 1, 1, 8)); });
}
/** El palo de las sillas voladoras: lo quieto. La corona gira aparte. */
function palo(f: Forma, x: number, z: number, h: number) {
	f.en(x, 0, z, 0, 0, 0, () => {
		f.torno([[1.3, 0], [1.3, 0.35], [1.02, 0.42], [1.02, 1.5], [1.16, 1.58], [0.6, 1.9]], [0xc83c4a, CREMA, 0x3f9f94, 0xe0a83a, 0xc83c4a], 12); f.torno([[0.34, 1.7], [0.28, h]], 0xe8dcf0, 10); for (let i = 0; i < 5; i++) f.torno([[0.36 - i * 0.01, 2 + i * 0.62], [0.36 - i * 0.01, 2.24 + i * 0.62]], 0xd8434f, 10);
		vuelta(12, (g, i) => f.en(0, 0, 0, 0, g, 0, () => { f.tabla(0, 0.96, 1.02, 0.34, 0.8, 0.05, i % 2 ? 0x7a5ad8 : 0xffb03a); f.luce(1, () => { f.foco(0, 1.52, 1.12, 0.075, ORO); f.foco(0, 0.42, 1.24, 0.068, 0xff9fb0); }); }));
	});
}
/** Carrito de raspao: bloque de hielo, siropes de colores y su sombrilla. */
function raspao(f: Forma, x: number, z: number, v: number) {
	f.en(x, 0, z, 0, [2.2, 2.9, 2.5][v], 0, () => {
		const c = [0xd8434f, 0x2f9f94, 0xe0a83a][v]; f.caja(0, 0.82, 0, 2.1, 0.86, 1.2, c, 0.06); f.tabla(0, 1.28, 0, 2.2, 0.08, 1.3, CREMA); f.tabla(0, 0.82, 0.62, 1.7, 0.5, 0.04, CREMA);
		for (const s of [-1, 1]) f.en(s * 0.72, 0.42, s < 0 ? 0.66 : 0.66, Math.PI / 2, 0, 0, () => { f.torno([[0.3, 0], [0.42, 0], [0.42, 0.08], [0.3, 0.08]], OSCURO, 12); for (let i = 0; i < 4; i++) f.en(0, 0.04, 0, 0, i * 0.785, 0, () => f.tabla(0, 0, 0, 0.7, 0.04, 0.05, 0xb8b4c8)); });
		for (let i = 0; i < 6; i++) f.en(-0.85 + i * 0.24, 1.32, 0.36, 0, 0, 0, () => { f.luce(0.35, () => f.torno([[0.08, 0], [0.09, 0.28], [0.03, 0.38]], FIESTA[i], 7)); f.torno([[0.035, 0.38], [0.035, 0.48], [0, 0.48]], OSCURO, 6); });
		f.luce(0.2, () => f.caja(0.62, 1.52, 0.1, 0.5, 0.42, 0.5, 0xc8f0ff, 0.06)); for (let i = 0; i < 3; i++) f.en(-0.5 + i * 0.32, 1.32, -0.3, 0, 0, 0, () => { f.torno([[0.05, 0], [0.11, 0.2]], CREMA, 7); f.bola(0, 0.24, 0, 0.13, FIESTA[(i * 2 + v) % 6], 0.9, 1, 7); });
		f.tabla(0, 2.1, 0, 0.07, 1.7, 0.07, 0xb8b4c8); vuelta(8, (g, i) => f.en(0, 2.72, 0, 0, g, 0, () => { f.en(0, 0.02, 0.72, 0.28, 0, 0, () => f.tabla(0, 0, 0, 1.12, 0.03, 1.5, i % 2 ? CREMA : c)); f.tabla(0, -0.32, 1.42, 1.1, 0.22, 0.03, i % 2 ? CREMA : c); })); f.luce(1, () => f.bola(0, 2.35, 0, 0.13, 0xffd08a, 1, 1, 7));
	});
}
/** Carrito chocón, con su goma alrededor y la antena que ya no toca el techo. */
function chocon(f: Forma, x: number, z: number, v: number) {
	f.en(x, 0, z, 0, v % 2 ? 0.12 : Math.PI / 2 - 0.1, 0, () => {
		const c = [0xe0483f, 0x3f8fd8, 0xffb52e, 0x9a5ad8][v]; f.caja(0, 0.24, 0, 1.24, 0.28, 1.84, 0x2a2440, 0.13); f.caja(0, 0.5, 0.05, 1.02, 0.36, 1.6, c, 0.14, [0.92, 0.9]); f.caja(0, 0.66, -0.55, 0.8, 0.22, 0.6, c, 0.1, [0.8, 0.7]); f.tabla(0, 0.69, 0.16, 0.7, 0.04, 0.62, 0x33284a); f.caja(0, 0.86, 0.62, 0.84, 0.5, 0.2, 0x4a3a5c, 0.08); f.caja(0, 0.56, 0.32, 0.74, 0.2, 0.5, 0x4a3a5c, 0.06);
		f.en(0, 0.92, -0.2, 0.9, 0, 0, () => f.torno([[0.14, 0], [0.19, 0], [0.19, 0.04], [0.14, 0.04]], OSCURO, 9)); f.luce(0.9, () => { for (const s of [-1, 1]) f.tabla(s * 0.34, 0.52, -0.8, 0.16, 0.12, 0.05, 0xfff0b0); }); f.tabla(0, 0.62, -0.78, 0.12, 0.3, 0.04, CREMA);
		f.en(0, 0.9, 0.8, 0.12 * (v - 1), 0, 0.1 * (v - 2), () => { f.tabla(0, 1, 0, 0.05, 2.1, 0.05, 0xb8b4c8); f.tabla(0, 1.75, 0.2, 0.02, 0.3, 0.4, FIESTA[v]); });
	});
}
function bocina(f: Forma, b: Caja, x: number, z: number) {
	const w = b.z1 - b.z0; for (let i = 0; i < 2; i++) for (const s of [-1, 1]) f.en(x, 0.65 + i * 1.3, z + (s * w) / 4, 0, 0, 0, () => { f.caja(0, 0, 0, b.x1 - b.x0, 1.26, w / 2 - 0.04, 0x2c2540, 0.05); f.en(-0.72, i ? 0.16 : 0, 0, 0, 0, Math.PI / 2, () => { f.torno([[0.44, 0], [0.4, 0.05], [0.14, -0.06], [0.12, 0.02], [0, 0.05]], [0x6e6a88, 0x3a3252, 0x4a4264, 0x9a94b8], 12); }); if (i) f.luce(0.8, () => f.tabla(-0.71, -0.44, 0, 0.03, 0.1, 0.6, s > 0 ? 0xff5d9a : 0x5ad8ff)); });
}
/** Lo que se ve por encima de la cerca: las patas de la rueda, más toldos, el arco de la entrada y los carros. */
function afuera(t: Tablero, f: Forma, L: number, a: Azar, letra: (k: 'feria' | 'baile', ax: number, az: number, bx: number, bz: number, y0: number, y1: number) => void) {
	const viga = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, g: number, c: number) => { const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, l = Math.hypot(dx, dy, dz); f.en((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, 0, Math.atan2(-dz, dx), 0, () => f.en(0, 0, 0, 0, 0, Math.asin(dy / l), () => f.tabla(0, 0, 0, l, g, g, c))); };
	const { x, y, z } = RUEDA; for (const s of [-1, 1]) { for (const e of [-1, 1]) { viga(x + e * 5, 0, z + s * 1.7, x, y, z + s * 1.3, 0.34, 0xe8dcf0); viga(x + e * 2.6, y * 0.48, z + s * 1.5, x - e * 2.6, y * 0.48, z + s * 1.5, 0.18, 0x9a8fc0); } f.luce(1, () => { for (let i = 1; i < 9; i++) for (const e of [-1, 1]) f.foco(x + e * 5 * (1 - i / 9), (y * i) / 9, z + s * 1.9, 0.109, FIESTA[i % 6]); }); } f.tabla(x, 0.3, z, 12, 0.6, 5, 0x5a4a78);
	// Toldos en hilera, cada uno de su color, con la luz por dentro.
	const toldo = (x: number, z: number, r: number, c: number) => f.en(x, 0, z, 0, a.entre(0, 1), 0, () => { f.luce(0.35, () => f.torno([[r, 0], [r, 2]], 0xd89a5a, 8)); vuelta(8, (g, i) => f.en(0, 0, 0, 0, g + 0.39, 0, () => { f.tabla(0, 1.95, r * 0.95, r * 0.78, 0.4, 0.06, i % 2 ? CREMA : c); f.tabla(0, 1, r * 0.95, 0.12, 2, 0.12, PALO); })); for (let i = 0; i < 8; i++) f.en(0, 0, 0, 0, i * 0.785 + 0.39, 0, () => { const q = r * 1.08; const j = f.v.length / 12; for (const [px, py, pz] of [[-q * 0.415, 2.1, q], [q * 0.415, 2.1, q], [0, 2.1 + r * 0.9, 0]]) f.vert(px, py, pz, 0, 1, 1, i % 2 ? CREMA : c); f.i.push(j, j + 1, j + 2); }); f.tabla(0, 2.5 + r * 0.9, 0, 0.06, 1, 0.06, PALO); f.tabla(0.3, 2.8 + r * 0.9, 0, 0.6, 0.3, 0.03, c); });
	for (const [x, z, r, c] of [[-11, -29, 2.6, 0], [-18.5, -27.5, 2.1, 2], [12, -29.5, 2.8, 3], [19, -27, 2.2, 1], [-25, -34, 3, 4], [26, -35, 3.2, 5], [-10.5, 29, 2.4, 5], [-17.5, 31, 2.8, 1], [11.5, 28.6, 2.4, 2], [18.5, 31, 2.8, 0], [-33, 10, 2.6, 3], [-33, -10.5, 2.6, 0], [37, 12, 3, 4], [37, -12, 3, 2]]) toldo(x, z, r, FIESTA[c]);
	// El baile: tarima de luces y piso de cuadros prendidos.
	t.piso('baile', L + 7, -5, L + 17, 5, 0.015, 5); f.tabla(L + 20, 0.6, 0, 5, 1.2, 12, 0x3a2c5c); f.tabla(L + 22.2, 3.6, 0, 0.3, 6, 12, 0x2c2148); for (const s of [-1, 1]) f.tabla(L + 18, 3.4, s * 6, 0.3, 6.8, 0.3, 0x9a94b8); f.tabla(L + 18, 6.7, 0, 0.3, 0.3, 12.3, 0x9a94b8);
	f.luce(1, () => { for (let i = 0; i < 9; i++) f.tabla(L + 17.9, 6.4, -5.4 + i * 1.35, 0.3, 0.34, 0.34, FIESTA[i % 6]); for (let k = 0; k < 5; k++) for (let i = 0; i < 11; i++) if ((i * 3 + k * 5) % 4) f.tabla(L + 22, 1.8 + k * 0.7, -5 + i, 0.05, 0.4, 0.6, FIESTA[(i + k) % 6]); }); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) f.caja(L + 18.6, 1.9 + i * 1.3, s * 5, 1, 1.26, 1.4, 0x241c3a, 0.05); letra('baile', L + 17.8, -3.2, L + 17.8, 3.2, 7, 7.9); f.tabla(L + 17.95, 7.45, 0, 0.2, 1.1, 6.7, OSCURO);
	// El arco de la entrada, que se lee desde adentro, y el potrero donde dejaron los carros.
	for (const s of [-1, 1]) { f.tabla(s * 4.4, 2.6, L + 7.4, 0.5, 5.2, 0.5, 0xe0a83a); f.luce(1, () => { for (let i = 0; i < 9; i++) f.foco(s * 4.4, 0.4 + i * 0.55, L + 7.1, 0.109, FIESTA[i % 6]); }); } f.tabla(0, 5.9, L + 7.4, 9.6, 1.6, 0.3, OSCURO); letra('feria', 4.3, L + 7.23, -4.3, L + 7.23, 5.3, 6.5); f.luce(1, () => { for (let i = 0; i < 17; i++) for (const y of [5.12, 6.68]) f.foco(-4.64 + i * 0.58, y, L + 7.22, 0.095, i % 2 ? ORO : 0xff9fb0); });
	for (let i = 0; i < 9; i++) { const x = (i % 2 ? 1 : -1) * (6 + (i >> 1) * 4.4); f.en(x, 0, L + 16 + (i % 3) * 2, 0, a.entre(-0.2, 0.2) + (i % 2 ? 0.3 : -0.3), 0, () => { const c = [0x8a4f6a, 0x4f7a9a, 0xb8925a, 0x6a8a6a, 0xb0a8c0][i % 5]; f.caja(0, 0.6, 0, 1.8, 0.6, 4, c, 0.14); f.caja(0, 1.12, 0.2, 1.6, 0.6, 2.2, 0x2f2a4c, 0.14, [0.84, 0.74]); f.tabla(0, 1.44, 0.2, 1.3, 0.05, 1.6, c); for (const [p, q] of [[-0.85, -1.3], [0.85, -1.3], [-0.85, 1.3], [0.85, 1.3]]) f.tabla(p, 0.34, q, 0.26, 0.66, 0.66, 0x221c34); }); }
	// Mesas largas de las fondas, y el humo de un fogón que nadie apagó.
	for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = -L - 9 - i * 3.6; f.tabla(x, 0.78, s * 5.6, 2.8, 0.09, 1, 0x9a6a4c); for (const e of [-1, 1]) { f.tabla(x, 0.44, s * 5.6 + e * 0.85, 2.8, 0.07, 0.34, 0x866352); f.tabla(x + e * 1.1, 0.38, s * 5.6, 0.1, 0.76, 0.8, PALO); } f.luce(1, () => f.bola(x, 1.05, s * 5.6, 0.12, 0xffc070, 1.2, 1, 7)); }
	for (const s of [-1, 1]) for (let i = 0; i < 3; i++) guirnalda(f, { x: -L - 8 - i * 7, z: s * 3.6 }, { x: -L - 15 - i * 7, z: s * 3.6 }, FIESTA, 3.6);
	for (const [p, q] of [[g(-30, -31), g(-6, -33)], [g(6, -33), g(30, -31)], [g(-24, 26), g(-5, 28)], [g(5, 28), g(24, 26)]]) guirnalda(f, p, q, FIESTA, 7.4, 2.2);
	// Potrero y monte, para que el horizonte no se corte.
	for (let i = 0; i < 26; i++) { const g = (i / 26) * 6.28, r = 58 + a.n() * 8; f.en(Math.sin(g) * r, 0, Math.cos(g) * r - 4, 0, a.n() * 3, 0, () => f.torno([[5 + a.n() * 4, -1], [4, 3 + a.n() * 2], [0, 5.5 + a.n() * 3]], [0x2c3358, 0x353c62], 6)); }
}
const g = (x: number, z: number) => ({ x, z });

// ── Lo que se mueve ───────────────────────────────────────────────────────────────────────────────
/** La rueda grande: el hueso 0 da la vuelta y cada canasta lleva el suyo, para colgar derecha. */
export function rueda(): Forma {
	const f = new Forma(), R = RUEDA.r;
	for (const s of [-1, 1]) { for (let i = 0; i < 12; i++) f.en(0, 0, s * 1, 0, 0, (i / 12) * 6.283, () => { f.tabla(R / 2, 0, 0, R, 0.13, 0.1, i % 2 ? 0xd8434f : 0xe8dcf0); f.en(R * 0.62, 0, 0, 0, 0, 0, () => f.tabla(0, R * 0.17, 0, 0.09, R * 0.34, 0.08, 0x9a8fc0)); f.luce(1, () => { for (let k = 2; k < 7; k++) f.foco((R * k) / 7, 0, s * 0.08, 0.116, FIESTA[(i + k) % 6]); }); }); for (let i = 0; i < 24; i++) f.en(0, 0, s, 0, 0, ((i + 0.5) / 24) * 6.283, () => { f.tabla(R, 0, 0, 0.17, R * 0.264, 0.13, 0xe8dcf0); f.luce(1, () => f.foco(R + 0.12, 0, s * 0.03, 0.163, i % 2 ? ORO : 0xff7a9a)); }); }
	f.en(0, 0, 0, Math.PI / 2, 0, 0, () => f.torno([[0, -1.4], [0.9, -1.4], [0.9, 1.4], [0, 1.4]], [0xe0a83a, 0xc83c4a, 0xe0a83a], 12)); f.luce(1, () => f.bola(0, 0, 1.4, 0.55, ORO, 1, 0.5, 10));
	for (let i = 0; i < 12; i++) f.con(i + 1, () => { const c = FIESTA[i % 6]; f.tabla(0, 0, 0, 0.1, 0.1, 2.1, 0xe8dcf0); f.torno([[0.2, 0.02], [0.95, -0.42], [0.92, -0.5]], [c, CREMA], 8); for (const s of [-1, 1]) f.tabla(s * 0.62, -0.95, 0, 0.06, 1, 0.06, 0xe8dcf0); f.torno([[0.3, -1.95], [0.78, -1.75], [0.84, -1.3], [0.76, -1.3], [0.7, -1.7]], [c, c, CREMA, 0x3a3252], 8); f.luce(0.9, () => f.bola(0, -0.55, 0, 0.12, 0xffe0a0, 1, 1, 6)); });
	return f;
}
/** Las sillas voladoras: corona en el hueso 0 y doce sillas que cuelgan, cada una en el suyo. */
export const SILLAS = { alto: 5.2, brazo: 2.7, cadena: 2.9 };
export function sillas(): Forma {
	const f = new Forma(), { brazo: R, cadena } = SILLAS;
	f.torno([[0.5, 0.1], [R + 0.25, 0.1], [R + 0.32, 0.5], [1.4, 1.1], [0.5, 1.3], [0.4, 1.8], [0, 2.1]], [0x5a4a9a, 0xe0a83a, 0xd8434f, CREMA, 0xe0a83a, ORO], 12);
	vuelta(12, (g, i) => f.en(0, 0, 0, 0, g, 0, () => { f.tabla(0, 0.3, R + 0.29, 0.86, 0.4, 0.06, i % 2 ? 0x7a5ad8 : 0x2f9f94); f.luce(1, () => { f.tabla(0, 0.34, R + 0.34, 0.17, 0.17, 0.06, 0xfff0b0); for (let k = 0; k < 3; k++) f.foco(0, 0.06, 0.9 + k * 0.75, 0.082, FIESTA[(i + k) % 6]); f.en(0, 0.86, 1.98, -0.45, 0, 0, () => f.foco(0, 0, 0, 0.095, ORO)); }); }));
	for (let i = 0; i < 12; i++) f.con(i + 1, () => { const c = FIESTA[i % 6]; for (const s of [-1, 1]) for (const e of [-1, 1]) f.en(s * 0.24, 0, 0, e * 0.05, 0, 0, () => f.tabla(0, -cadena / 2, 0, 0.022, cadena, 0.022, 0xc8c4d8)); f.caja(0, -cadena, 0, 0.54, 0.07, 0.44, c, 0.025); f.caja(0, -cadena + 0.27, 0.22, 0.54, 0.5, 0.06, c, 0.025); f.tabla(0, -cadena + 0.24, -0.2, 0.5, 0.04, 0.04, 0xc8c4d8); });
	return f;
}
/** El plato del Tagadá, pegado al piso para que se le camine por encima. */
export function tagada(): Forma {
	const f = new Forma(), R = JUEGOS.tagada.radio, n = 16;
	for (let i = 0; i < n; i++) f.en(0, 0, 0, 0, (i / n) * 6.283, 0, () => { const w = Math.tan(Math.PI / n), c = i % 2 ? 0x3a2c6c : [0xd8436f, 0x2f9fa8, 0xe0a83a, 0x8a4fd8][(i >> 1) % 4]; for (const [r0, r1, k] of [[0.7, R * 0.6, c], [R * 0.6, R, i % 2 ? c : CREMA]]) { const j = f.v.length / 12; for (const [r, s] of [[r0, -1], [r1, -1], [r1, 1], [r0, 1]]) f.vert(s * r * w * 1.005, 0.035, r, 0, 1, 0, k); f.i.push(j, j + 1, j + 2, j, j + 2, j + 3); } f.luce(1, () => { f.tabla(0, 0.05, R * 0.6, 0.13, 0.05, 0.13, i % 2 ? ORO : 0xffffff); f.tabla(0, 0.06, R - 0.12, 0.2, 0.06, 0.14, FIESTA[i % 6]); }); });
	f.torno([[0.72, 0.03], [0.62, 0.08], [0, 0.09]], [0xe0a83a, 0xd8434f], 12); f.luce(1, () => { for (let i = 0; i < 5; i++) f.en(0, 0.1, 0, 0, i * 1.257, 0, () => f.tabla(0, 0, 0.26, 0.12, 0.02, 0.4, ORO)); });
	return f;
}
/** Un globo con su pita. El Globero lleva hasta tres, cada uno con su malla, para reventarlos aparte. */
export function globo(c: number): Forma { const f = new Forma(); f.luce(0.18, () => f.torno([[0.02, 0], [0.13, 0.08], [0.27, 0.3], [0.3, 0.46], [0.24, 0.62], [0.12, 0.7], [0, 0.72]], c, 10, true)); f.torno([[0.05, -0.05], [0.015, 0.01]], c, 5); f.tabla(-0.13, 0.48, -0.25, 0.05, 0.12, 0.02, 0xffffff); f.tabla(0, -0.62, 0, 0.014, 1.2, 0.014, 0xe8dcf0); return f; }
