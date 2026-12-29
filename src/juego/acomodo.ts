// Dónde va cada botón y cada letrero, en píxeles, según el tamaño de la pantalla. Es una cuenta y no
// una hoja de estilo para poder revisar sin navegador que nada se monte sobre nada.
export interface Sitio { x: number; y: number; w: number; h: number }
export interface Orilla { arriba: number; abajo: number; izq: number; der: number }
export type Pieza = 'atacar' | 'segundo' | 'habilidad' | 'esquivar' | 'recargar' | 'obras' | 'pausa' | 'vida' | 'farol' | 'oleada' | 'clavos' | 'aviso' | 'palanca' | 'listo' | 'obra1' | 'obra2' | 'obra3' | 'obra4' | 'obra5' | 'obra6' | 'voltear' | 'jefe' | 'cartas' | 'senas' | 'sena1' | 'sena2' | 'sena3' | 'sena4';
export const ORILLA: Orilla = { arriba: 10, abajo: 12, izq: 12, der: 12 };

export function acomodar(w: number, h: number, tactil: boolean, o: Orilla = ORILLA, zurdo = false): Record<Pieza, Sitio> {
	const parado = h > w, R = w - o.der, B = h - o.abajo, chico = Math.min(w, h) < 350, k = chico ? 0.9 : 1, d = (n: number) => Math.round(n * k);
	const c = (x: number, y: number, r: number): Sitio => ({ x: Math.round(x - r / 2), y: Math.round(y - r / 2), w: r, h: r });
	const a = d(84), ax = R - d(50), ay = B - d(parado ? 74 : 62), m = d(56);
	const vw = parado ? Math.min(132, Math.round((w - o.izq - o.der - 60) / 2)) : 190;
	const r: Record<Pieza, Sitio> = {
		// La mano derecha: atacar al centro y lo demás alrededor, en arco.
		atacar: c(ax, ay, a),
		segundo: c(ax - d(82), ay + d(18), m),
		habilidad: c(ax - d(64), ay - d(56), d(60)),
		esquivar: c(ax + d(8), ay - d(84), m),
		recargar: c(ax - d(142), ay + d(20), d(48)),
		obras: c(ax - d(56), ay - d(124), d(52)),
		palanca: { x: o.izq + (chico ? 0 : 6), y: B - 112 - (parado ? 14 : 0), w: chico ? 92 : 104, h: chico ? 92 : 104 },
		vida: { x: o.izq, y: o.arriba, w: vw, h: 40 },
		farol: { x: R - vw - (parado ? 0 : 0), y: o.arriba, w: vw, h: 40 },
		pausa: { x: 0, y: 0, w: 44, h: 44 },
		oleada: { x: 0, y: 0, w: 0, h: 0 }, clavos: { x: 0, y: 0, w: 0, h: 0 }, aviso: { x: 0, y: 0, w: 0, h: 0 }, listo: { x: 0, y: 0, w: 0, h: 0 }, jefe: { x: 0, y: 0, w: 0, h: 0 },
		obra1: { x: 0, y: 0, w: 0, h: 0 }, obra2: { x: 0, y: 0, w: 0, h: 0 }, obra3: { x: 0, y: 0, w: 0, h: 0 }, obra4: { x: 0, y: 0, w: 0, h: 0 }, obra5: { x: 0, y: 0, w: 0, h: 0 }, obra6: { x: 0, y: 0, w: 0, h: 0 }, voltear: { x: 0, y: 0, w: 0, h: 0 }, cartas: { x: 0, y: 0, w: 0, h: 0 }, senas: { x: 0, y: 0, w: 0, h: 0 }, sena1: { x: 0, y: 0, w: 0, h: 0 }, sena2: { x: 0, y: 0, w: 0, h: 0 }, sena3: { x: 0, y: 0, w: 0, h: 0 }, sena4: { x: 0, y: 0, w: 0, h: 0 }
	};
	// Las señas, solo en línea: el botón sobre la palanca y las cuatro donde no tapan nada que se use a la vez.
	r.senas = { x: o.izq, y: r.palanca.y - 52, w: 46, h: 46 };
	const sx = parado ? o.izq : o.izq + 118, sy = parado ? r.senas.y - 102 : B - 136; for (const i of [1, 2, 3, 4] as const) r[`sena${i}`] = { x: sx + ((i - 1) % 2) * 88, y: sy + (i > 2 ? 50 : 0), w: 84, h: 46 };
	const bajo = o.arriba + 46;
	r.pausa = { x: o.izq, y: bajo, w: 44, h: 44 }; r.clavos = { x: o.izq + 50, y: bajo, w: 84, h: 44 };
	if (parado) { r.oleada = { x: R - 118, y: bajo, w: 118, h: 44 }; r.aviso = { x: o.izq, y: bajo + 52, w: w - o.izq - o.der, h: 58 }; }
	else { r.oleada = { x: Math.round(w / 2 - 70), y: o.arriba, w: 140, h: 44 }; const l = Math.min(420, w - 2 * (o.izq + 50 + 84 + 12)); r.aviso = { x: Math.round((w - l) / 2), y: bajo + 4, w: l, h: 54 }; }
	const jw = Math.min(340, w - 2 * (r.clavos.x + r.clavos.w + 8));
	r.jefe = parado ? { x: o.izq, y: bajo + 52, w: w - o.izq - o.der, h: 34 } : { x: Math.round(w / 2 - jw / 2), y: bajo + 2, w: jw, h: 34 };
	r.listo = tactil ? { x: Math.round(w / 2 - 92), y: r.aviso.y + r.aviso.h + 8, w: 184, h: 46 } : { x: Math.round(w / 2 - 120), y: r.aviso.y + r.aviso.h + 6, w: 240, h: 34 };
	// Las seis obras: con dedos, dos filas de tres (arriba de la mano si está parado, entre las dos manos si no); con teclado, una sola.
	const x0 = parado || !tactil ? o.izq : o.izq + 122, x1 = parado ? R : tactil ? ax - d(142) - d(24) - 8 : w < ESTRECHO ? R : R - 320, n = tactil ? 3 : 6, ow = Math.min(150, Math.floor((x1 - x0 - (n - 1) * 6) / n)), oh = tactil && Math.min(w, h) < 380 ? 48 : 52, mx = Math.round((x0 + x1) / 2 - (ow * n + (n - 1) * 6) / 2), piso = parado ? ay - d(124) - d(26) - oh - 8 : B - oh;
	for (const i of OBRAS6) r[`obra${i}`] = { x: mx + ((i - 1) % n) * (ow + 6), y: tactil && i < 4 ? piso - oh - 6 : piso, w: ow, h: oh };
	r.voltear = c(ax - d(142), ay - d(40), d(48));
	// Las tres mejoras: una sobre otra con el teléfono parado, en fila si está acostado o con teclado.
	if (!tactil) { const cw = Math.min(720, w - 24), ch = 128; r.cartas = { x: Math.round((w - cw) / 2), y: B - ch, w: cw, h: ch }; }
	else if (parado) { const y = r.aviso.y, alto = Math.min(200, ay - d(124) - d(26) - 8 - y); r.cartas = { x: o.izq, y, w: w - o.izq - o.der, h: alto }; }
	else { const x = r.clavos.x + r.clavos.w + 8, y = bajo + 4, cw = w - 2 * x; r.cartas = { x, y, w: cw, h: Math.min(104, ay - d(124) - d(26) - 6 - y) }; }
	// Para zurdos la mano de pelear va a la izquierda: se voltea lo de las manos y lo de arriba queda igual.
	if (tactil && zurdo) { for (const k of REDONDAS) r[k] = { ...r[k], x: w - r[k].x - r[k].w }; const x = w - (r.obra6.x + r.obra6.w); for (const i of OBRAS6) r[`obra${i}`] = { ...r[`obra${i}`], x: x + ((i - 1) % n) * (ow + 6) }; for (const i of [1, 2, 3, 4] as const) r[`sena${i}`] = { ...r[`sena${i}`], x: w - r[`sena${i}`].x - 84 }; }
	return r;
}
/** Con teclado, por debajo de este ancho los poderes van encima de la fila de obras y no al lado. */
export const ESTRECHO = 1100;
const OBRAS6 = [1, 2, 3, 4, 5, 6] as const;
/** Los botones de la mano y la palanca son redondos: entre ellos cuenta la distancia, no la caja. */
export const REDONDAS: Pieza[] = ['atacar', 'segundo', 'habilidad', 'esquivar', 'recargar', 'obras', 'voltear', 'palanca', 'senas'];
export function choca(a: Sitio, b: Sitio, ra = false, rb = false) {
	const ax = a.x + a.w / 2, ay = a.y + a.h / 2, bx = b.x + b.w / 2, by = b.y + b.h / 2;
	if (ra && rb) return Math.hypot(ax - bx, ay - by) < (a.w + b.w) / 2;
	if (rb) return choca(b, a, true, false);
	if (ra) return Math.hypot(ax - Math.max(b.x, Math.min(ax, b.x + b.w)), ay - Math.max(b.y, Math.min(ay, b.y + b.h))) < a.w / 2;
	return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}
