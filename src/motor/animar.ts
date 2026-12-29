// Cómo se mueven los cuerpos: pies y manos buscan su sitio y el resto los sigue. Nada está grabado.
import type { ClaveArma } from '../nucleo/armas';
import type { ClaseMuerto, Oficio } from '../nucleo/datos';
import { H, LARGO } from './figuras';
import { doblez, escala, giroXYZ, hueso, mezclar, por, topar, uno } from './mates';
import { HUESOS } from './pintor';

type V = number[];
export const huesosNuevos = () => { const b = new Float32Array(HUESOS * 16); for (let i = 0; i < HUESOS; i++) b.set(uno(), i * 16); return b; };
const pt = (m: ArrayLike<number>, x: number, y: number, z: number): V => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
const suave = (t: number) => { t = topar(t, 0, 1); return t * t * (3 - 2 * t); };
/** Sale despacio y pega de golpe. */
const latigo = (t: number) => { t = topar(t, 0, 1); return t * t * t * (t * (6 * t - 15) + 10); };
/** Matriz con el puño en `p` y la punta hacia `d`. */
function asir(p: V, d: V, u: V, r: Float32Array): Float32Array {
	const l = Math.hypot(d[0], d[1], d[2]) || 1, z = [-d[0] / l, -d[1] / l, -d[2] / l];
	let x = [u[1] * z[2] - u[2] * z[1], u[2] * z[0] - u[0] * z[2], u[0] * z[1] - u[1] * z[0]]; const m = Math.hypot(x[0], x[1], x[2]);
	x = m < 1e-3 ? [1, 0, 0] : [x[0] / m, x[1] / m, x[2] / m];
	r.set([x[0], x[1], x[2], 0, z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0], 0, z[0], z[1], z[2], 0, p[0], p[1], p[2], 1]);
	return r;
}
interface Cuerpo { raiz: Float32Array; b: Float32Array; tor: Float32Array; cadera: number }
const poner = (c: Cuerpo, h: number, m: ArrayLike<number>) => { por(c.raiz, m as Float32Array, c.b.subarray(h * 16, h * 16 + 16)); };
function tronco(c: Cuerpo, y: number, incX: number, torce: number, incZ: number, cab: V, cx = 0, cz = 0) {
	c.cadera = y;
	poner(c, H.cadera, giroXYZ(cx, y, cz, incX * 0.35, torce * 0.4, incZ * 0.5));
	c.tor = giroXYZ(cx, y + 0.1, cz, incX, torce, incZ); poner(c, H.torso, c.tor);
	const q = pt(c.tor, 0, 0.455, -0.005); poner(c, H.cabeza, giroXYZ(q[0], q[1], q[2], cab[0], cab[1], cab[2]));
}
function brazo(c: Cuerpo, s: number, mano: V, codo: V, ancho = 0.212, dorso: V = [s * 0.35, 1, 0.3]) {
	const a = pt(c.tor, s * ancho, 0.385, 0), [k, e] = doblez(a, mano, LARGO.brazo, LARGO.antebrazo + 0.03, codo);
	poner(c, s < 0 ? H.brazoI : H.brazoD, hueso(a[0], a[1], a[2], k[0], k[1], k[2], 0, 0, 1)); poner(c, s < 0 ? H.manoI : H.manoD, hueso(k[0], k[1], k[2], e[0], e[1], e[2], dorso[0], dorso[1], dorso[2]));
}
function pierna(c: Cuerpo, s: number, pie: V, frente: V = [0, 0, -1]) {
	const a = [s * 0.1, c.cadera - 0.03, 0], [k, e] = doblez(a, pie, LARGO.muslo, LARGO.pierna, frente);
	poner(c, s < 0 ? H.musloI : H.musloD, hueso(a[0], a[1], a[2], k[0], k[1], k[2], 0, 0, 1)); poner(c, s < 0 ? H.pieI : H.pieD, hueso(k[0], k[1], k[2], e[0], e[1], e[2], 0, 0.25, 1));
}
/** Paso de caminar o correr hacia (dx, dz), en lo local. */
function pasos(c: Cuerpo, fase: number, corre: number, dx: number, dz: number, largo: number, alza: number, abre = 0.1) {
	for (const s of [-1, 1]) { const f = fase + (s > 0 ? Math.PI : 0), q = Math.cos(f) * largo * corre, h = Math.max(0, -Math.sin(f)) * alza * corre; pierna(c, s, [s * abre + dx * q, LARGO.pie + h, dz * q - 0.01], [s * 0.12, 0, -1]); }
}

export interface PosePersona {
	oficio: Oficio; /** Lo que lleva en la mano. */ lleva: ClaveArma; x: number; y: number; z: number; giro: number; alza: number; t: number;
	fase: number; corre: number; /** Hacia dónde camina, visto desde su cuerpo. */ dx: number; dz: number;
	accion: number; at: number; pega: number; dura: number;
	esquive: number; ex: number; ez: number; tumbado: number; tiro: number; recarga: number; duele: number;
	/** Memoria del arma: dónde estaba el cuadro anterior, para que nada brinque. */
	arma: Float32Array; dt: number; vitrina?: boolean; /** Lleva el farol en alto, con las dos manos; más de 1 mientras lo levanta. */ carga?: number;
}
const tmp = uno(), tmp2 = uno();
export function posarPersona(p: PosePersona, b: Float32Array) {
	const c: Cuerpo = { raiz: giroXYZ(p.x, p.y, p.z, 0, p.giro, 0), b, tor: tmp2, cadera: 0 }, dos = !p.carga && (p.lleva === 'mazo' || p.lleva === 'pison' || p.lleva === 'remo' || p.lleva === 'hacha'), una = !p.carga && (p.lleva === 'machete' || p.lleva === 'sahumerio' || p.lleva === 'sarten'), lanza = !p.carga && (p.lleva === 'honda' || p.lleva === 'atarraya' || p.lleva === 'paila'), cerca = dos || una || lanza, resp = Math.sin(p.t * 2.2) * 0.012;
	if (p.esquive > 0) {
		// Voltereta hacia donde se quita.
		const g = Math.atan2(-p.ex, -p.ez), k = 1 - p.esquive, m = giroXYZ(p.x, p.y + 0.62 - Math.sin(k * Math.PI) * 0.12, p.z, 0, g, 0);
		c.raiz = por(m, por(giroXYZ(0, 0, 0, -suave(k) * Math.PI * 2, 0, 0), giroXYZ(0, -0.62, 0, 0, 0, 0)));
		tronco(c, 0.6, -0.95, 0, 0, [-0.9, 0, 0], 0, 0.08); for (const s of [-1, 1]) { pierna(c, s, [s * 0.12, 0.34, -0.12]); }
		const w = asir([0.1, 0.62, -0.42], [0.9, 0.1, -0.3], [0, 1, 0], tmp); poner(c, H.arma, w); brazo(c, 1, pt(w, 0, 0, -0.05), [1, -0.5, 0]); brazo(c, -1, pt(w, 0, 0, 0.2), [-1, -0.5, 0]);
		p.arma.set([0.25, 1, -0.2, 0.3, 0.7, 0.5]); return;
	}
	if (p.tumbado > 0) {
		// Sentada, con una mano en el piso y la cabeza baja.
		const k = p.tumbado, y = mezclar(0.79, 0.2, k);
		tronco(c, y, 0.25 * k, 0.2, 0.12 * k, [-0.35 * k + Math.sin(p.t * 3) * 0.05, 0, 0.2 * k]); for (const s of [-1, 1]) pierna(c, s, [s * 0.2, LARGO.pie + 0.02, -0.55 * k], [s * 0.4, 1, -0.3]);
		brazo(c, 1, [0.42, 0.14 + (1 - k) * 0.5, 0.2], [0.6, 0, 1]); brazo(c, -1, pt(c.tor, -0.05, 0.12, -0.24), [-1, -0.4, 0.2]); const w = asir([0.5, 0.06, -0.35], [0.3, 0, -1], [0, 1, 0], tmp); poner(c, H.arma, w); return;
	}
	const l = Math.hypot(p.dx, p.dz) || 1, dx = p.dx / l, dz = p.dz / l, bote = Math.abs(Math.sin(p.fase)) * 0.05 * p.corre;
	let y = 0.785 + bote + resp * 0.5 - 0.02 * p.corre, incX = -0.05 - 0.2 * p.corre * -dz * (dz < 0 ? 1 : 0.5), incZ = -dx * 0.12 * p.corre, torce = Math.sin(p.fase) * 0.09 * p.corre, cab: V = [p.alza * 0.55, 0, 0], brinca = 0, vuelta = 0;
	const D = p.arma, meta = [0, 0, 0, 0, 0, 0]; let ritmo = 16, up: V = [0, 1, 0], suelta: V | null = null;
	const tira = p.accion === 4 && p.oficio !== 'electricista', alza = p.accion === 5 && p.oficio !== 'herrera';
	if (p.carga) { const q = p.carga - 1; incX += 0.04 + 0.05 * q; torce *= 0.5; meta.splice(0, 6, 0.03, 1.06 + 0.32 * q + bote, -0.31 + 0.06 * q, 0, 1, -0.06 - 0.1 * p.corre); up = [0, 0, -1]; ritmo = 22; }
	else if (tira) {
		const q = p.at < 5 ? suave(p.at / 5) * 0.3 : 0.3 + latigo((p.at - 5) / 7) * 0.7, a = mezclar(1.9, -0.7, q); torce = -a * 0.4; suelta = [Math.sin(a) * 0.52, 1.12, -Math.cos(a) * 0.52]; meta.splice(0, 6, -0.3, 0.86, -0.12, -0.5, 0.35, 0.6);
	} else if (alza || (p.accion === 4 && p.oficio === 'electricista')) {
		if (alza) { const q = suave(p.at / 7) * (1 - suave((p.at - 15) / 9)); torce = 0.25; incX += 0.06 * q; suelta = [-0.14, 1.12 + 0.42 * q, -0.24 - 0.3 * q]; meta.splice(0, 6, 0.27, 0.95, -0.14, 0.25, 0.3, -0.9); }
		else { const q = p.at < 4 ? 0 : latigo((p.at - 4) / 5) * (1 - suave((p.at - 12) / 10)); torce = 0.35 - q * 0.75; incX -= 0.22 * q; suelta = [0.02 - 0.06 * q, 1.18, -0.24 - 0.36 * q]; meta.splice(0, 6, 0.27, 0.98, -0.12, 0.35, 0.5, -0.8); }
		ritmo = 26;
	} else if (cerca) {
		const k = p.pega ? p.at / p.pega : 0, dentro = p.accion >= 1 && p.accion <= 3, r = p.dura ? topar((p.at - p.pega) / (p.dura - p.pega), 0, 1) : 0;
		if (dentro && lanza) {
			// Le da dos vueltas por arriba y suelta.
			const q = topar(p.at / p.pega, 0, 1), a = -q * q * 9.4, s = r > 0 ? latigo(r * 1.6) : 0; torce = mezclar(0.45 * q, -0.5, s); incX = mezclar(0.12, -0.3, s);
			meta.splice(0, 6, mezclar(0.2, 0.06, s), mezclar(1.5, 1.25, s), mezclar(-0.02, -0.46, s), mezclar(Math.sin(a), 0, s), mezclar(0.28, -0.15, s), mezclar(-Math.cos(a), -1, s)); ritmo = 60;
		} else if (dentro && una && p.accion === 3) {
			// El último da la vuelta completa.
			const q = p.at < p.pega * 0.4 ? 0 : latigo((p.at - p.pega * 0.4) / (p.pega * 1.7)); vuelta = q * Math.PI * 2; incX -= 0.12; y -= 0.09; torce = -0.25; meta.splice(0, 6, 0.42, 1.02, -0.2, 0.75, 0.05, -0.65); ritmo = 60;
		} else if (dentro && p.accion < 3) {
			// Mazazo de lado a lado. El segundo es el espejo del primero.
			const s = p.accion === 1 ? 1 : -1, q = p.at < p.pega * 0.55 ? suave(k / 0.55) * 0.12 : 0.12 + latigo((p.at - p.pega * 0.55) / (p.pega * 1.25)) * 0.88, a = s * mezclar(2.35, -1.75, q);
			torce = -a * 0.42; incX -= 0.2; y -= 0.07 * Math.sin(q * Math.PI); incZ -= s * 0.06; const R = 0.36, h = mezclar(1.12, 0.92, q) + r * 0.06;
			meta.splice(0, 6, Math.sin(a) * R + s * 0.02, h, -Math.cos(a) * R - 0.04, Math.sin(a), 0.16 - 0.22 * Math.sin(q * Math.PI), -Math.cos(a)); ritmo = 60; up = [0, 1, 0]; if (r > 0.55) ritmo = 22;
		} else if (p.accion === 3 || p.accion === 5) {
			const at = p.at, pg = p.accion === 5 ? 26 : p.pega, q = at < pg * 0.72 ? 0 : latigo((at - pg * 0.72) / (pg * 0.4)), w = suave(at / (pg * 0.55)), f = mezclar(mezclar(1.2, 2.3, w), -0.42, q);
			incX = mezclar(0.24 * w, -0.72, q); y += 0.08 * w * (1 - q) - 0.2 * q; torce = 0; meta.splice(0, 6, 0.04, 1.16 + Math.sin(f) * 0.42 - 0.12 * q, -Math.cos(f) * 0.4 - 0.1, 0.02, Math.sin(f), -Math.cos(f)); ritmo = 60; up = [0, Math.cos(f), Math.sin(f)];
			if (p.accion === 5) brinca = Math.sin(topar(at / 26, 0, 1) * Math.PI) * 1.35;
		} else if (lanza) { const w = p.corre; meta.splice(0, 6, 0.27, 0.94 + bote, -0.16, 0.12, -0.75 + w * 0.2, -0.55 + Math.sin(p.fase) * 0.2 * w); torce += 0.1; }
		else if (una) { const w = p.corre; meta.splice(0, 6, 0.29, mezclar(0.98, 0.92, w) + bote, mezclar(-0.24, -0.14, w), mezclar(0.1, 0.3, w), mezclar(p.lleva === 'machete' ? 0.62 : -0.3, 0.25, w), mezclar(-0.75, -0.8, w)); torce += 0.12 * (1 - w); }
		else if (p.vitrina) { meta.splice(0, 6, 0.27, 1.02, -0.16, 0.12, 0.9, 0.42); torce = 0.16; incZ = 0.03; }
		else { const w = p.corre; meta.splice(0, 6, mezclar(0.25, 0.27, w), mezclar(1.0, 0.94, w) + bote, mezclar(-0.2, -0.13, w), mezclar(0.16, 0.5, w), mezclar(0.86, 0.62, w), mezclar(0.45, 0.72, w)); torce += 0.12 * (1 - w); }
	} else {
		const v = p.tiro * p.tiro, rec = p.recarga, a = p.alza, m = rec > 0 ? Math.sin(topar(rec * 1.1, 0, 1) * Math.PI) : 0;
		incX += -0.05 + v * 0.05; torce += -0.12;
		if (p.lleva === 'cerbatana' && !p.vitrina && (p.tiro > 0.02 || p.corre < 0.85) && !m) meta.splice(0, 6, 0.05, 1.36 + a * 0.05, -0.3 + v * 0.03, -0.03, Math.sin(a), -Math.cos(a));
		else if (p.vitrina) meta.splice(0, 6, 0.2, 0.98, -0.24, -0.35, 0.55, -0.72);
		else meta.splice(0, 6, 0.13 + 0.03 * p.corre, 1.17 - 0.03 * p.corre + a * 0.08 - m * 0.08, -0.32 + v * 0.07, -0.03 - m * 0.5, Math.sin(a) + v * 0.1 + m * 0.42, -Math.cos(a));
		ritmo = 26;
	}
	c.raiz = giroXYZ(p.x, p.y + brinca, p.z, 0, p.giro + vuelta, 0);
	if (p.duele > 0) { incX += p.duele * 0.22; cab = [cab[0] + p.duele * 0.3, 0, p.duele * 0.15]; }
	tronco(c, y, incX, torce, incZ, [cab[0] - incX * 0.3, -torce * 0.55, cab[2] - incZ * 0.5]);
	if (brinca > 0.02) for (const s of [-1, 1]) pierna(c, s, [s * 0.14, 0.34 + (s > 0 ? 0.14 : 0), s > 0 ? -0.2 : 0.18]);
	else if (p.accion && p.accion < 4 && p.corre < 0.3) { const s = p.accion === 2 ? -1 : 1; pierna(c, s, [s * 0.17, LARGO.pie, 0.24]); pierna(c, -s, [-s * 0.15, LARGO.pie, -0.3]); }
	else if (p.vitrina) { pierna(c, -1, [-0.15, LARGO.pie, -0.06]); pierna(c, 1, [0.17, LARGO.pie, 0.06]); }
	else pasos(c, p.fase, p.corre, dx, dz, 0.34, 0.2, 0.11);
	if (D[3] === 0 && D[4] === 0 && D[5] === 0) D.set(meta);
	const k = 1 - Math.exp(-ritmo * p.dt); for (let i = 0; i < 6; i++) D[i] += (meta[i] - D[i]) * k;
	const w = asir([D[0], D[1], D[2]], [D[3], D[4], D[5]], up, tmp); poner(c, H.arma, w);
	if (p.carga) { brazo(c, 1, pt(w, 0, 0, -0.06), [0.9, -0.8, 0.3]); brazo(c, -1, pt(w, 0, 0, 0.2), [-0.9, -0.8, 0.2]); }
	else if (una || lanza) { brazo(c, 1, pt(w, 0, 0, 0.02), [0.8, -0.8, 0.35]); brazo(c, -1, suelta ?? (p.accion && p.accion < 4 ? [-0.34, 1.0, -0.12] : p.vitrina ? [-0.27, 0.84, -0.04] : [-0.27, 0.92 + Math.sin(p.fase) * 0.06 * p.corre, -0.12 - 0.18 * Math.cos(p.fase + 1) * p.corre]), [-0.9, -0.6, 0.4]); }
	else if (dos) { brazo(c, 1, pt(w, 0, 0, -0.14), [0.8, -0.8, 0.35]); brazo(c, -1, suelta ? pt(c.tor, -0.3, 0.2, -0.3) : p.vitrina ? [-0.25, 0.86, -0.06] : p.corre > 0.4 && !p.accion ? [-0.26, 0.98 + Math.sin(p.fase) * 0.06, -0.2 * Math.cos(p.fase + 1) - 0.08] : pt(w, 0, 0, 0.2), p.vitrina ? [-1, 0, 0.6] : [-0.8, -0.8, 0.2]); if (suelta) brazo(c, 1, suelta, [0.7, -0.6, 0.5]); }
	else { const m = p.recarga > 0 ? Math.sin(topar(p.recarga * 1.25, 0, 1) * Math.PI) : 0, z = pt(w, 0, 0.0, -0.26), q = pt(c.tor, -0.17, 0.0, -0.14); brazo(c, 1, pt(w, 0, -0.03, 0.01), [0.7, -0.9, 0.3]); brazo(c, -1, suelta ?? [mezclar(z[0], q[0], m), mezclar(z[1] - 0.03, q[1], m), mezclar(z[2], q[2], m)], [-0.7, -0.9, 0]); }
}

export interface PoseMuerto {
	clase: ClaseMuerto; x: number; z: number; giro: number; t: number; id: number; talla: number;
	fase: number; corre: number;
	/** 1 enterrado, 0 afuera. */ sale: number;
	/** Avance del golpe de 0 a 1 (1 es cuando cae) y cuánto hace que cayó. */ ataca: number; tras: number;
	aturde: number; duele: number; dirX: number; dirZ: number;
	/** Cayéndose: 0 de pie, 1 en el piso. */ cae: number; alto: number; rueda: number;
	sopla?: number; /** Colgado de sus globos. */ flota?: boolean;
	plan?: number; pt?: number; rendido?: number;
}
export function posarMuerto(p: PoseMuerto, b: Float32Array) {
	const f = p.fase, n = p.id * 1.7, mal = Math.sin(n);
	const hondo = p.sale > 0 ? -suave(p.sale) * 1.75 : 0;
	const m = giroXYZ(p.x, hondo * p.talla + p.alto, p.z, 0, p.giro, 0);
	if (p.cae > 0) { const k = suave(p.cae); por(m, giroXYZ(0, 0.12 * k, 0, k * Math.PI * 0.5, p.rueda * k, 0), m); }
	const c: Cuerpo = { raiz: escala(m, p.talla), b, tor: tmp2, cadera: 0 };
	if (p.clase === 'pala' || p.clase === 'capitan') { posarPala(p, c); return; }
	if (p.clase === 'tuli') { posarTuli(p, c); return; }
	if (p.clase === 'diablico') { posarDiablico(p, c); return; }
	const flaco = p.clase === 'apurao' || p.clase === 'matojo', pesa = p.clase === 'lapidao', at = p.ataca, golpe = p.tras > 0 ? 1 - suave(p.tras) : 0;
	const at1 = p.aturde > 0 ? Math.min(1, p.aturde / 10) : 0, cojea = Math.sin(f) * 0.06 * p.corre;
	let y = (flaco ? 0.66 : 0.75) + Math.abs(Math.sin(f)) * 0.035 * p.corre, incX = flaco ? -0.78 : pesa ? -0.2 : -0.2 + mal * 0.08, incZ = cojea + mal * 0.07 + Math.sin(p.t * 1.3 + n) * 0.03, torce = Math.sin(f) * 0.16 * p.corre + mal * 0.12;
	let cab: V = [0.1 + Math.sin(p.t * 1.7 + n) * 0.08 + (flaco ? 0.55 : 0), Math.sin(p.t * 0.9 + n * 2) * 0.16, 0.24 * mal + Math.sin(p.t * 2.1 + n) * 0.05];
	if (at > 0) { incX += 0.28 * suave(at / 0.7) - 0.62 * latigo((at - 0.66) / 0.34); cab[0] += 0.25 * at; } if (golpe) incX -= 0.34 * golpe;
	if (at1) { incX += 0.42 * at1; incZ += Math.sin(p.t * 17 + n) * 0.09 * at1; torce += Math.sin(p.t * 13) * 0.15 * at1; cab = [cab[0] + 0.35 * at1, cab[1] + Math.sin(p.t * 11) * 0.3 * at1, cab[2]]; y -= 0.05 * at1; }
	if (p.duele > 0) { incX += 0.35 * p.duele; torce += 0.35 * p.duele * (mal > 0 ? 1 : -1); cab[0] += 0.3 * p.duele; }
	if (p.sopla !== undefined) { const s = p.sopla; incX += s < 0.55 ? 0.3 * suave(s / 0.55) : 0.3 - 0.62 * suave((s - 0.55) / 0.2); cab[0] += s < 0.55 ? 0.35 * s : -0.1; }
	if (p.cae) { incX = mezclar(incX, 0.1, p.cae); y = mezclar(y, 0.76, p.cae); }
	tronco(c, y, incX, torce, incZ, cab);
	if (p.cae > 0) for (const s of [-1, 1]) pierna(c, s, [s * (0.16 + 0.12 * p.cae), LARGO.pie + 0.1 * p.cae * (s > 0 ? 1.6 : 0.3), -0.12 * p.cae * s], [s * 0.3, 0, -1]);
	else if (p.flota) for (const s of [-1, 1]) pierna(c, s, [s * 0.13, 0.16 + Math.sin(p.t * 2.6 + s) * 0.05, 0.12 + Math.sin(p.t * 2.1 + n + s * 1.4) * 0.14]);
	else pasos(c, f, p.corre, p.dirX, p.dirZ, flaco ? 0.42 : 0.27, flaco ? 0.24 : 0.1, 0.12);
	for (const s of [-1, 1]) {
		const w = Math.sin(p.t * 2.3 + n + s) * 0.05 + Math.sin(f + (s > 0 ? 0 : 2)) * 0.05 * p.corre;
		let q: V, codo: V = [s * 0.8, -0.6, 0.3];
		if (p.cae > 0) q = pt(c.tor, s * (0.35 + 0.2 * p.cae), 0.42 + 0.42 * p.cae, -0.2 + 0.2 * p.cae);
		else if (p.sale > 0) q = pt(c.tor, s * 0.24, 0.62 + 0.25 * Math.sin(p.t * 9 + s), -0.22);
		else if (at1 > 0.3) q = pt(c.tor, s * 0.46, 0.2 + Math.sin(p.t * 15 + s) * 0.12, -0.06);
		else if (pesa && s < 0) { q = pt(c.tor, -0.08, 0.2 + 0.2 * at, -0.42 - 0.1 * golpe); codo = [-1, -0.4, 0]; }
		else if (at > 0 || golpe) { const u = suave(at / 0.66), v = Math.max(latigo((at - 0.66) / 0.34), golpe); q = pt(c.tor, s * mezclar(0.24, 0.08, v), mezclar(0.34 + 0.52 * u, 0.12, v), mezclar(-0.38 + 0.3 * u, -0.56, v)); }
		else if (p.flota && s > 0) { q = pt(c.tor, 0.2, 0.92, -0.06); codo = [0.8, 0.2, 0.2]; }
		else if (p.clase === 'tamborero') { const w = Math.sin(p.t * 13 + (s > 0 ? 0 : Math.PI)); q = pt(c.tor, s * 0.15, 0.36 + 0.09 * Math.max(0, w), -0.36); codo = [s * 0.9, -0.5, 0.2]; }
		else if (p.clase === 'toldero') { q = pt(c.tor, s * 0.17, 0.6 + 0.02 * Math.sin(f), 0.0); codo = [s, 0, -0.4]; }
		else if (flaco) q = pt(c.tor, s * 0.3, 0.16 + Math.sin(f + (s > 0 ? Math.PI : 0)) * 0.1, 0.12 - Math.cos(f + (s > 0 ? Math.PI : 0)) * 0.32 * (0.3 + p.corre));
		else if (p.sopla !== undefined) q = pt(c.tor, s * 0.2, 0.3, -0.26);
		else { const caido = (p.id + (s > 0 ? 1 : 0)) % 5 === 0; q = caido ? pt(c.tor, s * 0.3, -0.12, -0.06 + w * 2) : pt(c.tor, s * (0.17 + 0.05 * mal), 0.36 + w + (s * mal) * 0.09, -0.52); }
		brazo(c, s, q, codo, flaco ? 0.17 : pesa ? 0.25 : 0.205, [s * 0.2, 1, 0.1]);
	}
	if (pesa) { const q = pt(c.tor, -0.04, 0.12 + 0.2 * at, -0.5 - 0.12 * golpe); poner(c, H.extra, giroXYZ(q[0], q[1], q[2], incX * 0.3 + 0.1, 0.1, 0.04)); }
}
function posarPala(p: PoseMuerto, c: Cuerpo) {
	const t = p.pt ?? 0, plan = p.plan ?? 0, f = p.fase, rin = p.rendido ?? 0;
	let y = 0.77 + Math.abs(Math.sin(f)) * 0.04 * p.corre, incX = -0.16, torce = Math.sin(f) * 0.12 * p.corre, incZ = Math.sin(f) * 0.05 * p.corre, cab: V = [0.08 + Math.sin(p.t * 1.4) * 0.04, Math.sin(p.t * 0.7) * 0.12, 0.05], a: V = [0.28, 0.98, -0.2], d: V = [0.1, 0.92, -0.2], up: V = [0, 0, 1], dos = 0.42;
	if (p.cae > 0) { y = 0.74; incX = 0.2; a = [0.5, 0.9, -0.1]; d = [1, 0.4, 0]; }
	else if (rin > 0) { y = 0.44; incX = -0.55 + Math.sin(p.t * 5) * 0.04; cab = [-0.3 + Math.sin(p.t * 4) * 0.06, Math.sin(p.t * 6) * 0.2, 0.2]; a = [0.2, 0.7, -0.45]; d = [0.05, 0.98, -0.1]; }
	else if (plan === 1) { const q = t < 0.86 ? suave(t / 0.8) * 0.1 : 0.1 + latigo((t - 0.86) / 0.24) * 0.9, g = mezclar(2.3, -1.9, q); torce = -g * 0.42; incX = -0.22 - 0.12 * q; y -= 0.05; a = [Math.sin(g) * 0.4, 1.0, -Math.cos(g) * 0.4]; d = [Math.sin(g), -0.12, -Math.cos(g)]; up = [0, 1, 0]; }
	else if (plan === 2 || plan === 4) { const w = suave(t / 0.7), q = t < 0.9 ? 0 : latigo((t - 0.9) / 0.14), g = mezclar(mezclar(1, 2.35, w), plan === 4 ? -1.35 : -0.5, q); incX = mezclar(0.26 * w, -0.72, q); y += 0.06 * w * (1 - q) - 0.16 * q; a = [0.05, 1.1 + Math.sin(g) * 0.4, -Math.cos(g) * 0.42 - 0.08]; d = [0, Math.sin(g), -Math.cos(g)]; up = [0, Math.cos(g), Math.sin(g)]; }
	else if (plan === 3) { const w = Math.sin(topar(t * 1.4, 0, 1) * Math.PI * 2), g = mezclar(-1.1, 1.3, suave((w + 1) / 2)); incX = -0.4 + 0.4 * suave((w + 1) / 2); torce = 0.3 * w; a = [0.12, 0.86 + 0.25 * w, -0.42]; d = [0.1, Math.sin(g), -Math.cos(g)]; }
	else if (p.corre < 0.2) { a = [0.34, 1.0, -0.26]; d = [0.02, 1, -0.05]; }
	if (p.duele > 0) incX += 0.05 * p.duele;
	tronco(c, y, incX, torce, incZ, cab);
	if (rin > 0) for (const s of [-1, 1]) pierna(c, s, [s * 0.2, LARGO.pie + (s > 0 ? 0 : 0.02), s > 0 ? -0.24 : 0.5], [s * 0.3, 0, -1]);
	else if (plan) { pierna(c, -1, [-0.2, LARGO.pie, -0.2]); pierna(c, 1, [0.22, LARGO.pie, 0.2]); } else pasos(c, f, p.corre, p.dirX, p.dirZ, 0.32, 0.14, 0.15);
	const w = asir(a, d, up, tmp); poner(c, H.arma, w); brazo(c, 1, pt(w, 0, 0, 0), [0.9, -0.5, 0.4], 0.26); brazo(c, -1, plan || rin > 0 ? pt(w, 0, 0, dos) : pt(c.tor, -0.42, 0.0, -0.06 + Math.cos(f) * 0.14 * p.corre), [-0.9, -0.5, 0.3], 0.26);
}
/** La Tulivieja: anda encorvada y flotando casi; zarpazo de lado, brinco con las garras arriba y el llanto con la cara al cielo. */
function posarTuli(p: PoseMuerto, c: Cuerpo) {
	const t = p.pt ?? 0, plan = p.plan ?? 0, f = p.fase, rin = p.rendido ?? 0, o = Math.sin(p.t * 1.6);
	let y = 0.72 + 0.03 * o + Math.abs(Math.sin(f)) * 0.03 * p.corre, incX = -0.42, torce = Math.sin(f) * 0.16 * p.corre, incZ = Math.sin(p.t * 0.9) * 0.05, cab: V = [0.3, Math.sin(p.t * 0.8) * 0.22, 0.14 * Math.sin(p.t * 1.1)], junta = 0;
	let m: [V, V] = [pt(uno(), -0.34, 0.86 + 0.05 * o, -0.42), pt(uno(), 0.34, 0.86 - 0.05 * o, -0.42)];
	if (p.cae > 0) { y = 0.74; incX = 0.15; m = [[-0.55, 0.95, 0], [0.55, 0.95, 0]]; }
	else if (rin > 0) { y = 0.42; incX = -0.6; cab = [-0.2, Math.sin(p.t * 7) * 0.15, 0]; m = [[-0.1, 0.8, -0.42], [0.1, 0.8, -0.42]]; }
	else if (plan === 1) { const q = t < 0.86 ? suave(t / 0.8) * 0.1 : 0.1 + latigo((t - 0.86) / 0.24) * 0.9, g = mezclar(2.1, -1.9, q); torce = -g * 0.45; incX = -0.3 - 0.2 * q; m = [[-0.3, 1.0, 0.1], [Math.sin(g) * 0.62, 1.2 - 0.3 * q, -Math.cos(g) * 0.62]]; }
	else if (plan === 2) { const w = suave(t / 0.42), v = topar((t - 0.45) / 0.55, 0, 1), k = t > 1 ? 1 - suave((t - 1) / 0.4) : 1; y -= 0.24 * w * (1 - v) + (t > 1 ? 0.2 * k : 0); incX = t > 1 ? -0.7 * k - 0.3 : mezclar(-0.75 * w, -0.15, v); m = [-1, 1].map((s) => [s * 0.4, t > 1 ? 0.5 + 0.4 * (1 - k) : mezclar(0.7, 1.75, v), mezclar(-0.1, -0.4, v)]) as [V, V]; junta = v; }
	else if (plan === 3 || plan === 4) { const w = suave(t / 0.6), v = t > 0.95 ? 1 : 0; incX = mezclar(-0.42, 0.32, w) + (v ? Math.sin(p.t * 40) * 0.02 : 0); cab = [mezclar(0.3, 0.65, w), Math.sin(p.t * 22) * 0.06 * w, 0]; m = [-1, 1].map((s) => (plan === 3 ? [s * mezclar(0.3, 0.17, w), mezclar(0.9, 1.42, w), mezclar(-0.4, -0.2, w)] : [s * mezclar(0.3, 0.62, w), mezclar(0.9, 1.5, w), -0.12])) as [V, V]; }
	if (p.duele > 0) incX += 0.06 * p.duele;
	tronco(c, y, incX, torce, incZ, cab);
	if (junta > 0 && t <= 1) for (const s of [-1, 1]) pierna(c, s, [s * 0.14, 0.32, 0.2 + s * 0.08]); else if (rin > 0) for (const s of [-1, 1]) pierna(c, s, [s * 0.16, LARGO.pie, s > 0 ? -0.2 : 0.42], [s * 0.3, 0, -1]); else if (plan) { pierna(c, -1, [-0.18, LARGO.pie, -0.16]); pierna(c, 1, [0.2, LARGO.pie, 0.16]); } else pasos(c, f, p.corre, p.dirX, p.dirZ, 0.24, 0.1, 0.11);
	for (const s of [-1, 1]) brazo(c, s, m[s < 0 ? 0 : 1], [s * 0.9, -0.2, 0.6], 0.2, [s * 0.2, 1, 0.1]);
}
/** Dónde anda un punto del arma, para la estela y las chispas. */
export const enArma = (b: Float32Array, z: number, y = 0): V => pt(b.subarray(H.arma * 16, H.arma * 16 + 16), 0, y, z);
export const enHueso = (b: Float32Array, h: number, x: number, y: number, z: number): V => pt(b.subarray(h * 16, h * 16 + 16), x, y, z);
/** El Diablico: anda bailando, con zapateo y cabeceo. Vejigazo de lado, pirueta que lo lleva como un trompo, brazos arriba para llamar la candela y zapateo para llamar a la murga. */
function posarDiablico(p: PoseMuerto, c: Cuerpo) {
	const t = p.pt ?? 0, plan = p.plan ?? 0, f = p.fase, rin = p.rendido ?? 0, son = p.t * 5.2, golpe = Math.abs(Math.sin(son));
	let y = 0.76 + 0.05 * golpe * (1 - p.corre * 0.4), incX = -0.18, torce = Math.sin(son) * 0.22, incZ = Math.sin(son * 0.5) * 0.09, cab: V = [0.05 + 0.12 * Math.sin(son * 2), Math.sin(son) * 0.2, Math.sin(son * 0.5) * 0.16], a: V = [0.36, 1.02 + 0.08 * golpe, -0.26], d: V = [0.25, 0.75, -0.6], up: V = [0, 0, 1], izq: V = [-0.42, 1.06 - 0.1 * golpe, -0.2], pies = false;
	if (p.cae > 0) { y = 0.74; incX = 0.18; a = [0.5, 0.9, -0.1]; d = [1, 0.4, 0]; izq = [-0.5, 0.95, 0]; }
	else if (rin > 0) { y = 0.44; incX = -0.6 + Math.sin(p.t * 5) * 0.04; cab = [-0.25, Math.sin(p.t * 6) * 0.22, 0.25]; a = [0.3, 0.5, -0.4]; d = [0.6, -0.2, -0.7]; izq = [-0.2, 0.4, -0.5]; }
	else if (plan === 1) { const q = t < 0.86 ? suave(t / 0.8) * 0.1 : 0.1 + latigo((t - 0.86) / 0.24) * 0.9, g = mezclar(2.5, -1.9, q); torce = -g * 0.45; incX = -0.2 - 0.2 * q; y -= 0.06; a = [Math.sin(g) * 0.42, 1.08, -Math.cos(g) * 0.42]; d = [Math.sin(g), -0.18, -Math.cos(g)]; up = [0, 1, 0]; izq = [-0.4, 1.2, 0.1]; pies = true; }
	else if (plan === 2) {
		// Se enrosca y sale dando vueltas; al parar todavía le queda un cuarto.
		const w = suave(t / 0.7), v = topar((t - 1) / 0.54, 0, 1), sigue = t > 1 && v < 1, g = t <= 1 ? 1.7 * w : 1.7 - v * Math.PI * 8; if (t > 1) c.raiz = por(c.raiz, giroXYZ(0, sigue ? 0.12 : 0, 0, 0, g, 0));
		y -= 0.16 * w * (sigue ? 0.2 : t > 1 ? 0 : 1); incX = t <= 1 ? -0.35 * w : -0.1; torce = t <= 1 ? 1.1 * w : 0; const k = sigue ? 1 : 0.2; a = [mezclar(0.36, 0.62, k), 1.16, mezclar(-0.26, 0, k)]; d = [1, 0.05, 0.1]; up = [0, 1, 0]; izq = [mezclar(-0.42, -0.72, k), 1.2, 0]; pies = t <= 1;
	}
	else if (plan === 3) { const w = suave(t / 0.55), b = Math.sin(p.t * 24) * 0.03 * w; incX = 0.18 * w; cab = [0.45 * w + b, 0, 0]; a = [mezclar(0.36, 0.42, w), mezclar(1, 1.66, w) + b, -0.1]; d = [0.15, 1, -0.1]; izq = [mezclar(-0.42, -0.44, w), mezclar(1, 1.64, w) - b, -0.1]; pies = true; }
	else if (plan === 4) { const w = Math.sin(p.t * 16); y += 0.06 * Math.abs(w); incX = -0.3; torce = 0.35 * w; a = [0.3, 1.2 + 0.12 * w, -0.34]; d = [0.2, 0.9, -0.4]; izq = [-0.3, 1.2 - 0.12 * w, -0.34]; }
	if (p.duele > 0) incX += 0.05 * p.duele;
	tronco(c, y, incX, torce, incZ, cab);
	if (rin > 0) for (const s of [-1, 1]) pierna(c, s, [s * 0.2, LARGO.pie + (s > 0 ? 0 : 0.02), s > 0 ? -0.24 : 0.5], [s * 0.3, 0, -1]);
	else if (plan === 2 && t > 1) { pierna(c, -1, [-0.08, LARGO.pie, 0]); pierna(c, 1, [0.3, 0.42, 0.12]); }
	else if (plan === 4 || (!plan && p.corre < 0.25 && !p.cae)) { const w = Math.sin(plan ? p.t * 16 : son); pierna(c, -1, [-0.17, LARGO.pie + Math.max(0, w) * 0.17, -0.06]); pierna(c, 1, [0.17, LARGO.pie + Math.max(0, -w) * 0.17, -0.02]); }
	else if (pies) { pierna(c, -1, [-0.22, LARGO.pie, -0.18]); pierna(c, 1, [0.24, LARGO.pie, 0.18]); } else pasos(c, f, p.corre, p.dirX, p.dirZ, 0.3, 0.2, 0.14);
	const w = asir(a, d, up, tmp); poner(c, H.arma, w); brazo(c, 1, pt(w, 0, 0, 0), [0.9, -0.5, 0.4], 0.24); brazo(c, -1, izq, [-0.9, -0.5, 0.3], 0.24);
}
