// El mapa: un piso plano con cajas que estorban. X y Z son el piso, Y es hacia arriba, todo en metros.
// Con las mismas cajas se choca, se paran los tiros, caminan los muertos y se arma lo que se ve.
import type { DatosJuego } from './juegos';
import { OLEADAS, OLEADAS_CAFETAL, OLEADAS_FERIA, OLEADAS_PUERTO, type Oleada } from './datos';

export type Pieza = 'casa' | 'iglesia' | 'bus' | 'jardinera' | 'banca' | 'pozo' | 'carreta' | 'tumba' | 'cajas' | 'muro' | 'farol' | 'poste' | 'orilla' | 'bodega' | 'contenedor' | 'grua' | 'borde' | 'bita' | 'mata' | 'terraza' | 'beneficio' | 'baranda' | 'maquina' | 'sacos' | 'tanque' | 'cerca' | 'fonda' | 'carpa' | 'caseta' | 'taquilla' | 'chocon' | 'sillas' | 'raspao' | 'bocina';
export interface Caja { x0: number; z0: number; x1: number; z1: number; alto: number; pieza: Pieza; /** Variante para el dibujo. */ v?: number }
export interface Puerta { nombre: string; x: number; z: number; /** Hacia adentro de la plaza. */ dx: number; dz: number }
export type ClaveMapa = 'plaza' | 'puerto' | 'cafetal' | 'feria';
export interface DatosMapa { id: ClaveMapa; nombre: string; que: string; oleadas: Oleada[]; /** Dónde amanecen los barriles que explotan. */ barriles: { x: number; z: number }[]; /** Por donde pasa la procesión. */ altares: { x: number; z: number }[]; /** Los que se prenden, si hay. */ juegos?: DatosJuego[]; /** Medio lado de la zona donde se camina. */ lado: number; cajas: Caja[]; puertas: Puerta[]; farol: { x: number; z: number; r: number }; salida: { x: number; z: number }[] }

/** Lo que tocó un rayo. */
export interface Toque { d: number; nx: number; ny: number; nz: number; caja: Caja | null }

const c = (x: number, z: number, w: number, d: number, alto: number, pieza: Pieza, v = 0): Caja => ({ x0: x - w / 2, z0: z - d / 2, x1: x + w / 2, z1: z + d / 2, alto, pieza, v });

/** La plaza de un pueblo del interior. Cuatro entradas, una por lado. */
export function plaza(): DatosMapa {
	const cajas: Caja[] = [], L = 21, B = 3.2;
	// Fachadas alrededor. Cada lado se parte en dos para dejar la entrada de seis metros.
	const largos: [number, number][] = [[-L + 0, -14], [-14, -B], [B, 9.5], [9.5, L]];
	let v = 0;
	for (const lado of [0, 1, 2, 3]) for (const [a, b] of largos) {
		const m = (a + b) / 2, w = b - a, alto = 3.6 + ((v * 7) % 3) * 0.5, iglesia = lado === 0 && a === -14;
		const p: Pieza = iglesia ? 'iglesia' : 'casa', h = iglesia ? 7 : alto;
		if (lado === 0) cajas.push(c(m, -L - 2, w, 4, h, p, v)); else if (lado === 1) cajas.push(c(L + 2, m, 4, w, h, p, v)); else if (lado === 2) cajas.push(c(m, L + 2, w, 4, h, p, v)); else cajas.push(c(-L - 2, m, 4, w, h, p, v));
		v++;
	}
	// Orillas de las cuatro entradas: por ahí salen, pero no se sale.
	for (const s of [-1, 1]) for (const o of [-1, 1]) { cajas.push(c(o * (B + 1), s * (L + 5), 2, 2.4, 3, 'orilla')); cajas.push(c(s * (L + 5), o * (B + 1), 2.4, 2, 3, 'orilla')); }
	for (const [x, z] of [[-9.5, -9.5], [9.5, -9.5], [-9.5, 9.5], [9.5, 9.5]]) cajas.push(c(x, z, 3.4, 3.4, 0.62, 'jardinera', x * z > 0 ? 0 : 1));
	for (const [x, z, g] of [[-9.5, -6.6, 0], [9.5, -6.6, 0], [-9.5, 6.6, 0], [9.5, 6.6, 0]]) cajas.push(c(x, z, g ? 0.7 : 2.4, g ? 2.4 : 0.7, 0.5, 'banca'));
	cajas.push(c(16.6, 8.2, 2.7, 8.4, 3, 'bus'));
	cajas.push(c(-16.2, 7.6, 2, 2, 1, 'pozo'));
	cajas.push(c(-6.2, 17.2, 3, 1.7, 1.25, 'carreta'));
	cajas.push(c(15.8, -14.2, 1.5, 1.5, 1.35, 'cajas'), c(17.4, -13.6, 1.4, 1.4, 1.05, 'cajas', 1));
	for (const [x, z] of [[-17.6, -9.4], [-17.4, -12], [-15.2, -10.6], [6.4, -17.4], [8.6, -16.6]]) cajas.push(c(x, z, 0.95, 0.45, 1.1, 'tumba', Math.round(Math.abs(x * z)) % 3));
	for (const [x, z] of [[-13.2, -13.2], [13.2, -13.2], [-13.2, 13.2], [13.2, 13.2]]) cajas.push(c(x, z, 0.36, 0.36, 4, 'poste'));
	cajas.push(c(0, 0, 2, 2, 2.2, 'farol'));
	return {
		id: 'plaza', nombre: 'La Plaza', que: 'Un pueblo abierto por los cuatro lados, con Don Pala al final.', oleadas: OLEADAS, barriles: [], altares: [[-18.8, -18.6], [3.6, -19], [18.6, -18.6], [19.2, -6.5], [18.4, 18.4], [5, 19], [-18.6, 18.6], [-19.2, -5.5]].map(([x, z]) => ({ x, z })), lado: L, cajas,
		puertas: [{ nombre: 'El Cementerio', x: 0, z: -L - 3, dx: 0, dz: 1 }, { nombre: 'El Callejón', x: L + 3, z: 0, dx: -1, dz: 0 }, { nombre: 'El Río', x: 0, z: L + 3, dx: 0, dz: -1 }, { nombre: 'El Cañaveral', x: -L - 3, z: 0, dx: 1, dz: 0 }],
		farol: { x: 0, z: 0, r: 1.15 },
		salida: [{ x: 0, z: 4.6 }, { x: 2.4, z: 4.2 }, { x: -2.4, z: 4.2 }, { x: 0, z: 6.2 }]
	};
}

/** El muelle de noche: pasillos entre contenedores, dos lados de mar y barriles que explotan. */
export function puerto(): DatosMapa {
	const cajas: Caja[] = [], L = 21, B = 3.2, m = (L + B) / 2, w = L - B;
	for (const s of [-1, 1]) {
		cajas.push(c(s * m, -L - 2, w, 4, 5.2, 'bodega', s > 0 ? 1 : 0), c(-L - 2, s * m, 4, w, 5.2, 'bodega', s > 0 ? 2 : 3));
		cajas.push(c(s * m, L + 0.3, w, 0.6, 0.42, 'borde'), c(L + 0.3, s * m, 0.6, w, 0.42, 'borde'));
	}
	for (const s of [-1, 1]) for (const o of [-1, 1]) { cajas.push(c(o * (B + 1), s * (L + 5), 2, 2.4, 2.4, 'orilla', s > 0 ? 1 : 0)); cajas.push(c(s * (L + 5), o * (B + 1), 2.4, 2, 2.4, 'orilla', s > 0 ? 1 : 0)); }
	// Contenedores de seis por dos y medio; los altos son dos, uno encima del otro.
	const cont = (x: number, z: number, g: number, v: number, pisos = 1) => cajas.push(c(x, z, g ? 2.44 : 6.06, g ? 6.06 : 2.44, 2.6 * pisos, 'contenedor', v));
	cont(-10.4, -8.6, 0, 0); cont(-11.6, -12.4, 0, 1, 2); cont(11.4, -8.4, 1, 2); cont(8.4, -15.2, 0, 3); cont(-12.6, 8.8, 1, 4); cont(-8.2, 14.6, 0, 5, 2); cont(11, 8.2, 0, 6); cont(15.4, 16.6, 0, 1, 2); cont(16.8, -1.8, 1, 5);
	for (const x of [-7.4, 7.4]) for (const z of [-3.4, 3.4]) cajas.push(c(x, z, 0.8, 0.8, 9, 'grua'));
	cajas.push(c(-17.2, -17.4, 1.5, 1.5, 1.35, 'cajas'), c(-15.6, -17.8, 1.4, 1.4, 1.05, 'cajas', 1), c(-17.6, 2.6, 1.5, 1.5, 1.35, 'cajas'), c(5.6, 16.8, 1.5, 1.5, 1.35, 'cajas'), c(6.9, 17.4, 1.2, 1.2, 0.95, 'cajas', 1));
	for (const [x, z] of [[19.6, -13], [19.6, 6.4], [-14.6, 19.6], [11.6, 19.6]]) cajas.push(c(x, z, 0.6, 0.6, 0.7, 'bita'));
	for (const [x, z] of [[-13.2, -4.4], [13.2, -13.2], [-13.2, 13.4], [13.2, 12.2]]) cajas.push(c(x, z, 0.36, 0.36, 4, 'poste'));
	cajas.push(c(0, 0, 2, 2, 2.2, 'farol'));
	return {
		id: 'puerto', nombre: 'El Puerto', que: 'Pasillos entre contenedores, barriles que explotan y El Capitán.', oleadas: OLEADAS_PUERTO, lado: L, cajas,
		altares: [[-19.2, -9.5], [-6, -19], [17, -19], [19.2, -7], [19.2, 10.5], [8.6, 19], [-18.8, 18.8], [-19.2, 5.8]].map(([x, z]) => ({ x, z })),
		barriles: [[4.5, -8.5], [-5.5, -12.5], [13.5, 3.5], [-13.5, 2.5], [4.5, 12.5], [-4.5, 9.5], [15.5, -8.5], [-16.5, 13.5]].map(([x, z]) => ({ x, z })),
		puertas: [{ nombre: 'La Bodega', x: 0, z: -L - 3, dx: 0, dz: 1 }, { nombre: 'El Muelle', x: L + 3, z: 0, dx: -1, dz: 0 }, { nombre: 'El Mar', x: 0, z: L + 3, dx: 0, dz: -1 }, { nombre: 'El Patio', x: -L - 3, z: 0, dx: 1, dz: 0 }],
		farol: { x: 0, z: 0, r: 1.15 },
		salida: [{ x: 0, z: 4.6 }, { x: 2.4, z: 4.2 }, { x: -2.4, z: 4.2 }, { x: 0, z: 6.2 }]
	};
}
/** El cafetal en la ladera: hileras de matas, neblina y el patio donde se seca el café. */
export function cafetal(): DatosMapa {
	const cajas: Caja[] = [], L = 21, B = 3.2, m = (L + B) / 2, w = L - B;
	for (const s of [-1, 1]) {
		cajas.push(c(s * m, -L - 2, w, 4, 2.6, 'terraza', s > 0 ? 1 : 0), c(L + 2, s * m, 4, w, 2.1, 'terraza', s > 0 ? 3 : 2));
		cajas.push(c(-L - 2, s * m, 4, w, 4.4, 'beneficio', s > 0 ? 1 : 0), c(s * m, L + 0.3, w, 0.6, 1, 'baranda'));
		for (const o of [-1, 1]) { cajas.push(c(o * (B + 1), s * (L + 5), 2, 2.4, 2.4, 'orilla', s > 0 ? 1 : 0)); cajas.push(c(s * (L + 5), o * (B + 1), 2.4, 2, 2.4, 'orilla')); }
	}
	// Las hileras siguen la curva de la ladera y dejan pasillos de dos metros. Por el centro siempre se pasa.
	const hilera = (z: number, ...l: [number, number][]) => { for (const [a, b] of l) cajas.push(c((a + b) / 2, z, b - a, 1.1, 1.5, 'mata', Math.round(Math.abs(a * 3 + z)))); };
	hilera(-9, [-17, -12], [-9.6, -4.6], [4.6, 9.6], [12.4, 17]); hilera(-12.6, [-14.6, -8], [4.4, 7.6], [10.2, 16]); hilera(-16.2, [-17.6, -13], [-10.4, -4.6], [4.6, 11], [13.6, 18]);
	hilera(9, [4.6, 9.6], [12.4, 17]); hilera(12.6, [4.4, 9.4], [12.2, 17]); hilera(16.2, [4.6, 10.4], [13, 18]);
	cajas.push(c(-12.4, 13.4, 3, 2.2, 2.3, 'maquina'), c(-17, 4.6, 2.2, 2.2, 3.4, 'tanque'));
	for (const [x, z, v] of [[-8.2, 9.6, 0], [-16.6, 9.8, 1], [-7.4, 15.6, 2], [16.8, 2.6, 0]]) cajas.push(c(x, z, 1.9, 1.2, 1.1, 'sacos', v));
	cajas.push(c(-5.4, 17.8, 1.5, 1.5, 1.35, 'cajas'), c(17.2, -4.8, 1.4, 1.4, 1.05, 'cajas', 1));
	for (const [x, z] of [[-11, -6.4], [11, -6.4], [-11, 6.4], [11, 6.4]]) cajas.push(c(x, z, 0.36, 0.36, 4, 'poste'));
	cajas.push(c(0, 0, 2, 2, 2.2, 'farol'));
	return {
		id: 'cafetal', nombre: 'El Cafetal', que: 'Neblina, hileras de café donde se esconden y La Tulivieja.', oleadas: OLEADAS_CAFETAL, barriles: [], lado: L, cajas,
		altares: [[-19, -19], [3.6, -19], [19, -19], [19.2, -7], [19.2, 6.4], [19.2, 14.4], [4.6, 19], [-18.8, 18.6], [-19.2, -5]].map(([x, z]) => ({ x, z })),
		puertas: [{ nombre: 'El Monte', x: 0, z: -L - 3, dx: 0, dz: 1 }, { nombre: 'La Quebrada', x: L + 3, z: 0, dx: -1, dz: 0 }, { nombre: 'El Camino', x: 0, z: L + 3, dx: 0, dz: -1 }, { nombre: 'El Beneficio', x: -L - 3, z: 0, dx: 1, dz: 0 }],
		farol: { x: 0, z: 0, r: 1.15 },
		salida: [{ x: 0, z: 4.6 }, { x: 2.4, z: 4.2 }, { x: -2.4, z: 4.2 }, { x: 0, z: 6.2 }]
	};
}
/** La feria de noche: luces, fondas y tres juegos que se prenden con clavos. El centro queda abierto. */
export function feria(): DatosMapa {
	const cajas: Caja[] = [], L = 21, B = 3.2, m = (L + B) / 2, w = L - B;
	for (const s of [-1, 1]) {
		cajas.push(c(s * m, -L - 0.4, w, 0.8, 1.15, 'cerca', 0), c(s * m, L + 0.4, w, 0.8, 1.15, 'cerca', 1), c(L + 2, s * m, 4, w, 4.2, 'carpa', s > 0 ? 1 : 0), c(-L - 2, s * m, 4, w, 3.4, 'fonda', s > 0 ? 1 : 0));
		for (const o of [-1, 1]) { cajas.push(c(o * (B + 1), s * (L + 5), 2, 2.4, 2.4, 'orilla', s > 0 ? 1 : 0)); cajas.push(c(s * (L + 5), o * (B + 1), 2.4, 2, 2.4, 'orilla', s > 0 ? 1 : 0)); }
	}
	// Los juegos: el palo de las sillas, la caseta del tiro; el Tagadá es puro piso y se camina por encima.
	cajas.push(c(-11.5, -10.5, 1.9, 1.9, 5.2, 'sillas'), c(11.5, -15.4, 5.6, 2.2, 3, 'caseta'));
	for (const [x, z, v] of [[-14.6, 9.4, 0], [-9.6, 13.2, 1], [-15.4, 15.4, 2]]) cajas.push(c(x, z, 2.5, 2.5, 2.9, 'raspao', v));
	// Carritos chocones que se quedaron regados.
	for (const [x, z, v] of [[7, -7.6, 0], [9.2, -8.6, 1], [15.6, -7.4, 2], [-6.6, 8.2, 3], [6.6, 16.4, 1], [-16.8, -5.2, 2]]) cajas.push(c(x, z, v % 2 ? 1.3 : 1.9, v % 2 ? 1.9 : 1.3, 0.95, 'chocon', v));
	cajas.push(c(-5.8, -17.2, 1.8, 1.8, 2.7, 'taquilla'), c(17.6, 4.6, 1.4, 2.2, 2.6, 'bocina'), c(4.8, 9.2, 1.4, 1.4, 1.05, 'cajas', 1), c(-17.6, -16.8, 1.5, 1.5, 1.35, 'cajas'));
	for (const [x, z] of [[-6.8, -6.8], [6.8, -5.6], [-6.8, 5.6], [6.8, 6.8]]) cajas.push(c(x, z, 0.36, 0.36, 4, 'poste'));
	cajas.push(c(0, 0, 2, 2, 2.2, 'farol'));
	return {
		id: 'feria', nombre: 'La Feria', que: 'Juegos que se prenden y pelean contigo, y El Diablico.', oleadas: OLEADAS_FERIA, barriles: [], lado: L, cajas, juegos: [{ k: 'sillas', x: -11.5, z: -10.5 }, { k: 'tagada', x: 12, z: 11.4 }, { k: 'tiro', x: 11.5, z: -15.4 }],
		altares: [[-18.8, -12], [-13.4, -18.8], [4.6, -19], [18.8, -12], [19, -1], [18.6, 18.6], [4.4, 19], [-12.6, 18.8], [-19, 5.4]].map(([x, z]) => ({ x, z })),
		puertas: [{ nombre: 'La Rueda', x: 0, z: -L - 3, dx: 0, dz: 1 }, { nombre: 'El Baile', x: L + 3, z: 0, dx: -1, dz: 0 }, { nombre: 'La Entrada', x: 0, z: L + 3, dx: 0, dz: -1 }, { nombre: 'Las Fondas', x: -L - 3, z: 0, dx: 1, dz: 0 }],
		farol: { x: 0, z: 0, r: 1.15 },
		salida: [{ x: 0, z: 4.6 }, { x: 2.4, z: 4.2 }, { x: -2.4, z: 4.2 }, { x: 0, z: 6.2 }]
	};
}
export const MAPAS: Record<ClaveMapa, () => DatosMapa> = { plaza, puerto, cafetal, feria };
export const LISTA_MAPAS = Object.keys(MAPAS) as ClaveMapa[];

/** Cuadros de un metro. */
export const N = 54;
const M = N / 2;
export const celda = (x: number, z: number) => Math.max(0, Math.min(N - 1, Math.floor(z + M))) * N + Math.max(0, Math.min(N - 1, Math.floor(x + M)));
export const centro = (c: number): [number, number] => [(c % N) - M + 0.5, Math.floor(c / N) - M + 0.5];

export class Mundo {
	/** Celdas donde un muerto no cabe. */
	readonly tapada = new Uint8Array(N * N);
	private porCelda: Caja[][] = Array.from({ length: N * N }, () => []);
	private toque: Toque = { d: 0, nx: 0, ny: 0, nz: 0, caja: null };
	constructor(readonly datos: DatosMapa) {
		const L = datos.lado;
		for (let i = 0; i < N * N; i++) {
			const [x, z] = centro(i), dentro = Math.abs(x) < L && Math.abs(z) < L, paso = datos.puertas.some((p) => (p.dx ? Math.abs(z) < 3 && Math.sign(x) === Math.sign(p.x) && Math.abs(x) < L + 5.5 : Math.abs(x) < 3 && Math.sign(z) === Math.sign(p.z) && Math.abs(z) < L + 5.5));
			if (!dentro && !paso) this.tapada[i] = 1;
			for (const b of datos.cajas) {
				if (x > b.x0 - 0.35 && x < b.x1 + 0.35 && z > b.z0 - 0.35 && z < b.z1 + 0.35) this.tapada[i] = 1;
				if (x > b.x0 - 1.8 && x < b.x1 + 1.8 && z > b.z0 - 1.8 && z < b.z1 + 1.8) this.porCelda[i].push(b);
			}
		}
	}
	/** Saca un círculo de las cajas. Devuelve si tocó algo. */
	empujar(q: { x: number; z: number }, r: number, gente: boolean): boolean {
		let toco = false;
		for (const b of this.porCelda[celda(q.x, q.z)]) if (sacar(q, r, b)) toco = true;
		const L = this.datos.lado, tope = gente ? L - r : L + 5;
		if (gente) { if (Math.abs(q.x) > tope || Math.abs(q.z) > tope) { q.x = Math.max(-tope, Math.min(tope, q.x)); q.z = Math.max(-tope, Math.min(tope, q.z)); toco = true; } }
		return toco;
	}
	/** Primer choque de un rayo con el mapa o el piso. Las matas dejan pasar los tiros pero no la vista (`hojas`). Reutiliza el objeto que devuelve. */
	rayo(x: number, y: number, z: number, dx: number, dy: number, dz: number, max: number, hojas = false): Toque {
		const t = this.toque;
		t.d = max; t.caja = null; t.nx = t.ny = t.nz = 0;
		if (dy < 0) { const d = -y / dy; if (d < t.d) { t.d = d; t.ny = 1; } }
		for (const b of this.datos.cajas) {
			if (b.pieza === 'mata' && !hojas) continue;
			let a = 0, s = t.d, eje = 0;
			const uno = (o: number, d: number, p: number, q: number, n: number) => {
				if (Math.abs(d) < 1e-7) return o >= p && o <= q;
				let u = (p - o) / d, w = (q - o) / d;
				if (u > w) [u, w] = [w, u];
				if (u > a) { a = u; eje = n; }
				if (w < s) s = w;
				return a <= s;
			};
			if (!uno(x, dx, b.x0, b.x1, 1) || !uno(z, dz, b.z0, b.z1, 3) || !uno(y, dy, 0, b.alto, 2) || !eje || a >= t.d) continue;
			t.d = a; t.caja = b;
			t.nx = eje === 1 ? -Math.sign(dx) : 0; t.ny = eje === 2 ? -Math.sign(dy) : 0; t.nz = eje === 3 ? -Math.sign(dz) : 0;
		}
		return t;
	}
	/** Si se ve de un punto a otro a la altura del pecho. */
	ve(x: number, z: number, a: number, b: number, y = 1.2) { const l = Math.hypot(a - x, b - z) || 1; return this.rayo(x, y, z, (a - x) / l, 0, (b - z) / l, l, true).caja === null; }
}

/** Saca un círculo de una caja. */
export function sacar(q: { x: number; z: number }, r: number, b: { x0: number; z0: number; x1: number; z1: number }): boolean {
	const cx = Math.max(b.x0, Math.min(b.x1, q.x)), cz = Math.max(b.z0, Math.min(b.z1, q.z)), dx = q.x - cx, dz = q.z - cz, d = dx * dx + dz * dz;
	if (d >= r * r) return false;
	if (d > 1e-8) { const l = Math.sqrt(d); q.x = cx + (dx / l) * r; q.z = cz + (dz / l) * r; return true; }
	// Quedó adentro: sale por el lado más corto.
	const o = [q.x - b.x0, b.x1 - q.x, q.z - b.z0, b.z1 - q.z], m = Math.min(...o), i = o.indexOf(m);
	if (i === 0) q.x = b.x0 - r; else if (i === 1) q.x = b.x1 + r; else if (i === 2) q.z = b.z0 - r; else q.z = b.z1 + r;
	return true;
}
