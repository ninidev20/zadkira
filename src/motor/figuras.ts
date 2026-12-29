// La gente, los muertos y las obras, moldeados con código. El frente es -Z.
import type { ClaveArma } from '../nucleo/armas';
import { NATURAL, type ClaseMuerto, type Genero, type Oficio } from '../nucleo/datos';
import { Forma, P, type Color } from './forma';
import { Azar } from '../nucleo/azar';
import { mata } from './cafetal';
import { lapida } from './plaza';

/** Cada pieza se moldea con su unión en el origen y cuelga hacia -Y; torso y cabeza suben. */
export const H = { cadera: 0, torso: 1, cabeza: 2, brazoI: 3, manoI: 4, brazoD: 5, manoD: 6, musloI: 7, pieI: 8, musloD: 9, pieD: 10, arma: 11, extra: 12 } as const;
export const LARGO = { brazo: 0.27, antebrazo: 0.27, muslo: 0.36, pierna: 0.34, pie: 0.09, torso: 0.46 };
// Paleta: 1 camisa, 2 pantalón, 3 acento, 4 piel, 5 cuero, 6 pelo o casco, 7 metal.
const CAM = P(1), PAN = P(2), ACE = P(3), PIEL = P(4), CUE = P(5), PELO = P(6), MET = P(7);
const OSC = 0x261f33;

const rgb = (n: number) => [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
export const paleta = (...c: number[]) => { const p = new Float32Array(24).fill(1); c.forEach((q, i) => p.set(rgb(q), (i + 1) * 3)); return p; };
/** Los colores de cada clase: primero los de la mujer y luego los del hombre. Son dos personas, no una con otro pelo. */
export const PALETAS: Record<Oficio, Record<Genero, Float32Array>> = {
	herrera: { mujer: paleta(0x8c2f45, 0x3a4468, 0xf2b23c, 0xa96a48, 0x6e432f, 0x2b1c22, 0x9aa0b4), hombre: paleta(0x37506e, 0x4a3d44, 0xf2b23c, 0x8f5d42, 0x7a4a30, 0x6b3320, 0x9aa0b4) },
	electricista: { mujer: paleta(0x3aa08c, 0x4a4486, 0xff9d2e, 0xa8704e, 0x4a3a40, 0xffd23d, 0xaab2c6), hombre: paleta(0x2f7f93, 0x27506e, 0xff9d2e, 0xc98a62, 0x4a3a40, 0xffd23d, 0xaab2c6) },
	curandera: { mujer: paleta(0xf0e6d6, 0x3f8f6e, 0xd8486a, 0x8a5a42, 0x5a3b34, 0xcfc8dc, 0xd3a650), hombre: paleta(0xf0e6d6, 0xd8ccb6, 0x3f8f6e, 0x9c6a4a, 0x5a3b34, 0xe9e6f0, 0xd3a650) },
	pescador: { mujer: paleta(0xe6ddca, 0x2f5a80, 0xe8643a, 0x7f5038, 0x54402f, 0x33201f, 0xe8c04a), hombre: paleta(0xe6ddca, 0x2f5a80, 0xe8643a, 0x6f4632, 0x54402f, 0x2a2229, 0xb8c2cc) },
	bombera: { mujer: paleta(0xd29a3e, 0xb07c30, 0xe6ff7a, 0xb97a54, 0x3a3238, 0xcf3a34, 0xb4bccb), hombre: paleta(0x434a68, 0x383d58, 0xe6ff7a, 0x855540, 0x3a3238, 0xcf3a34, 0xb4bccb) },
	cocinero: { mujer: paleta(0xf6f1e6, 0x5a5670, 0xe0483f, 0xa36c4a, 0x6e432f, 0x2c1a1c, 0xe8c04a), hombre: paleta(0xf6f1e6, 0x5a5670, 0xe0483f, 0xc58a66, 0x6e432f, 0x3a2620, 0xb9c0cf) }
};
/** Ropa de muerto: guayaberas, delantales y sacos que fueron de domingo. */
const TRAPOS = [[0xc9bda6, 0x4d4668, 0x9b4a52], [0x5f8f8b, 0x55406a, 0xd9c08a], [0xa85f63, 0x39465f, 0xd8cdb8], [0xb99a5c, 0x4a3f52, 0x5f7f8f], [0x7d6aa0, 0x3f4a50, 0xc98a5a], [0x8c9a68, 0x5c4552, 0xd6d0c0]];
const PIELES = [0x9fa8b8, 0xa79ec0, 0x93b0a2, 0xb0a6ac];
const cachePal = new Map<string, Float32Array>();
export function paletaMuerto(c: ClaseMuerto, id: number): Float32Array {
	const t = id % TRAPOS.length, q = (id * 7) % PIELES.length, k = `${c}${t}${q}`;
	let p = cachePal.get(k);
	if (!p) {
		const [a, b, d] = TRAPOS[t];
		p = c === 'globero' ? paleta(0xffe2c4, 0xc83c5a, 0x4fd0c0, PIELES[q], 0x57443c, 0xf0d48a, [0xff5d73, 0x5aa8ff, 0xffc23d][id % 3]) : c === 'tamborero' ? paleta(0xefe6da, 0x2f3a5c, 0xc83c4a, PIELES[q], 0x6e432f, 0xe8dcc0, 0xc9a24d) : c === 'diablico' ? paleta(0xc8242e, 0x1c1620, 0xffc23d, 0x3a2430, 0x8a5a38, 0x1c1620, 0xe8d8b8) : c === 'soplon' ? paleta(0x3f7f9c, 0x35436a, 0xe8d9b0, 0x8fc0cf, 0x4a4056, 0x27485c, 0xc8d0dc) : c === 'lapidao' ? paleta(0x6d5f52, 0x443a48, 0x8d3f3f, PIELES[q], 0x57443c, 0x38303c, 0x8e88a6) : c === 'pala' ? paleta(0x3d3a58, 0x2c2a40, 0xb0413e, 0x9cae9e, 0x5a4238, 0x231f30, 0xa9b0c0) : c === 'capitan' ? paleta(0x2a4668, 0x23304c, 0xd8c27a, 0x8fb7ae, 0x3f4a52, 0x1f2c40, 0xd8b45a) : c === 'tuli' ? paleta(0xd8cdc0, 0xa89a98, 0x8f3a44, 0xb7a9b8, 0x4a3428, 0x1c1620, 0xe8dcc0) : c === 'matojo' ? paleta(0x4f8a4e, 0x5c4438, 0x7fb865, 0x7a8f5c, 0x4a3428, 0x3f7d4a, 0xe0413f) : c === 'apurao' ? paleta(d, b, a, PIELES[q], 0x57443c, 0x3a2f3c, 0xc0c4d0) : paleta(a, b, d, PIELES[q], 0x57443c, 0x3a2f3c, 0xc0c4d0);
		cachePal.set(k, p);
	}
	return p;
}

function puno(f: Forma, s: number, c: Color, k = 1) {
	const y = -LARGO.antebrazo;
	f.caja(0, y - 0.02, 0, 0.088 * k, 0.1 * k, 0.115 * k, c, 0.026);
	for (let i = 0; i < 4; i++) f.caja(-s * 0.012, y - 0.075 * k, (-0.042 + i * 0.028) * k, 0.066 * k, 0.045 * k, 0.027 * k, c, 0.011);
	f.caja(-s * 0.048 * k, y - 0.036, -0.045 * k, 0.032 * k, 0.062 * k, 0.036 * k, c, 0.012);
}
/** Mano abierta, con dedos que agarran. */
function garra(f: Forma, s: number, c: Color, k = 1) {
	const y = -LARGO.antebrazo;
	f.caja(0, y - 0.03, 0, 0.05 * k, 0.1 * k, 0.11 * k, c, 0.02);
	for (let i = 0; i < 4; i++) f.en(0, y - 0.075 * k, (-0.044 + i * 0.03) * k, (i - 1.5) * -0.12, 0, s * 0.35, () => f.caja(0, -0.045 * k, 0, 0.026 * k, 0.1 * k, 0.024 * k, c, 0.008));
	f.en(-s * 0.02, y - 0.04, -0.06 * k, -0.7, 0, 0, () => f.caja(0, -0.03 * k, 0, 0.028 * k, 0.08 * k, 0.03 * k, c, 0.008));
}
interface Talle { /** Hombros más angostos, cintura marcada y cadera ancha. */ mujer?: boolean; ancho: number; brazo: number; pierna: number; manga: number; panza?: number; bota: Color; roto?: boolean; mano: 'puno' | 'garra'; manoC: Color }
function cuerpo(f: Forma, t: Talle) {
	const w = t.ancho, m = t.mujer, talle = m ? 0.86 : 1;
	f.con(H.cadera, () => { f.caja(0, m ? -0.02 : 0, 0, (m ? 0.385 : 0.34) * w, 0.22, m ? 0.26 : 0.24, PAN, 0.06); f.caja(0, 0.088, 0, (m ? 0.345 : 0.36) * w, 0.06, 0.262, CUE, 0.018); f.caja(0, 0.088, -0.134, 0.07, 0.052, 0.02, MET, 0.008); });
	f.con(H.torso, () => {
		f.caja(0, 0.1, 0, 0.34 * w * talle, 0.3, 0.235, CAM, 0.06, [m ? 1.2 : 1.1, 1.06]); f.caja(0, 0.33, 0, (m ? 0.385 : 0.41) * w, 0.27, 0.27, CAM, 0.08, [0.84, 0.84]);
		if (t.panza) f.bola(0, 0.13, -0.06, 0.2 * t.panza, CAM, 0.95, 0.9, 12);
		for (const s of [-1, 1]) f.bola(s * 0.2 * w, 0.38, 0, 0.082 * t.brazo, t.manga > 0 ? CAM : PIEL, 0.95, 1.05, 10);
		f.torno([[0.075, 0.43], [0.062, 0.5]], PIEL, 10);
		f.torno([[0.075, 0.44], [0.095, 0.452], [0.088, 0.482], [0.066, 0.49]], P(1, 0.82), 10);
	});
	for (const [b, m, s] of [[H.brazoI, H.manoI, -1], [H.brazoD, H.manoD, 1]] as const) {
		const k = t.brazo, L = LARGO.brazo;
		f.con(b, () => { f.torno([[0, 0.03], [0.062 * k, 0.025], [0.084 * k, -0.02], [0.078 * k, -L + 0.03], [0.062 * k, -L - 0.02], [0, -L - 0.045]], t.manga > 0.6 ? CAM : PIEL, 10, true); if (t.manga > 0 && t.manga <= 0.6) f.torno([[0, 0.05], [0.09 * k, 0.03], [0.1 * k, -0.02], [0.098 * k, -0.13], [0.08 * k, -0.135]], CAM, 10); });
		f.con(m, () => { f.torno([[0, 0.03], [0.058 * k, 0.02], [0.068 * k, -0.04], [0.05 * k, -LARGO.antebrazo + 0.05]], t.manga > 0.9 && !(t.roto && s > 0) ? CAM : PIEL, 10, true); if (t.manoC !== PIEL) f.torno([[0.05, -LARGO.antebrazo + 0.1], [0.078, -LARGO.antebrazo + 0.09], [0.074, -LARGO.antebrazo + 0.03], [0.054, -LARGO.antebrazo + 0.02]], t.manoC, 10); (t.mano === 'puno' ? puno : garra)(f, s, t.manoC, 0.9 + 0.12 * k); });
	}
	for (const [a, b, s] of [[H.musloI, H.pieI, -1], [H.musloD, H.pieD, 1]] as const) {
		const k = t.pierna, corto = t.roto && s < 0;
		f.con(a, () => f.torno([[0, 0.05], [0.085 * k, 0.04], [0.112 * k, -0.03], [0.106 * k, -LARGO.muslo + 0.08], [0.086 * k, -LARGO.muslo], [0, -LARGO.muslo - 0.03]], PAN, 10, true));
		f.con(b, () => {
			f.torno([[0, 0.05], [0.08 * k, 0.04], [0.092 * k, -0.04], [(corto ? 0.07 : 0.094) * k, corto ? -0.12 : -0.2]], PAN, 10, true);
			f.torno([[(corto ? 0.062 : 0.09) * k, corto ? -0.1 : -0.18], [(corto ? 0.055 : 0.094) * k, -0.3], [0.08 * k, -LARGO.pierna]], corto ? PIEL : t.bota, 10);
			f.caja(0, -LARGO.pierna - 0.02, -0.052, 0.155 * k, 0.11, 0.28, t.bota, 0.045, [0.86, 0.8], 0.02); f.caja(0, -LARGO.pierna - 0.075, -0.052, 0.168 * k, 0.035, 0.295, OSC, 0.014);
		});
	}
}
const ojos = (f: Forma, y: number, z: number, x = 0.062, c = 0x2a1c26) => { for (const s of [-1, 1]) { f.caja(s * x, y, z, 0.055, 0.062, 0.02, 0xf8f4ee, 0.012); f.caja(s * x, y - 0.002, z - 0.009, 0.03, 0.044, 0.014, c, 0.008); } };

export const PALETA_VECINO = paleta(0xd9d0c6, 0x3a3f60, 0x23171c, 0xa36a4a, 0x5a3b2c, 0xd9d4de, 0xd3a650);
/** El vecino que saca el farol: guayabera, bigote canoso y sombrero pintao. */
export function vecino(): Forma {
	const f = new Forma(), y = 0.19;
	cuerpo(f, { ancho: 1.0, brazo: 0.94, pierna: 0.94, manga: 1, panza: 0.95, bota: OSC, mano: 'puno', manoC: PIEL });
	f.con(H.torso, () => { for (const s of [-1, 1]) { f.caja(s * 0.075, 0.2, -0.152, 0.022, 0.4, 0.03, P(1, 0.84), 0.006); f.caja(s * 0.118, 0.33, -0.142, 0.075, 0.07, 0.02, P(1, 0.9), 0.008); } f.caja(0, -0.05, 0, 0.375, 0.1, 0.27, CAM, 0.03); for (let i = 0; i < 4; i++) f.caja(0, 0.04 + i * 0.1, -0.165, 0.018, 0.018, 0.012, ACE, 0.004); });
	f.con(H.cabeza, () => {
		f.caja(0, y, 0, 0.29, 0.3, 0.285, PIEL, 0.09, [0.98, 0.98]); f.caja(0, y - 0.02, -0.155, 0.055, 0.06, 0.045, P(4, 0.92), 0.018); ojos(f, y + 0.025, -0.14);
		for (const s of [-1, 1]) { f.caja(s * 0.064, y + 0.078, -0.148, 0.075, 0.024, 0.02, PELO, 0.008); f.en(s * 0.042, y - 0.068, -0.155, 0, 0, s * -0.3, () => f.caja(0, 0, 0, 0.085, 0.034, 0.03, PELO, 0.012)); f.caja(s * 0.15, y - 0.02, 0, 0.03, 0.08, 0.06, P(4, 0.95), 0.014); } f.caja(0, y - 0.02, 0.09, 0.3, 0.17, 0.13, PELO, 0.05);
		// Pintao: ala ancha volteada, copa baja y las vueltas negras.
		f.en(0, y + 0.115, 0, -0.06, 0, 0, () => { f.torno([[0.17, 0], [0.33, -0.012], [0.345, 0.02], [0.33, 0.028], [0.17, 0.03]], [0xf0e3c4, 0xe6d5ad, 0x2a1b1e, 0xf0e3c4], 18); f.torno([[0.262, 0.029], [0.274, 0.031], [0.286, 0.029]], 0x2a1b1e, 18); f.torno([[0.178, 0.02], [0.172, 0.1], [0.15, 0.155], [0.06, 0.15], [0, 0.135]], [0x2a1b1e, 0xf0e3c4, 0xe6d5ad, 0xe6d5ad], 16); });
	});
	return f;
}
/** El farol de mano, en su vara. Se agarra como un arma: la punta va hacia -Z. */
export function farolito(): Forma {
	const f = new Forma(), O = 0xe0b75c, N = 0x4d4468;
	f.con(H.arma, () => f.en(0, 0, 0, -Math.PI / 2, 0, 0, () => {
		f.torno([[0.022, -0.85], [0.026, 0.62]], 0x6e432f, 7); for (const h of [-0.12, 0.14]) f.torno([[0.032, h], [0.032, h + 0.05]], O, 7);
		f.torno([[0.03, 0.6], [0.17, 0.64], [0.18, 0.69], [0.13, 0.7]], O, 8); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; f.tabla(Math.cos(a) * 0.145, 0.88, Math.sin(a) * 0.145, 0.02, 0.38, 0.02, O); }
		f.torno([[0.2, 1.06], [0.21, 1.09], [0.13, 1.17], [0.05, 1.27], [0.06, 1.31], [0, 1.36]], [O, N, N, O, O], 8);
		for (const [i, c] of [0xff5d73, 0xffc23d, 0x52d1b8, 0xb56bff].entries()) { const a = i * 1.57 + 0.4; f.tabla(Math.cos(a) * 0.19, 0.93, Math.sin(a) * 0.19, 0.045, 0.3, 0.012, c, 1); }
	}));
	return f;
}
/** Un altar de barrio: gradas con mantel, papel picado, flores y velas. La lumbre va aparte. */
export const VELAS: [number, number, number][] = [[-0.5, 0.82, 0.12], [0.5, 0.82, 0.12], [-0.26, 1.12, -0.12], [0.26, 1.12, -0.12]];
export function altar(): Forma {
	const f = new Forma(), C = [0xff5d73, 0xffc23d, 0x52d1b8, 0xb56bff, 0xff9a3d];
	f.caja(0, 0.12, 0, 1.7, 0.24, 1, 0x8a82a4, 0.03); f.caja(0, 0.45, -0.04, 1.36, 0.46, 0.7, 0xcdbfb4, 0.03); f.caja(0, 0.45, 0.32, 1.2, 0.34, 0.03, 0xb03a5c, 0.01); f.caja(0, 0.84, -0.18, 0.84, 0.34, 0.4, 0xcdbfb4, 0.03); f.caja(0, 0.86, 0.03, 0.7, 0.2, 0.03, 0xb03a5c, 0.01);
	// El arco de flores y, en medio, el nicho donde se alza la llama.
	for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI, x = Math.cos(a) * 0.74, h = 0.9 + Math.sin(a) * 1.15; f.bola(x, h, -0.34, 0.095 + (i % 3) * 0.012, C[i % 5], 0.9, 1, 7); f.bola(x * 1.06, h + 0.07, -0.4, 0.075, 0x4f9e5c, 0.9, 1, 6); }
	for (const s of [-1, 1]) { f.tabla(s * 0.74, 0.62, -0.36, 0.05, 0.8, 0.05, 0x6e432f); f.torno([[0, 0.24], [0.09, 0.26], [0.12, 0.4], [0.08, 0.5], [0.1, 0.52]].map(([r, h]) => [r, h] as [number, number]), 0xc9774d, 8); }
	f.torno([[0.13, 1.01], [0.17, 1.04], [0.05, 1.08], [0.05, 1.2], [0.15, 1.28]], 0xe0b75c, 8);
	for (const [x, h, z] of VELAS) f.torno([[0.045, h - 0.15], [0.042, h]], 0xfff2dc, 7);
	for (let i = 0; i < 9; i++) f.tabla(-0.64 + i * 0.16, 0.6 + (i % 2) * 0.02, 0.35, 0.12, 0.14, 0.01, C[i % 5], 0.4);
	for (let i = 0; i < 10; i++) f.bola(-0.72 + i * 0.16, 0.28, 0.42 + (i % 2) * 0.05, 0.055, C[(i * 2) % 5], 0.8, 1, 6);
	return f;
}
/** Una cara: ojos, cejas, nariz, orejas y, según quien sea, labios y aretes o quijada. */
function cara(f: Forma, y: number, mujer: boolean, ceja: Color = PELO) {
	f.caja(0, y, 0, mujer ? 0.28 : 0.295, 0.3, 0.285, PIEL, 0.09, [0.98, 0.98]); if (!mujer) f.caja(0, y - 0.1, -0.02, 0.27, 0.11, 0.25, PIEL, 0.045);
	f.caja(0, y - 0.02, -0.153, mujer ? 0.042 : 0.06, 0.056, 0.042, P(4, 0.92), 0.016); ojos(f, y + 0.025, -0.142);
	for (const s of [-1, 1]) { f.en(s * 0.064, y + 0.08, -0.148, 0, 0, s * (mujer ? -0.14 : 0.08), () => f.caja(0, 0, 0, 0.076, mujer ? 0.017 : 0.028, 0.02, ceja, 0.007)); f.caja(s * 0.152, y - 0.02, 0, 0.028, 0.08, 0.06, P(4, 0.95), 0.014); if (mujer) f.en(s * 0.168, y - 0.1, -0.005, 0, Math.PI / 2, 0, () => f.torno([[0.02, -0.006], [0.03, 0], [0.02, 0.006]], MET, 8)); }
	if (mujer) f.caja(0, y - 0.09, -0.148, 0.078, 0.026, 0.016, 0xa8323f, 0.009);
}
/** Rizos en montón: una nube de bolas entre dos ángulos por detrás de la cabeza. */
const rizos = (f: Forma, y: number, n: number, r: number, k: number, c: Color, abre = 2.3) => { for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 2 * abre; f.bola(Math.sin(a) * r, y + (i % 2) * k * 0.5, Math.cos(a) * r * 0.9, k * (i % 3 ? 1 : 1.15), c, 0.95, 1, 8); } };
/** Una trenza que baja por la espalda, con su lazo. */
function trenza(f: Forma, x: number, y: number, z: number, n: number, k: number, c: Color, lazo: Color, abre = 0) { for (let i = 0; i < n; i++) f.bola(x + abre * i, y - i * k * 1.25, z + Math.min(i, 3) * 0.022, k * (1 - i * 0.05), c, 0.85, 0.95, 8); f.en(x + abre * n, y - n * k * 1.22, z + 0.066, 0, 0, 0, () => { f.torno([[k * 0.45, -0.012], [k * 0.75, 0.012], [k * 0.45, 0.036]], lazo, 8); f.torno([[0.006, -0.1], [k * 0.55, -0.05], [k * 0.4, -0.01]], c, 7); }); }
/** El curandero: sombrero de palma, barba blanca y un poncho verde sobre camisa y pantalón de manta. */
function curandero(f: Forma, y: number) {
	cuerpo(f, { ancho: 1.1, brazo: 1.02, pierna: 1.02, manga: 1, bota: CUE, mano: 'puno', manoC: PIEL });
	f.con(H.torso, () => {
		// Poncho corto, con sus franjas y flecos.
		f.torno([[0.375, 0.1], [0.385, 0.12], [0.3, 0.33], [0.15, 0.45], [0.1, 0.47]], ACE, 14, false, 1, 0.8); for (const [r, h] of [[0.365, 0.155], [0.327, 0.255]]) f.torno([[r, h - 0.022], [r + 0.012, h], [r - 0.012, h + 0.024]], h < 0.2 ? 0xffd35c : 0xf6efdc, 14, false, 1, 0.8);
		for (let i = 0; i < 18; i++) { const a = i * 0.349; f.tabla(Math.cos(a) * 0.372, 0.07, Math.sin(a) * 0.298, 0.022, 0.07, 0.022, i % 2 ? 0xffd35c : 0xf6efdc); }
		for (let i = 0; i < 9; i++) { const a = -1.2 + i * 0.3; f.bola(Math.sin(a) * 0.14, 0.38 - Math.cos(a) * 0.1, -0.2 - Math.cos(a) * 0.06, 0.022, i % 2 ? 0x7a3b2c : 0xe8b04a, 1, 1, 6); }
	});
	f.con(H.cadera, () => {
		f.torno([[0.205, 0.05], [0.222, 0.085], [0.205, 0.12]], 0xd8486a, 12); f.en(0.17, -0.06, -0.14, 0, 0, 0.15, () => f.caja(0, -0.04, 0, 0.07, 0.24, 0.025, 0xd8486a, 0.01));
		f.caja(-0.25, -0.08, 0.02, 0.11, 0.22, 0.2, CUE, 0.03); for (let i = 0; i < 5; i++) f.en(-0.25 + (i % 2) * 0.03, 0.03, -0.05 + i * 0.035, (i - 2) * 0.2, 0, 0.2, () => f.tabla(0, 0.08, 0, 0.03, 0.18, 0.015, i % 2 ? 0x7fc66a : 0x4f9e5c));
		for (const [x, c] of [[0.22, 0x8bf0a8], [0.28, 0xd58bff]] as const) f.luce(0.45, () => f.en(x, -0.07, -0.1 + (x - 0.2), 0, 0, 0, () => f.torno([[0, -0.06], [0.034, -0.06], [0.04, 0], [0.016, 0.03], [0.016, 0.06], [0, 0.06]], c, 7)));
	});
	f.con(H.cabeza, () => {
		cara(f, y, false); for (const s of [-1, 1]) { f.caja(s * 0.1, y - 0.035, -0.143, 0.05, 0.012, 0.012, P(4, 0.8), 0.004); f.caja(s * 0.142, y - 0.03, 0.0, 0.03, 0.15, 0.15, PELO, 0.012); }
		f.caja(0, y - 0.115, -0.055, 0.27, 0.13, 0.23, PELO, 0.05, [1, 0.92]); f.caja(0, y - 0.2, -0.125, 0.18, 0.15, 0.1, PELO, 0.04, [1.3, 1.2]); f.caja(0, y - 0.29, -0.13, 0.08, 0.1, 0.06, PELO, 0.02, [1.9, 1.5]); f.caja(0, y - 0.066, -0.162, 0.15, 0.034, 0.03, PELO, 0.013); f.caja(0, y - 0.02, 0.1, 0.27, 0.15, 0.11, PELO, 0.04);
		// Sombrero de palma con sus vueltas oscuras.
		f.torno([[0.17, y + 0.1], [0.36, y + 0.115], [0.375, y + 0.135], [0.35, y + 0.14], [0.18, y + 0.135]], [0xe9d6a2, 0x4a3428, 0xf0dfb0, 0xf0dfb0], 18); f.torno([[0.262, y + 0.141], [0.285, y + 0.145], [0.262, y + 0.146]], 0x4a3428, 18); f.torno([[0.182, y + 0.13], [0.18, y + 0.24], [0.15, y + 0.285], [0.08, y + 0.27], [0, y + 0.262]], 0xf0dfb0, 14, true); f.torno([[0.187, y + 0.135], [0.194, y + 0.155], [0.186, y + 0.185]], 0x4a3428, 14);
		f.luce(0.2, () => { for (let i = 0; i < 5; i++) f.en(-0.17, y + 0.17, -0.09, 0.3, 0.6, i * 1.257, () => f.caja(0, 0.034, 0, 0.034, 0.045, 0.026, 0xff7d9c, 0.01)); }); f.bola(-0.18, y + 0.17, -0.1, 0.018, 0xffe9a0, 1, 1, 6);
	});
}
export function persona(o: Oficio, g: Genero = NATURAL[o]): Forma {
	const f = new Forma(), y = 0.19, M = g === 'mujer';
	if (o === 'herrera') {
		cuerpo(f, { mujer: M, ancho: M ? 1.04 : 1.2, brazo: M ? 1.08 : 1.36, pierna: M ? 1.02 : 1.12, manga: 0, bota: CUE, mano: 'puno', manoC: CUE });
		f.con(H.torso, () => {
			// Delantal de cuero con sus remaches, y las tiras atrás.
			f.caja(0, 0.24, -0.142, 0.31, 0.38, 0.03, CUE, 0.012, [0.72, 1]); f.caja(0, 0.0, -0.15, 0.36, 0.2, 0.03, CUE, 0.012);
			for (const s of [-1, 1]) { f.caja(s * 0.115, 0.41, -0.02, 0.045, 0.05, 0.29, P(5, 0.8), 0.012, [1, 0.8]); f.caja(s * 0.115, 0.41, -0.15, 0.04, 0.04, 0.03, MET, 0.01); }
			f.en(0, 0.27, 0.142, 0, 0, 0.75, () => f.caja(0, 0, 0, 0.05, 0.42, 0.02, P(5, 0.8), 0.008)); f.en(0, 0.27, 0.142, 0, 0, -0.75, () => f.caja(0, 0, 0, 0.05, 0.42, 0.02, P(5, 0.8), 0.008));
			f.caja(0, 0.16, -0.165, 0.14, 0.1, 0.02, P(5, 0.78), 0.01);
		});
		f.con(H.cadera, () => { f.caja(0, -0.15, -0.135, 0.32, 0.24, 0.025, CUE, 0.01, [1.06, 1]); f.caja(0.2, -0.02, 0.03, 0.06, 0.16, 0.12, P(5, 0.85), 0.02); f.en(0.24, -0.08, 0.05, 0, 0, 0.2, () => f.torno([[0.05, -0.02], [0.065, -0.02], [0.065, 0.02], [0.05, 0.02]], MET, 10)); });
		f.con(H.cabeza, () => {
			cara(f, y, M); f.caja(0.085, y - 0.045, -0.142, 0.05, 0.018, 0.01, OSC, 0.004);
			// Pañuelo amarrado y trenza gruesa.
			f.caja(0, y + 0.12, 0.005, 0.315, 0.13, 0.315, ACE, 0.06, [0.86, 0.86]); f.caja(0, y + 0.075, 0, 0.325, 0.045, 0.325, P(3, 0.82), 0.02); f.en(0.05, y + 0.08, 0.17, -0.5, 0, 0.5, () => f.caja(0, -0.06, 0, 0.06, 0.15, 0.03, ACE, 0.012)); f.en(-0.05, y + 0.08, 0.17, -0.4, 0, -0.5, () => f.caja(0, -0.05, 0, 0.055, 0.12, 0.03, ACE, 0.012));
			if (M) { f.caja(0, y - 0.02, 0.1, 0.29, 0.2, 0.13, PELO, 0.05); trenza(f, 0, y - 0.09, 0.19, 7, 0.078, PELO, ACE); for (const s of [-1, 1]) f.caja(s * 0.14, y - 0.03, -0.07, 0.035, 0.2, 0.08, PELO, 0.014); }
			else {
				// Barba de herrero, hasta el pecho, y la nuca rapada.
				f.caja(0, y - 0.03, 0.095, 0.27, 0.13, 0.11, P(6, 0.8), 0.04); f.caja(0, y - 0.12, -0.05, 0.285, 0.15, 0.24, PELO, 0.05, [1, 0.92]); f.caja(0, y - 0.215, -0.11, 0.2, 0.15, 0.13, PELO, 0.045, [1.25, 1.2]); f.caja(0, y - 0.3, -0.12, 0.1, 0.07, 0.08, P(6, 0.86), 0.025, [1.6, 1.3]); f.caja(0, y - 0.066, -0.16, 0.15, 0.035, 0.03, PELO, 0.013); f.caja(0, y - 0.096, -0.172, 0.06, 0.014, 0.012, 0x8f4a44, 0.005); for (const s of [-1, 1]) f.caja(s * 0.14, y - 0.045, -0.02, 0.035, 0.13, 0.15, PELO, 0.014);
			}
		});
		return f;
	}
	if (o === 'curandera') {
		if (!M) { curandero(f, y); return f; }
		cuerpo(f, { mujer: true, ancho: 0.98, brazo: 0.9, pierna: 0.94, manga: 0.5, bota: CUE, mano: 'puno', manoC: PIEL });
		f.con(H.torso, () => {
			// Blusa con dos arandelas de encaje, collar de semillas y morral de hierbas.
			f.torno([[0.19, 0.36], [0.3, 0.3], [0.29, 0.33], [0.2, 0.44]], P(1, 1.04), 14); f.torno([[0.2, 0.42], [0.268, 0.382], [0.262, 0.4], [0.205, 0.455]], ACE, 14);
			for (let i = 0; i < 9; i++) { const a = -1.2 + i * 0.3; f.bola(Math.sin(a) * 0.12, 0.4 - Math.cos(a) * 0.07, -0.18 - Math.cos(a) * 0.045, 0.02, i % 2 ? 0x7a3b2c : 0xe8b04a, 1, 1, 6); }
			f.en(0, 0.22, -0.02, 0, 0, -0.62, () => f.caja(0, 0, 0, 0.05, 0.66, 0.31, CUE, 0.014)); f.caja(0, 0.12, -0.004, 0.36, 0.06, 0.262, ACE, 0.014);
		});
		f.con(H.cadera, () => {
			// Falda ancha con vuelos.
			f.torno([[0.31, -0.36], [0.345, -0.36], [0.33, -0.34], [0.23, -0.06], [0.17, 0.08]], PAN, 14); f.torno([[0.33, -0.43], [0.38, -0.44], [0.37, -0.42], [0.3, -0.24]], P(2, 1.25), 14); f.torno([[0.29, -0.28], [0.322, -0.285], [0.318, -0.27], [0.29, -0.2]], ACE, 14);
			f.caja(-0.27, -0.06, 0.02, 0.11, 0.22, 0.2, CUE, 0.03); for (let i = 0; i < 5; i++) f.en(-0.27 + (i % 2) * 0.03, 0.05, -0.05 + i * 0.035, (i - 2) * 0.2, 0, 0.2, () => f.tabla(0, 0.08, 0, 0.03, 0.18, 0.015, i % 2 ? 0x7fc66a : 0x4f9e5c));
			for (const [x, c] of [[0.2, 0x8bf0a8], [0.27, 0xd58bff]] as const) f.luce(0.45, () => f.en(x, -0.05, -0.17 + (x - 0.2), 0, 0, 0, () => f.torno([[0, -0.06], [0.034, -0.06], [0.04, 0], [0.016, 0.03], [0.016, 0.06], [0, 0.06]], c, 7)));
		});
		f.con(H.cabeza, () => {
			cara(f, y, true); for (const s of [-1, 1]) f.caja(s * 0.1, y - 0.035, -0.141, 0.05, 0.012, 0.012, P(4, 0.8), 0.004);
			// Canas recogidas en dos trenzas, con flores como tembleques.
			f.caja(0, y + 0.1, 0.02, 0.31, 0.16, 0.3, PELO, 0.07, [0.86, 0.86]); f.caja(0, y - 0.01, 0.1, 0.3, 0.22, 0.13, PELO, 0.05); f.bola(0, y + 0.18, 0.1, 0.1, PELO, 0.8, 1, 10);
			for (const s of [-1, 1]) trenza(f, s * 0.12, y - 0.09, 0.15, 6, 0.062, PELO, ACE, s * 0.006);
			for (const [x, h, z, c] of [[-0.14, 0.13, -0.08, 0xff7d9c], [-0.09, 0.19, -0.03, 0xffd35c], [0.14, 0.13, -0.08, 0xffd35c], [0.09, 0.19, -0.03, 0xffffff], [0, 0.22, -0.02, 0xd77bff]] as const) f.luce(0.2, () => { for (let i = 0; i < 5; i++) f.en(x, y + h, z, 0.3, 0, i * 1.257, () => f.caja(0, 0.034, 0, 0.034, 0.045, 0.026, c, 0.01)); f.bola(x, y + h, z - 0.012, 0.018, 0xffe9a0, 1, 1, 6); });
		});
		return f;
	}
	if (o === 'pescador') {
		cuerpo(f, { mujer: M, ancho: M ? 1 : 1.14, brazo: M ? 0.94 : 1.2, pierna: M ? 0.96 : 1.04, manga: 0.5, bota: PIEL, mano: 'puno', manoC: PIEL });
		f.con(H.torso, () => {
			// Camiseta de rayas y, cruzada en la espalda, la red enrollada con sus corchos.
			for (let i = 0; i < 5; i++) f.caja(0, 0.03 + i * 0.085, 0, 0.375 + (i > 1 ? 0.03 : 0), 0.03, 0.262 + (i > 1 ? 0.018 : 0), PAN, 0.012);
			f.en(0, 0.27, 0.0, 0, 0, 0.72, () => { f.caja(0, 0, 0, 0.09, 0.62, 0.33, 0x8a7a5c, 0.035); for (let i = 0; i < 6; i++) f.caja(0, -0.26 + i * 0.104, 0, 0.1, 0.018, 0.345, 0x5f5240, 0.006); });
			for (let i = 0; i < 4; i++) { const a = -0.21 + i * 0.14; f.bola(-a * 0.75, 0.27 + a * 0.85, 0.185, 0.048, i % 2 ? ACE : 0xf3e6c8, 0.9, 1, 8); }
		});
		f.con(H.cadera, () => {
			// Soga por faja, dos boyas y un cuchillo corto.
			f.torno([[0.2, 0.05], [0.214, 0.075], [0.2, 0.1]], 0xc9b17c, 12); f.en(0.23, -0.06, 0.02, 0, 0, 0.12, () => { f.torno([[0, -0.11], [0.06, -0.08], [0.066, 0], [0.05, 0.06], [0.02, 0.09], [0, 0.09]], ACE, 10); f.torno([[0.068, -0.03], [0.07, 0], [0.066, 0.02]], 0xf3e6c8, 10); });
			f.en(0.2, -0.09, 0.13, 0.2, 0, 0.1, () => f.torno([[0, -0.08], [0.045, -0.06], [0.048, 0.02], [0.015, 0.06], [0, 0.06]], 0xf2c14a, 10)); f.caja(-0.21, -0.03, 0, 0.04, 0.2, 0.06, CUE, 0.012);
		});
		for (const h of [H.pieI, H.pieD]) f.con(h, () => f.torno([[0.104, -0.17], [0.112, -0.19], [0.108, -0.225], [0.098, -0.23]], P(2, 1.25), 10));
		f.con(H.cabeza, () => {
			cara(f, y, M);
			// Ella, una nube de rizos bajo el gorro; él, barba cerrada. El gorro es de lana, con la vuelta doblada.
			if (M) { f.caja(0, y - 0.02, 0.09, 0.3, 0.2, 0.14, PELO, 0.05); rizos(f, y + 0.02, 11, 0.2, 0.082, PELO); rizos(f, y - 0.1, 9, 0.215, 0.085, P(6, 1.15), 1.9); rizos(f, y - 0.2, 6, 0.17, 0.075, PELO, 1.3); }
			else { f.caja(0, y - 0.115, -0.045, 0.285, 0.14, 0.24, PELO, 0.05, [1, 0.9]); f.caja(0, y - 0.068, -0.15, 0.13, 0.03, 0.03, PELO, 0.012); f.caja(0, y - 0.095, -0.17, 0.07, 0.016, 0.012, 0x8f4a44, 0.005); for (const s of [-1, 1]) f.caja(s * 0.14, y - 0.05, -0.03, 0.035, 0.14, 0.16, PELO, 0.014); f.caja(0, y - 0.01, 0.1, 0.27, 0.13, 0.11, PELO, 0.04); }
			f.torno([[0.19, y + 0.09], [0.2, y + 0.13], [0.186, y + 0.2], [0.12, y + 0.27], [0, y + 0.295]], ACE, 12, true); f.torno([[0.19, y + 0.075], [0.222, y + 0.085], [0.224, y + 0.14], [0.2, y + 0.15]], P(3, 0.8), 12); f.bola(0, y + 0.31, 0, 0.05, 0xf3e6c8, 1, 1, 8);
		});
		return f;
	}
	if (o === 'bombera') {
		cuerpo(f, { mujer: M, ancho: M ? 1.02 : 1.18, brazo: M ? 1 : 1.24, pierna: M ? 1.02 : 1.14, manga: 1, bota: CUE, mano: 'puno', manoC: CUE });
		const cinta = (x: number, h: number, z: number, w: number, d: number) => { f.caja(x, h, z, w + 0.014, 0.062, d + 0.014, MET, 0.012); f.luce(0.55, () => f.caja(x, h, z, w + 0.02, 0.03, d + 0.02, ACE, 0.008)); };
		f.con(H.torso, () => {
			// Chaquetón con cintas que alumbran, y el tanque de aire a la espalda.
			const an = M ? 0.42 : 0.455; f.caja(0, 0.02, 0, an, 0.13, 0.3, P(1, 0.94), 0.03); cinta(0, 0.02, 0, an, 0.3); cinta(0, 0.25, 0, M ? 0.385 : 0.455, 0.272);
			f.caja(0, 0.24, -0.143, 0.045, 0.4, 0.016, P(5, 1.1), 0.008); for (let i = 0; i < 3; i++) f.caja(0, 0.12 + i * 0.12, -0.153, 0.075, 0.028, 0.014, MET, 0.006); f.caja(0, 0.455, 0, 0.23, 0.09, 0.23, P(1, 0.86), 0.03);
			for (const s of [-1, 1]) { f.caja(s * 0.13, 0.34, -0.005, 0.05, 0.3, 0.3, CUE, 0.012, [0.95, 0.9]); f.en(s * 0.075, 0.27, 0.225, 0, 0, 0, () => { f.torno([[0, -0.21], [0.06, -0.19], [0.066, -0.12], [0.066, 0.12], [0.05, 0.18], [0.02, 0.2], [0.02, 0.24], [0, 0.24]], PELO, 10); f.torno([[0.068, -0.05], [0.07, -0.03], [0.07, 0.03], [0.068, 0.05]], ACE, 10); }); } f.caja(0, 0.15, 0.17, 0.28, 0.05, 0.1, OSC, 0.012); f.caja(0, 0.37, 0.17, 0.28, 0.05, 0.1, OSC, 0.012);
			f.en(0.1, 0.44, 0.2, 0.7, 0, -0.5, () => f.caja(0, 0.05, 0, 0.026, 0.2, 0.026, OSC, 0.01));
		});
		for (const h of [H.brazoI, H.brazoD]) f.con(h, () => cinta(0, -0.17, 0, 0.125, 0.135)); for (const h of [H.pieI, H.pieD]) f.con(h, () => cinta(0, -0.1, 0, 0.15, 0.17));
		f.con(H.cadera, () => { f.caja(-0.23, -0.02, 0.02, 0.06, 0.16, 0.12, CUE, 0.016); f.en(0.23, -0.05, 0.03, 0, 0, 0.15, () => { f.tubo(0, 0.05, -0.05, 0.09, 0.035, 0x2f2838, 8); f.luce(0.9, () => f.tubo(0, 0.05, -0.065, -0.05, 0.03, 0xfff2c8, 8)); }); });
		f.con(H.cabeza, () => {
			const pelo = M ? 0x8f3f22 : 0x241a1e; cara(f, y, M, pelo); f.caja(-0.09, y - 0.04, -0.145, 0.05, 0.03, 0.01, 0x3a3238, 0.006);
			// Casco de ala larga atrás, con su escudo y su lámpara. A ella le sale el pelo largo por los dos lados; él lleva bigote de los de antes.
			f.torno([[0.175, y + 0.09], [0.24, y + 0.075], [0.245, y + 0.095], [0.205, y + 0.115], [0.195, y + 0.2], [0.13, y + 0.275], [0, y + 0.295]], PELO, 14, true); f.en(0, y + 0.08, 0.2, 0.3, 0, 0, () => f.caja(0, 0, 0.03, 0.3, 0.025, 0.18, P(6, 0.9), 0.012, [1, 1])); f.caja(0, y + 0.27, 0.01, 0.045, 0.07, 0.34, P(6, 1.15), 0.018); for (const s of [-1, 1]) f.en(s * 0.09, y + 0.22, 0.01, 0, 0, s * -0.5, () => f.caja(0, 0, 0, 0.022, 0.06, 0.3, P(6, 0.82), 0.01));
			f.caja(0, y + 0.18, -0.2, 0.12, 0.14, 0.025, 0xf0c04a, 0.02, [0.7, 1]); f.luce(0.5, () => f.caja(0, y + 0.18, -0.216, 0.04, 0.07, 0.01, 0xc26bff, 0.008)); f.caja(0, y - 0.01, 0.1, M ? 0.29 : 0.27, M ? 0.2 : 0.12, 0.11, pelo, 0.04);
			if (M) for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) f.bola(s * (0.135 + Math.sin(i * 1.4) * 0.018), y - 0.06 - i * 0.075, 0.1 + Math.min(i, 2) * 0.012, 0.078 - i * 0.007, i % 2 ? pelo : 0xa84e2a, 1, 1, 8); f.en(s * 0.14, y - 0.41, 0.12, 0, 0, 0, () => f.torno([[0.006, -0.06], [0.045, 0], [0.03, 0.03]], pelo, 7)); }
			else { for (const s of [-1, 1]) { f.en(s * 0.05, y - 0.068, -0.168, 0, 0, s * -0.3, () => f.caja(0, 0, 0, 0.11, 0.045, 0.035, pelo, 0.015)); f.caja(s * 0.108, y - 0.115, -0.15, 0.036, 0.075, 0.03, pelo, 0.012); f.caja(s * 0.145, y - 0.02, 0.02, 0.026, 0.12, 0.12, pelo, 0.01); } f.caja(0, y - 0.105, -0.15, 0.06, 0.016, 0.012, 0x7d3a3c, 0.005); }
			f.torno([[0.202, y + 0.115], [0.207, y + 0.12], [0.205, y + 0.14], [0.2, y + 0.145]], ACE, 14);
		});
		return f;
	}
	if (o === 'cocinero') {
		cuerpo(f, { mujer: M, ancho: M ? 1.06 : 1.2, brazo: M ? 0.96 : 1.14, pierna: M ? 1 : 1.06, manga: 0.5, panza: M ? undefined : 1.26, bota: OSC, mano: 'puno', manoC: PIEL });
		f.con(H.torso, () => {
			// Filipina cruzada, pañuelo rojo y, a la espalda, la paila grande con el cucharón.
			for (const s of [-1, 1]) for (let i = 0; i < 3; i++) f.bola(s * 0.075, 0.36 - i * 0.1, M ? -0.142 + i * 0.008 : -0.148 - i * 0.034 - (i === 2 ? 0.02 : 0), 0.019, ACE, 0.9, 1, 7); f.en(0.0, 0.3, -0.145, 0, 0, 0.1, () => f.caja(0.0, 0, 0, 0.012, 0.28, 0.02, P(1, 0.8), 0.004));
			f.torno([[0.125, 0.4], [0.15, 0.43], [0.13, 0.475], [0.08, 0.49]], ACE, 12); f.en(0.04, 0.4, -0.16, 0.2, 0, 0.3, () => f.caja(0, -0.03, 0, 0.06, 0.12, 0.025, ACE, 0.012, [1, 0.6])); f.en(-0.03, 0.4, -0.16, 0.2, 0, -0.35, () => f.caja(0, -0.02, 0, 0.055, 0.1, 0.025, P(3, 0.85), 0.012, [1, 0.6]));
			f.en(0, 0.24, 0.17, Math.PI / 2, 0, 0, () => f.torno([[0, 0.12], [0.15, 0.115], [0.215, 0.03], [0.24, 0.0], [0.235, -0.015], [0.2, 0.01]], [0x3f3a4c, 0x4d475c, 0x4d475c, 0x8f97ac, 0x8f97ac, 0x2f2a3a], 14)); for (const s of [-1, 1]) f.caja(s * 0.25, 0.24, 0.18, 0.05, 0.1, 0.03, 0x8f97ac, 0.012);
			f.en(0.05, 0.3, 0.31, 0, 0, -0.55, () => { f.caja(0, 0.02, 0, 0.028, 0.5, 0.022, 0xc79a48, 0.008); f.bola(0, -0.25, 0.0, 0.065, 0xd3a650, 0.8, 0.6, 9); }); for (const s of [-1, 1]) f.en(0, 0.25, 0, 0, 0, s * 0.7, () => f.caja(0, 0, 0.0, 0.035, 0.6, 0.285, CUE, 0.01));
		});
		f.con(H.cadera, () => {
			// El delantal: a ella le da la vuelta como falda; a él le cuelga por delante.
			if (M) { f.torno([[0.3, -0.33], [0.325, -0.335], [0.31, -0.3], [0.22, -0.04], [0.19, 0.06]], P(1, 0.92), 14); f.torno([[0.318, -0.3], [0.33, -0.31], [0.327, -0.27], [0.305, -0.255]], ACE, 14); } else f.caja(0, -0.16, -0.15, 0.36, 0.3, 0.025, P(1, 0.9), 0.012, [1.05, 1]); f.caja(0, 0.045, 0, 0.4, 0.05, 0.28, ACE, 0.014); if (!M) f.caja(0.1, -0.14, -0.166, 0.13, 0.12, 0.012, P(1, 0.78), 0.01); f.en(0.05, -0.02, M ? 0.25 : 0.15, 0, 0, 0.3, () => f.caja(0, -0.05, 0, 0.05, 0.16, 0.02, ACE, 0.01)); f.en(-0.05, -0.02, M ? 0.25 : 0.15, 0, 0, -0.3, () => f.caja(0, -0.05, 0, 0.05, 0.14, 0.02, P(3, 0.86), 0.01));
			for (let i = 0; i < 3; i++) f.en(M ? -0.28 : -0.24, -0.02, -0.07 + i * 0.06, 0, 0, -0.08, () => { f.caja(0, 0.03, 0, 0.022, 0.09, 0.028, 0x3a2a2c, 0.007); f.caja(0, -0.07, 0, 0.01, 0.12, 0.03, 0xdfe6f2, 0.004, [1, 1]); }); f.caja(M ? -0.275 : -0.235, -0.09, -0.01, 0.045, 0.1, 0.2, CUE, 0.012);
		});
		f.con(H.cabeza, () => {
			cara(f, y, M);
			if (M) {
				// Dos moños de rizos a los lados, que se ven desde atrás, y un crespo en la frente.
				f.caja(0, y - 0.02, 0.09, 0.29, 0.2, 0.14, PELO, 0.05); for (const s of [-1, 1]) { f.bola(s * 0.2, y - 0.03, 0.1, 0.125, PELO, 0.95, 1, 10); f.bola(s * 0.235, y + 0.03, 0.13, 0.07, P(6, 1.25), 1, 1, 8); f.bola(s * 0.19, y - 0.12, 0.14, 0.07, P(6, 1.25), 1, 1, 8); f.en(s * 0.14, y - 0.01, 0.1, 0, 0, Math.PI / 2, () => f.torno([[0.075, -0.018], [0.09, 0], [0.075, 0.018]], ACE, 9)); } f.bola(0.09, y + 0.1, -0.13, 0.04, PELO, 1, 0.8, 7); f.bola(0.045, y + 0.11, -0.14, 0.035, P(6, 1.2), 1, 0.8, 7);
			} else {
				// Cachetes, bigote que se dobla en las puntas y candado.
				f.caja(0, y - 0.13, -0.08, 0.24, 0.08, 0.16, PIEL, 0.04); for (const s of [-1, 1]) { f.bola(s * 0.105, y - 0.045, -0.115, 0.045, P(4, 1.06), 0.9, 0.8, 8); f.caja(s * 0.15, y + 0.04, 0.03, 0.025, 0.1, 0.13, PELO, 0.01); f.en(s * 0.048, y - 0.066, -0.172, 0, 0, s * -0.22, () => f.caja(0, 0, 0, 0.105, 0.042, 0.034, PELO, 0.014)); f.en(s * 0.108, y - 0.056, -0.164, 0, 0, s * 0.8, () => f.caja(0, 0, 0, 0.066, 0.026, 0.026, PELO, 0.01)); }
				f.caja(0, y - 0.1, -0.166, 0.06, 0.016, 0.014, 0x8f4a44, 0.005); f.caja(0, y - 0.14, -0.165, 0.06, 0.06, 0.03, PELO, 0.014); f.caja(0, y - 0.02, 0.1, 0.27, 0.14, 0.11, PELO, 0.04);
			}
			// El gorro alto, de los que se doblan.
			f.torno([[0.178, y + 0.085], [0.186, y + 0.09], [0.182, y + 0.215], [0.17, y + 0.22]], P(1, 0.94), 14); f.torno([[0.186, y + 0.09], [0.19, y + 0.095], [0.19, y + 0.125], [0.186, y + 0.13]], ACE, 14); f.torno([[0.17, y + 0.2], [0.225, y + 0.27], [0.235, y + 0.33], [0.2, y + 0.39], [0.1, y + 0.415], [0, y + 0.41]], P(1, 1.02), 14, true); for (let i = 0; i < 8; i++) f.en(0, 0, 0, 0, i * 0.785, 0, () => f.bola(0.15, y + 0.33, 0, 0.095, P(1, 0.92 + (i % 2) * 0.1), 0.9, 1, 7));
		});
		return f;
	}
	cuerpo(f, { mujer: M, ancho: M ? 0.96 : 1.08, brazo: M ? 0.9 : 1.1, pierna: M ? 0.94 : 1.03, manga: 1, bota: CUE, mano: 'puno', manoC: ACE });
	f.con(H.torso, () => {
		for (const s of [-1, 1]) { f.caja(s * 0.1, 0.3, -0.006, 0.042, 0.34, 0.288, ACE, 0.012, [0.95, 0.9]); f.luce(0.25, () => f.caja(s * 0.1, 0.3, -0.147, 0.016, 0.26, 0.01, 0xfff0c0, 0.003)); }
		f.caja(0, 0.13, -0.004, 0.37, 0.04, 0.262, ACE, 0.012); f.caja(-0.1, 0.31, -0.155, 0.085, 0.075, 0.02, P(1, 0.8), 0.01);
		// Batería a la espalda: la bobina alumbra y se ve desde atrás todo el rato.
		f.caja(0, 0.27, 0.2, 0.3, 0.36, 0.15, P(7, 0.62), 0.04, [0.9, 0.86]); f.caja(0, 0.46, 0.2, 0.2, 0.05, 0.1, OSC, 0.015);
		for (let i = 0; i < 3; i++) f.luce(0.75, () => f.caja(0, 0.17 + i * 0.09, 0.282, 0.19, 0.04, 0.02, 0x6fe8ff, 0.008)); for (const s of [-1, 1]) { f.torno([[0.02, 0.44], [0.02, 0.6]], MET, 6); f.en(s * 0.1, 0.5, 0.2, 0, 0, 0, () => { f.torno([[0.022, 0], [0.022, 0.1]], MET, 7); f.luce(0.9, () => f.bola(0, 0.13, 0, 0.034, 0x8ff2ff, 1, 1, 8)); }); }
	});
	f.con(H.cadera, () => { for (const s of [-1, 1]) f.caja(s * 0.185, 0.0, 0, 0.07, 0.17, 0.15, CUE, 0.02); f.en(-0.21, -0.02, -0.02, 0.2, 0, 0, () => { f.caja(0, 0.08, 0, 0.03, 0.12, 0.03, 0xe0483f, 0.01); f.caja(0, -0.02, 0, 0.02, 0.1, 0.02, MET, 0.005); }); f.torno([[0.05, -0.14], [0.085, -0.14], [0.085, -0.1], [0.05, -0.1]].map((q) => q as [number, number]), OSC, 10); });
	f.con(H.cabeza, () => {
		const pelo = M ? 0xc4602c : 0x3a2420; cara(f, y, M, pelo);
		if (M) {
			// La cola de caballo sale por debajo del casco y cae sobre la batería.
			f.caja(0, y - 0.02, 0.09, 0.29, 0.19, 0.13, pelo, 0.05); for (const s of [-1, 1]) { f.caja(s * 0.138, y - 0.03, -0.06, 0.03, 0.2, 0.09, pelo, 0.012); for (const [q, h, k] of [[0.152, -0.1, 0.046], [0.158, -0.17, 0.05], [0.15, -0.24, 0.044], [0.14, -0.3, 0.032]]) f.bola(s * q, y + h, -0.105, k, h < -0.2 ? 0xe07c3c : pelo, 0.85, 1.1, 7); } f.en(0, y + 0.03, 0.2, 1.1, 0, 0, () => f.torno([[0.05, -0.02], [0.075, 0], [0.05, 0.02]], ACE, 9));
			for (const [h, z, k] of [[0.02, 0.27, 0.09], [-0.06, 0.335, 0.105], [-0.16, 0.36, 0.105], [-0.26, 0.365, 0.095], [-0.35, 0.36, 0.075]]) for (const s of [-1, 1]) f.bola(s * k * 0.45, y + h, z, k * 0.85, s > 0 ? pelo : 0xe07c3c, 1, 0.9, 8); f.en(0, y - 0.43, 0.36, 0, 0, 0, () => f.torno([[0.006, -0.08], [0.05, 0], [0.04, 0.03]], pelo, 7));
		} else { f.caja(0, y - 0.07, -0.158, 0.15, 0.04, 0.032, pelo, 0.014); f.caja(0, y - 0.115, -0.04, 0.275, 0.09, 0.235, P(4, 0.8), 0.04); f.caja(0, y - 0.03, 0.09, 0.28, 0.13, 0.12, pelo, 0.045); for (const s of [-1, 1]) f.caja(s * 0.146, y - 0.01, 0.01, 0.026, 0.13, 0.1, pelo, 0.01); }
		f.torno([[0.195, y + 0.085], [0.198, y + 0.11], [0.185, y + 0.19], [0.13, y + 0.265], [0.05, y + 0.295], [0, y + 0.298]], PELO, 14, true); f.caja(0, y + 0.1, -0.19, 0.24, 0.03, 0.13, PELO, 0.014); f.caja(0, y + 0.23, 0.01, 0.05, 0.13, 0.3, P(6, 0.86), 0.022); f.torno([[0.2, y + 0.085], [0.212, y + 0.09], [0.21, y + 0.115], [0.198, y + 0.12]], P(6, 0.8), 14);
		f.caja(0, y + 0.17, -0.185, 0.09, 0.07, 0.05, OSC, 0.016); f.luce(1, () => f.caja(0, y + 0.17, -0.212, 0.06, 0.045, 0.012, 0xfff2c8, 0.008));
	});
	return f;
}

export function muerto(c: ClaseMuerto): Forma {
	const f = new Forma(), y = 0.19;
	const luz = c === 'soplon' ? 0x9ff4ff : c === 'pala' ? 0xff5a3c : c === 'capitan' ? 0x6ff5ff : c === 'lapidao' ? 0xffb03a : c === 'tuli' ? 0xff5a9c : c === 'matojo' ? 0xff8a3c : c === 'diablico' ? 0xffd23a : c === 'globero' ? 0xff9ad8 : c === 'tamborero' ? 0xffc04a : 0xe6ff6a;
	if (c === 'pala') {
		cuerpo(f, { ancho: 1.24, brazo: 1.3, pierna: 1.12, manga: 1, panza: 1.25, bota: CUE, roto: true, mano: 'puno', manoC: PIEL });
		f.con(H.torso, () => {
			// Saco largo de sepulturero, cadena y flores secas.
			for (const s of [-1, 1]) { f.en(s * 0.13, 0.2, -0.15, 0, 0, s * 0.1, () => f.caja(0, 0, 0, 0.15, 0.52, 0.05, P(1, 1.2), 0.02)); f.caja(s * 0.22, 0.42, 0.01, 0.17, 0.09, 0.3, P(1, 1.25), 0.03); } f.caja(0, 0.3, -0.17, 0.09, 0.3, 0.03, ACE, 0.012, [0.7, 1]);
			for (let i = 0; i < 7; i++) f.caja(-0.18 + i * 0.06, 0.1 - Math.sin((i / 6) * 3.14) * 0.07, -0.29 + Math.abs(i - 3) * 0.02, 0.045, 0.03, 0.03, 0xe0b04a, 0.01); f.caja(0, 0.24, 0.17, 0.46, 0.5, 0.06, P(1, 0.85), 0.03);
		});
		f.con(H.cadera, () => { for (const s of [-1, 0, 1]) f.caja(s * 0.13, -0.2, 0.13, 0.14, 0.42, 0.04, P(1, 0.9 + s * 0.06), 0.014); f.caja(-0.19, -0.05, 0, 0.05, 0.3, 0.2, P(1, 0.9), 0.014); });
		f.con(H.cabeza, () => {
			f.caja(0, y - 0.01, 0, 0.3, 0.29, 0.29, PIEL, 0.07, [0.92, 0.92]); f.caja(0, y - 0.13, -0.03, 0.27, 0.13, 0.25, PIEL, 0.04); for (let i = 0; i < 5; i++) f.caja(-0.08 + i * 0.04, y - 0.1, -0.16, 0.03, 0.045, 0.02, 0xf0e4c4, 0.006);
			for (const s of [-1, 1]) { f.caja(s * 0.066, y + 0.03, -0.143, 0.085, 0.075, 0.02, OSC, 0.016); f.luce(1, () => f.caja(s * 0.066, y + 0.026, -0.156, 0.044, 0.038, 0.012, luz, 0.01)); } f.caja(0, y - 0.03, -0.15, 0.045, 0.06, 0.02, OSC, 0.01);
			for (const s of [-1, 1]) f.caja(s * 0.1, y - 0.18, -0.12, 0.09, 0.2, 0.06, 0xb9b4c4, 0.02, [1.2, 1]); f.caja(0, y - 0.24, -0.12, 0.13, 0.22, 0.07, 0xc9c4d2, 0.02, [1.3, 1]);
			// Sombrero de copa abollado, con cinta y flor violeta.
			f.torno([[0, y + 0.13], [0.31, y + 0.13], [0.32, y + 0.16], [0.19, y + 0.165], [0.17, y + 0.42], [0.2, y + 0.45], [0, y + 0.44]], PELO, 14); f.torno([[0.192, y + 0.165], [0.198, y + 0.17], [0.193, y + 0.225], [0.18, y + 0.23]], ACE, 14); f.luce(0.4, () => { for (let i = 0; i < 5; i++) f.en(0.13, y + 0.21, -0.17, 0, 0, i * 1.257, () => f.caja(0, 0.045, 0, 0.045, 0.06, 0.03, 0xc26bff, 0.012)); });
		});
		return f;
	}
	if (c === 'capitan') {
		cuerpo(f, { ancho: 1.3, brazo: 1.34, pierna: 1.12, manga: 1, panza: 1.3, bota: CUE, roto: true, mano: 'puno', manoC: PIEL });
		const bellota = (x: number, y: number, z: number, r: number) => f.en(x, y, z, 0, 0, 0, () => f.torno([[r * 1.2, 0], [r, r * 0.7], [r * 0.5, r * 0.9], [r * 0.35, r * 0.55], [0, r * 0.5]], 0xc9c4b0, 7));
		f.con(H.torso, () => {
			// Saco de botones dorados, galones, algas y caracolas pegadas.
			for (const s of [-1, 1]) { f.caja(s * 0.1, 0.22, -0.2, 0.17, 0.48, 0.05, P(1, 1.2), 0.02); for (let i = 0; i < 4; i++) f.bola(s * 0.09, 0.38 - i * 0.11, -0.235, 0.022, ACE, 1, 0.6, 7); f.caja(s * 0.27, 0.45, 0.01, 0.19, 0.06, 0.24, ACE, 0.02); for (let i = 0; i < 4; i++) f.tabla(s * (0.3 + i * 0.016), 0.4, -0.09 + i * 0.06, 0.02, 0.08, 0.03, ACE); }
			for (const [x, y, h, r] of [[-0.24, 0.38, 0.4, 0.1], [0.05, 0.42, 0.5, -0.08], [0.2, 0.3, 0.34, 0.14]]) f.en(x, y, -0.22, 0.06, 0, r, () => f.tabla(0, -h / 2, 0, 0.05, h, 0.02, 0x3f7f5c)); bellota(-0.2, 0.46, 0.06, 0.05); bellota(0.24, 0.47, 0.08, 0.06);
		});
		f.con(H.cadera, () => { for (const s of [-1, 0, 1]) f.caja(s * 0.15, -0.2, 0.14, 0.16, 0.44, 0.04, P(1, 0.9 + s * 0.06), 0.014); f.caja(0, 0.06, -0.01, 0.5, 0.07, 0.36, CUE, 0.02); f.caja(0, 0.06, -0.2, 0.11, 0.09, 0.03, ACE, 0.012); });
		f.con(H.cabeza, () => {
			f.caja(0, y, 0, 0.31, 0.3, 0.29, PIEL, 0.08, [0.94, 0.94]); f.caja(0, y - 0.03, -0.16, 0.07, 0.08, 0.06, P(4, 0.9), 0.025);
			for (const s of [-1, 1]) { f.caja(s * 0.07, y + 0.035, -0.143, 0.09, 0.075, 0.02, OSC, 0.016); f.luce(1, () => f.caja(s * 0.07, y + 0.03, -0.157, 0.048, 0.04, 0.012, luz, 0.01)); }
			// Barba de tentáculos y gorra de capitán con su ancla.
			for (let i = 0; i < 7; i++) { const x = -0.13 + i * 0.043, l = 0.2 + (i % 3) * 0.07; f.en(x, y - 0.1, -0.13 + Math.abs(i - 3) * 0.018, 0.16, 0, (i - 3) * 0.07, () => { f.torno([[0.004, -l], [0.02, -l * 0.7], [0.036, 0]], P(4, 0.74 + (i % 2) * 0.12), 7); f.en(0, -l, 0, 0.7, 0, 0, () => f.torno([[0.004, -0.08], [0.012, 0]], P(4, 0.9), 6)); }); }
			f.torno([[0.16, y + 0.12], [0.18, y + 0.13], [0.18, y + 0.2], [0.24, y + 0.26], [0.22, y + 0.31], [0, y + 0.33]], [0x1d2436, 0x1d2436, 0x1d2436, 0xe8e2d4, 0xe8e2d4, 0xcfc8ba], 16); f.torno([[0.182, y + 0.135], [0.186, y + 0.14], [0.186, y + 0.165], [0.182, y + 0.17]], ACE, 16);
			f.en(0, y + 0.135, -0.18, 0.22, 0, 0, () => f.caja(0, 0, -0.03, 0.24, 0.022, 0.12, 0x1d2436, 0.01)); f.luce(0.5, () => { f.tabla(0, y + 0.225, -0.215, 0.018, 0.08, 0.02, 0xffe08a); f.tabla(0, y + 0.19, -0.212, 0.07, 0.018, 0.02, 0xffe08a); }); bellota(0.13, y + 0.29, 0.05, 0.045);
		});
		return f;
	}
	if (c === 'tuli') {
		cuerpo(f, { ancho: 1.02, brazo: 0.92, pierna: 0.8, manga: 1, bota: 0xd08a3c, roto: true, mano: 'garra', manoC: 0xd8b04a });
		f.con(H.torso, () => {
			// Vestido de encaje roto, rebozo rojo y el pelo que le llega a la cintura.
			f.caja(0, 0.36, -0.12, 0.36, 0.12, 0.08, ACE, 0.03); for (const s of [-1, 1]) f.en(s * 0.16, 0.24, -0.13, 0, 0, s * -0.35, () => f.caja(0, 0, 0, 0.13, 0.42, 0.05, ACE, 0.02));
			for (let i = 0; i < 7; i++) f.caja(-0.21 + i * 0.07, 0.2 - (i % 2) * 0.06, 0.16, 0.085, 0.72 + (i % 3) * 0.09, 0.06, P(6, 0.9 + (i % 2) * 0.5), 0.02, [0.8, 1]);
		});
		f.con(H.cadera, () => { for (let i = 0; i < 12; i++) { const q = (i / 12) * 6.283, l = 0.5 + (i % 3) * 0.09; f.en(Math.sin(q) * 0.17, -0.02, Math.cos(q) * 0.13, 0, q, 0, () => f.en(0, 0, 0, -0.2, 0, 0, () => f.caja(0, -l / 2, 0.02, 0.15, l, 0.03, P(1, 0.82 + (i % 2) * 0.24), 0.01))); } });
		f.con(H.cabeza, () => {
			// La cara agujereada como coladera, llorando luz, y el sombrero de paja grandote.
			f.torno([[0.05, -0.05], [0.055, 0.05]], PIEL, 8); f.caja(0, y + 0.01, 0, 0.27, 0.31, 0.26, PIEL, 0.09, [0.94, 0.94]); f.luce(1, () => { for (const [a, b] of [[-0.065, 0.03], [0.065, 0.03], [0, -0.03], [-0.045, -0.085], [0.045, -0.085], [-0.09, -0.04], [0.09, -0.04]]) f.caja(a, y + b, -0.131, b > 0 ? 0.052 : 0.026, b > 0 ? 0.052 : 0.026, 0.014, luz, 0.01); for (const s of [-1, 1]) f.tabla(s * 0.066, y - 0.06, -0.137, 0.014, 0.14, 0.008, 0x9fe0ff); });
			for (const s of [-1, 1]) for (let i = 0; i < 4; i++) f.caja(s * (0.15 + (i % 2) * 0.012), y - 0.16 - (i % 3) * 0.05, -0.1 + i * 0.075, 0.075, 0.62 + (i % 2) * 0.1, 0.07, P(6, 0.9 + (i % 2) * 0.5), 0.02, [0.9, 1]); f.caja(0, y + 0.03, 0.1, 0.3, 0.34, 0.12, PELO, 0.05);
			f.en(0, y + 0.14, 0, 0.08, 0, 0.04, () => { f.torno([[0, 0], [0.4, -0.02], [0.52, 0.03], [0.4, 0.045], [0.19, 0.06], [0.16, 0.2], [0.07, 0.26], [0, 0.27]], [0x9a7848, 0x9a7848, 0xd8b878, 0xc8a464, 0xd8b878, 0xc8a464, 0xe8cc90], 14); f.torno([[0.195, 0.055], [0.2, 0.065], [0.185, 0.11], [0.175, 0.115]], ACE, 14); for (let i = 0; i < 9; i++) f.en(Math.cos(i * 0.7) * 0.5, 0.02, Math.sin(i * 0.7) * 0.5, 0, -i * 0.7, -0.4, () => f.tabla(0.05, 0, 0, 0.14, 0.012, 0.03, 0xd8b878)); });
		});
		return f;
	}
	if (c === 'diablico') {
		cuerpo(f, { ancho: 1.2, brazo: 1.18, pierna: 1.1, manga: 1, bota: CUE, mano: 'puno', manoC: P(2, 1.3) });
		const NEG = 0x1c1620, ORO = P(3);
		// Vestido a rayas rojas y negras, con cascabeles cruzados al pecho y espejitos.
		for (const [h, largo] of [[H.brazoI, 0.27], [H.brazoD, 0.27], [H.manoI, 0.18], [H.manoD, 0.18], [H.musloI, 0.32], [H.musloD, 0.32], [H.pieI, 0.2], [H.pieD, 0.2]] as const) f.con(h, () => { const g = h >= H.musloI ? 1.26 : 1.04, r = h >= H.musloI ? (h === H.pieI || h === H.pieD ? 0.094 : 0.106) : h === H.manoI || h === H.manoD ? 0.068 : 0.084; for (let i = 0; i < 3; i++) f.torno([[r * g, -0.02 - i * largo * 0.34], [r * g * 1.02, -0.05 - i * largo * 0.34], [r * g * 0.98, -0.1 - i * largo * 0.34]], h >= H.musloI ? P(1) : NEG, 10); });
		f.con(H.torso, () => {
			for (let i = 0; i < 4; i++) f.caja(0, 0.06 + i * 0.12, 0, 0.43 + (i === 2 ? 0.05 : i === 1 ? 0.03 : 0), 0.055, 0.3, NEG, 0.025);
			for (const s of [-1, 1]) f.en(0, 0.26, -0.165, 0, 0, s * 0.72, () => { f.caja(0, 0, 0, 0.6, 0.06, 0.03, CUE, 0.012); for (let i = 0; i < 6; i++) f.bola(-0.24 + i * 0.096, -0.02, -0.025, 0.032, ORO, 1, 1, 7); });
			f.luce(0.5, () => f.en(0, 0.27, -0.19, 0, 0, 0.785, () => f.caja(0, 0, 0, 0.11, 0.11, 0.02, 0xcfefff, 0.01)));
			for (const s of [-1, 1]) { f.caja(s * 0.27, 0.45, 0, 0.2, 0.08, 0.3, ORO, 0.03); for (let i = 0; i < 4; i++) f.tabla(s * 0.34, 0.36, -0.11 + i * 0.075, 0.03, 0.14, 0.05, i % 2 ? 0xd8434f : ORO); }
			// La capa de pañuelos, y el rabo.
			for (let i = 0; i < 6; i++) f.en(-0.2 + i * 0.08, 0.44, 0.17, 0.2, 0, (i - 2.5) * 0.09, () => { for (let k = 0; k < 4; k++) f.caja(0, -0.12 - k * 0.19, 0, 0.1, 0.2, 0.03, (i + k) % 2 ? P(1) : NEG, 0.01); });
		});
		f.con(H.cadera, () => { f.caja(0, 0.04, 0, 0.46, 0.12, 0.33, ORO, 0.03); for (let i = 0; i < 10; i++) { const q = (i / 10) * 6.283; f.en(Math.sin(q) * 0.22, -0.02, Math.cos(q) * 0.16, 0, q, 0, () => f.en(0, 0, 0, -0.22, 0, 0, () => { f.caja(0, -0.14, 0.01, 0.13, 0.3, 0.03, i % 2 ? NEG : P(1), 0.01); f.bola(0, -0.31, 0.01, 0.035, ORO, 1, 1, 6); })); } for (let i = 0; i < 6; i++) f.en(0, 0, 0.2 + i * 0.09, 0.5 - i * 0.2, 0, 0, () => f.caja(0, -0.02 + i * 0.015, 0, 0.06, 0.06, 0.12, i % 2 ? P(1) : NEG, 0.02)); f.en(0, 0.16, 0.76, 0, 0, 0.785, () => f.tabla(0, 0, 0, 0.17, 0.17, 0.05, ORO)); });
		f.con(H.cabeza, () => {
			// La máscara: tres veces una cara, con jeta, colmillos, cuernos y corona de plumas de guacamaya.
			const y = 0.28; f.torno([[0.07, -0.05], [0.09, 0.1]], PIEL, 8); f.caja(0, y, -0.04, 0.5, 0.52, 0.4, P(1), 0.12, [0.9, 0.9]); f.caja(0, y - 0.13, -0.27, 0.4, 0.24, 0.24, P(1, 1.12), 0.08); f.caja(0, y - 0.12, -0.4, 0.33, 0.11, 0.04, NEG, 0.02);
			for (let i = 0; i < 7; i++) { f.tabla(-0.135 + i * 0.045, y - 0.085, -0.42, 0.034, 0.045, 0.02, MET); f.tabla(-0.135 + i * 0.045, y - 0.155, -0.42, 0.034, 0.04, 0.02, MET); } for (const s of [-1, 1]) { f.en(s * 0.15, y - 0.1, -0.42, 0, 0, s * -0.15, () => f.torno([[0.005, 0.2], [0.035, 0]], MET, 6)); f.caja(s * 0.07, y - 0.0, -0.41, 0.07, 0.06, 0.05, NEG, 0.02); }
			for (const s of [-1, 1]) { f.caja(s * 0.13, y + 0.11, -0.25, 0.17, 0.16, 0.05, NEG, 0.05); f.luce(1, () => f.bola(s * 0.13, y + 0.105, -0.275, 0.06, luz, 1, 0.5, 9)); f.tabla(s * 0.13, y + 0.105, -0.306, 0.02, 0.08, 0.012, NEG); f.en(s * 0.14, y + 0.22, -0.25, 0, 0, s * 0.45, () => f.caja(0, 0, 0, 0.22, 0.06, 0.1, NEG, 0.02)); f.caja(s * 0.27, y - 0.02, -0.1, 0.06, 0.2, 0.22, P(1, 0.8), 0.03);
				// Cuernos en cuatro tramos, que abren y suben.
				let x = s * 0.2, h = y + 0.24, a = 0.95; for (let i = 0; i < 5; i++) { const l = 0.17 - i * 0.012, r0 = 0.085 - i * 0.017, r1 = 0.085 - (i + 1) * 0.017, X = x, HH = h, A = a; f.en(X, HH, -0.06, 0, 0, -s * A, () => f.torno([[r0, 0], [Math.max(0.004, r1), l + 0.02]], i % 2 ? NEG : ORO, 8)); x += s * Math.sin(A) * l; h += Math.cos(A) * l; a -= 0.3; } }
			for (let i = 0; i < 9; i++) { const k = (i - 4) / 4; f.en(k * 0.2, y + 0.22, 0.06, 0.12, 0, -k * 0.75, () => { f.tabla(0, 0.24, 0, 0.09, 0.5 - Math.abs(k) * 0.1, 0.02, [0xe0383f, 0xffc23d, 0x2f8fd8][i % 3], 0.75); f.tabla(0, 0.43 - Math.abs(k) * 0.06, -0.004, 0.06, 0.14, 0.02, [0x2f8fd8, 0xe0383f, 0xffc23d][i % 3], 0.4); }); }
			for (let i = 0; i < 7; i++) f.en(-0.15 + i * 0.05, y - 0.22, -0.32, 0.25, 0, (i - 3) * 0.08, () => f.torno([[0.004, -0.2 - (i % 2) * 0.05], [0.024, 0]], NEG, 5));
		});
		// La vejiga: palo, pita y la bola que pega.
		f.con(H.arma, () => { f.tubo(0, 0, -0.55, 0.3, 0.032, 0x6b4636, 8); for (let i = 0; i < 3; i++) f.tubo(0, 0, -0.5 + i * 0.22, -0.42 + i * 0.22, 0.037, i % 2 ? 0xffc23d : 0xc8242e, 8); for (let i = 0; i < 6; i++) f.bola(0, -Math.sin((i / 5) * 3.1) * 0.07, -0.6 - i * 0.075, 0.026, 0xc9a24d, 1, 1, 6); f.bola(0, 0, -1.22, 0.24, 0xe8c8a8, 0.95, 1.15, 12); f.bola(0, 0.05, -1.0, 0.07, 0xc8242e, 1, 1, 7); });
		return f;
	}
	const flaco = c === 'apurao' || c === 'matojo', gordo = c === 'lapidao', sop = c === 'soplon';
	cuerpo(f, { ancho: flaco ? 0.8 : gordo ? 1.18 : sop ? 1.06 : 0.95, brazo: flaco ? 0.72 : gordo ? 1.2 : 0.86, pierna: flaco ? 0.78 : gordo ? 1.1 : 0.86, manga: flaco ? 0 : sop ? 1 : gordo ? 0.5 : 1, panza: sop ? 1.2 : undefined, bota: flaco ? PIEL : CUE, roto: true, mano: gordo ? 'puno' : 'garra', manoC: PIEL });
	f.con(H.torso, () => {
		if (!sop && !gordo) { // Costillas que se asoman por un roto.
			f.caja(0.09, 0.2, -0.118, 0.14, 0.2, 0.03, OSC, 0.012); for (let i = 0; i < 3; i++) f.caja(0.09, 0.14 + i * 0.06, -0.132, 0.13, 0.026, 0.02, 0xe6dcc2, 0.008); }
		if (c === 'globero') { // Chaleco de rayas, corbatín y la cartera de cobrar.
			for (const s of [-1, 1]) for (let i = 0; i < 3; i++) f.caja(s * (0.07 + i * 0.05), 0.26, -0.13 + i * 0.014, 0.045, 0.4, 0.035, i % 2 ? 0xf6ecd8 : ACE, 0.01); f.en(0, 0.44, -0.15, 0, 0, 0, () => { for (const s of [-1, 1]) f.en(s * 0.05, 0, 0, 0, 0, s * 0.2, () => f.caja(0, 0, 0, 0.09, 0.07, 0.03, MET, 0.015)); }); f.caja(0.1, 0.02, -0.16, 0.18, 0.14, 0.07, CUE, 0.02); }
		if (c === 'tamborero') { // La caja, colgada del cuello con su faja.
			for (const s of [-1, 1]) f.en(s * 0.11, 0.3, -0.13, 0.1, 0, s * 0.26, () => f.caja(0, 0, 0, 0.05, 0.42, 0.03, ACE, 0.01));
			f.en(0, 0.05, -0.34, 0.24, 0, 0, () => { f.torno([[0, -0.17], [0.23, -0.17], [0.23, 0.15], [0, 0.15]], [0xe8dcc0, 0xb8623a, 0xf2e8d4], 14); for (const h of [-0.17, 0.12]) f.torno([[0.225, h], [0.25, h + 0.005], [0.25, h + 0.045], [0.225, h + 0.05]], 0xffc23d, 14); for (let i = 0; i < 10; i++) f.en(0, 0, 0, 0, i * 0.628, 0, () => f.en(0, -0.01, 0.24, 0, 0, i % 2 ? 0.45 : -0.45, () => f.tabla(0, 0, 0, 0.018, 0.27, 0.014, 0xf2e8d4))); });
			f.caja(0, 0.44, 0.06, 0.34, 0.06, 0.2, ACE, 0.03); }
		if (c === 'tieso') { f.caja(-0.1, 0.3, -0.142, 0.09, 0.2, 0.02, P(1, 1.14), 0.01); f.en(0, 0.43, -0.14, 0, 0, 0.12, () => { f.caja(-0.045, 0, 0, 0.07, 0.05, 0.03, ACE, 0.012); f.caja(0.045, 0, 0, 0.07, 0.05, 0.03, ACE, 0.012); }); }
		if (c === 'matojo') { // Le crece la mata en la espalda.
			for (let i = 0; i < 16; i++) f.en(-0.2 + ((i * 0.618) % 1) * 0.4, 0.06 + ((i * 0.37) % 1) * 0.44, 0.13 + (i % 3) * 0.05, 0.5 - (i % 4) * 0.3, i, (i % 5) * 0.3 - 0.6, () => f.tabla(0, 0.06, 0, 0.2, 0.03, 0.12, P(i % 2 ? 1 : 3, 0.85 + (i % 3) * 0.15))); for (let i = 0; i < 7; i++) f.caja(-0.18 + i * 0.06, 0.14 + (i % 3) * 0.13, 0.22, 0.05, 0.05, 0.05, MET, 0.016); }
		if (c === 'toldero') { // Un toldo de yute con hojas de guineo, amarrado a la espalda.
			for (const s of [-1, 1]) f.en(s * 0.16, 0.7, 0.08, 0, 0, -s * 0.1, () => f.tabla(0, 0, 0, 0.05, 1.3, 0.05, 0x6b4636)); f.caja(0, 0.16, 0.16, 0.42, 0.07, 0.07, CUE, 0.02);
			f.en(0, 1.36, 0.02, 0, 0, 0, () => { f.torno([[1.42, -0.2], [1.36, -0.1], [0.75, 0.06], [0, 0.2]], [0x8f6a48, 0xc89a62, 0xd8b078], 8); f.torno([[0, 0.12], [1.36, -0.16]], 0x6b4c38, 8); for (let i = 0; i < 8; i++) f.en(0, 0.02, 0, 0, i * 0.785, 0, () => { f.en(0.76, 0.06, 0, 0, 0, -0.2, () => f.tabla(0, 0.02, 0, 1.2, 0.03, 0.4, i % 2 ? 0x4f9455 : 0x67a85c)); f.tabla(1.32, -0.3, 0, 0.04, 0.24, 0.46, i % 2 ? 0xb0413e : 0xe0b04a); }); }); }
		if (gordo) { for (const s of [-1, 1]) f.en(s * 0.12, 0.24, 0.0, 0, 0, s * 0.2, () => f.caja(0, 0, 0, 0.05, 0.5, 0.3, 0x8b8272, 0.012)); }
		if (sop) { f.caja(0, 0.42, -0.08, 0.36, 0.1, 0.2, ACE, 0.04); f.en(0.06, 0.28, -0.17, 0.1, 0, -0.15, () => f.caja(0, 0, 0, 0.08, 0.26, 0.03, ACE, 0.012)); }
	});
	f.con(H.cabeza, () => {
		f.torno([[0.05, -0.05], [0.058, 0.05]], PIEL, 8);
		if (sop) { // Cachetes inflados y boca de soplar.
			f.caja(0, y, 0, 0.3, 0.3, 0.29, PIEL, 0.1); for (const s of [-1, 1]) f.bola(s * 0.12, y - 0.05, -0.08, 0.1, P(4, 1.08), 0.95, 1, 10); f.en(0, y - 0.055, -0.15, -Math.PI / 2, 0, 0, () => f.torno([[0.028, 0], [0.05, 0.01], [0.055, 0.07], [0.03, 0.075], [0, 0.03]], [P(4, 0.8), P(4, 0.8), P(4, 0.7), OSC], 10));
			f.caja(0, y + 0.17, 0.02, 0.24, 0.1, 0.24, PELO, 0.04, [0.6, 0.6]); f.en(0, y + 0.24, 0.02, 0.2, 0, 0.3, () => f.caja(0, 0.04, 0, 0.05, 0.16, 0.05, PELO, 0.02, [0.4, 0.4]));
		} else {
			f.caja(0, y + 0.03, 0.005, flaco ? 0.25 : 0.29, 0.25, 0.28, PIEL, 0.085, [0.94, 0.94]); f.en(0, y - 0.09, -0.02, 0.14, 0, 0.06, () => { f.caja(0, -0.02, 0, flaco ? 0.18 : 0.23, 0.085, 0.22, PIEL, 0.03); for (let i = 0; i < 4; i++) f.caja(-0.052 + i * 0.035, 0.026, -0.1, 0.022, 0.03, 0.02, 0xf0e4c4, 0.005); }); f.caja(0, y - 0.06, -0.1, 0.17, 0.05, 0.07, OSC, 0.012);
			f.caja(0, y - 0.005, -0.142, 0.032, 0.045, 0.014, OSC, 0.006);
			if (gordo) { f.torno([[0.17, y + 0.09], [0.31, y + 0.1], [0.31, y + 0.125], [0.17, y + 0.14], [0.15, y + 0.24], [0, y + 0.25]], 0xc2a468, 12); f.torno([[0.173, y + 0.14], [0.178, y + 0.145], [0.17, y + 0.175]], ACE, 12); }
			else if (c === 'globero') { f.torno([[0.13, y + 0.13], [0.27, y + 0.135], [0.27, y + 0.16], [0.16, y + 0.165], [0.155, y + 0.27], [0, y + 0.275]], PELO, 14); f.torno([[0.158, y + 0.168], [0.167, y + 0.17], [0.165, y + 0.215], [0.156, y + 0.22]], ACE, 14); for (const s of [-1, 1]) f.caja(s * 0.075, y - 0.02, -0.15, 0.05, 0.035, 0.012, 0xff7a9a, 0.006); f.bola(0, y + 0.005, -0.165, 0.035, 0xe0383f, 1, 1, 7); }
			else if (c === 'tamborero') { f.en(0, y + 0.12, 0, -0.06, 0, 0.05, () => { f.torno([[0.15, 0], [0.36, 0.05], [0.38, 0.1], [0.34, 0.09], [0.17, 0.04], [0.15, 0.17], [0, 0.18]], [PELO, P(6, 0.8), P(6, 1.05), PELO, PELO, PELO], 14); f.torno([[0.172, 0.045], [0.18, 0.05], [0.17, 0.1], [0.162, 0.105]], 0x1c1620, 14); f.torno([[0.3, 0.083], [0.33, 0.092], [0.33, 0.098], [0.3, 0.09]], 0x1c1620, 14); }); }
			else if (flaco) { for (let i = 0; i < 6; i++) f.en(-0.09 + i * 0.036, y + 0.15, 0.02 + (i % 3) * 0.04, -0.5, 0, (i - 2.5) * 0.18, () => f.caja(0, 0.05, 0, 0.035, 0.12, 0.05, PELO, 0.012, [0.4, 0.6])); }
			else { f.caja(-0.02, y + 0.13, 0.03, 0.27, 0.09, 0.25, PELO, 0.035, [0.86, 0.86]); f.caja(0.1, y + 0.09, -0.1, 0.09, 0.07, 0.08, PELO, 0.02); f.caja(0.075, y + 0.12, -0.125, 0.09, 0.07, 0.03, 0xd58aa0, 0.02); }
		}
		for (const s of [-1, 1]) { const k = c === 'tieso' && s > 0 ? 1.3 : 1; f.caja(s * 0.064, y + 0.045, -0.136, 0.078 * k, 0.074 * k, 0.02, OSC, 0.02); f.luce(1, () => f.caja(s * 0.064, y + 0.042, -0.149, 0.04 * k, 0.04 * k, 0.012, luz, 0.01)); }
	});
	// Los bolillos del Tamborero.
	if (c === 'tamborero') for (const h of [H.manoI, H.manoD]) f.con(h, () => f.en(0, -LARGO.antebrazo - 0.05, -0.04, -1.2, 0, 0, () => { f.torno([[0.014, 0.08], [0.014, -0.26]], 0x9a6a4c, 6); f.bola(0, -0.28, 0, 0.034, 0xf2e8d4, 1, 1, 6); }));
	return f;
}

/** Armas: el puño queda en el origen y la punta va hacia -Z. */
export function mazo(): Forma {
	const f = new Forma(); f.hueso = H.arma;
	f.tubo(0, 0, -0.86, 0.34, 0.032, 0x6b4636, 9, 0.028); f.tubo(0, 0, -0.1, 0.14, 0.038, 0x2f2838, 9); f.tubo(0, 0, 0.3, 0.38, 0.045, 0xc79a48, 9);
	f.caja(0, 0, -0.86, 0.2, 0.44, 0.23, 0x737b92, 0.035); for (const s of [-1, 1]) { f.caja(0, s * 0.245, -0.86, 0.25, 0.1, 0.28, 0x98a1b8, 0.03); f.caja(0, s * 0.17, -0.86, 0.222, 0.03, 0.25, 0xd3a650, 0.01); }
	f.luce(0.55, () => { for (const s of [-1, 1]) { f.caja(s * 0.102, 0, -0.86, 0.012, 0.2, 0.05, 0xd77bff, 0.004); f.caja(s * 0.102, 0, -0.86, 0.012, 0.05, 0.14, 0xd77bff, 0.004); } });
	return f;
}
export function clavadora(): Forma {
	const f = new Forma(); f.hueso = H.arma;
	f.caja(0, 0.045, -0.14, 0.085, 0.1, 0.4, 0xf0a32c, 0.025); f.caja(0, 0.1, -0.1, 0.05, 0.03, 0.3, 0x2f2a3a, 0.01); f.caja(0, -0.05, 0.0, 0.05, 0.14, 0.065, 0x2f2a3a, 0.018); f.caja(0, 0.045, 0.08, 0.075, 0.085, 0.07, 0x4a4458, 0.02);
	f.en(0, -0.1, -0.2, 0.32, 0, 0, () => { f.caja(0, 0, 0, 0.052, 0.27, 0.09, 0x59617a, 0.014); for (let i = 0; i < 5; i++) f.caja(0.028, -0.09 + i * 0.045, 0, 0.008, 0.014, 0.07, 0xe8d28a, 0.002); });
	f.tubo(0, 0.05, -0.52, -0.33, 0.03, 0x596078, 10); f.tubo(0, 0.05, -0.56, -0.5, 0.042, 0x343044, 10, 0.036, 0.018); f.luce(0.9, () => { for (let i = 0; i < 3; i++) f.tubo(0, 0.05, -0.36 - i * 0.05, -0.34 - i * 0.05, 0.04, 0x6fe8ff, 10); });
	return f;
}
const con = (h: (f: Forma) => void) => () => { const f = new Forma(); f.hueso = H.arma; h(f); return f; };
const machete = con((f) => {
	f.tubo(0, 0, -0.09, 0.1, 0.034, 0x3a2a2c, 9); f.caja(0, 0, 0.12, 0.05, 0.09, 0.05, 0x6b4636, 0.015); f.caja(0, 0, -0.12, 0.07, 0.12, 0.03, 0xc79a48, 0.01);
	f.caja(0, 0.005, -0.42, 0.026, 0.1, 0.6, 0x9aa3ba, 0.008); f.caja(0, -0.052, -0.45, 0.012, 0.03, 0.62, 0xe9eef8, 0.004); f.en(0, -0.02, -0.76, 0.35, 0, 0, () => f.caja(0, 0.02, 0, 0.025, 0.14, 0.18, 0x9aa3ba, 0.01, [1, 0.7]));
	f.luce(0.5, () => { for (let i = 0; i < 3; i++) f.caja(0, 0.02, -0.26 - i * 0.14, 0.03, 0.026, 0.05, 0xd77bff, 0.004); });
});
const pison = con((f) => {
	f.tubo(0, 0, -0.95, 0.42, 0.036, 0x6b4636, 9, 0.032); f.tubo(0, 0, -0.1, 0.14, 0.042, 0x2f2838, 9); for (const z of [-0.55, 0.3]) f.tubo(0, 0, z - 0.03, z + 0.03, 0.05, 0xc79a48, 9);
	f.caja(0, 0, -1.0, 0.34, 0.6, 0.36, 0x6c6480, 0.05); for (const s of [-1, 1]) { f.caja(0, s * 0.31, -1.0, 0.4, 0.09, 0.42, 0x8d86a4, 0.03); f.caja(0, s * 0.13, -1.0, 0.36, 0.045, 0.38, 0x4a4258, 0.01); }
	f.luce(0.7, () => { for (const s of [-1, 1]) f.caja(s * 0.176, 0, -1.0, 0.012, 0.16, 0.16, 0xff9a3d, 0.02); });
});
const grapadora = con((f) => {
	f.caja(0, 0.05, -0.2, 0.13, 0.14, 0.52, 0xc9434a, 0.03); f.caja(0, 0.13, -0.18, 0.09, 0.05, 0.44, 0x8e2f3a, 0.015); f.caja(0, -0.05, 0.02, 0.052, 0.15, 0.07, 0x2f2a3a, 0.018); f.caja(0, 0.045, 0.12, 0.08, 0.1, 0.12, 0x6b4636, 0.03);
	f.caja(0, -0.05, -0.26, 0.09, 0.07, 0.26, 0x59617a, 0.014); f.caja(0, 0.05, -0.47, 0.17, 0.17, 0.06, 0x343044, 0.02); for (const [x, y] of [[-0.045, 0.09], [0.045, 0.09], [-0.045, 0.01], [0.045, 0.01]]) f.tubo(x, y, -0.53, -0.45, 0.03, 0x8f97ac, 8, 0.03, 0.02);
	f.luce(0.7, () => { for (let i = 0; i < 4; i++) f.caja(0.067, 0.06, -0.05 - i * 0.07, 0.008, 0.05, 0.03, 0xffd35c, 0.003); });
});
const bujia = con((f) => {
	f.caja(0, 0.045, -0.1, 0.075, 0.1, 0.42, 0x4a4458, 0.022); f.caja(0, -0.05, 0.02, 0.05, 0.14, 0.065, 0x2f2a3a, 0.018); f.caja(0, 0.03, 0.2, 0.06, 0.12, 0.22, 0xf0a32c, 0.03, [1, 0.8]); f.tubo(0, 0.05, -0.85, -0.3, 0.02, 0x8f97ac, 8);
	for (let i = 0; i < 4; i++) f.tubo(0, 0.05, -0.42 - i * 0.09, -0.38 - i * 0.09, 0.055 - i * 0.005, 0xe9e2f4, 10); f.luce(1, () => { for (let i = 0; i < 3; i++) f.tubo(0, 0.05, -0.46 - i * 0.09, -0.43 - i * 0.09, 0.036, 0x6fe8ff, 8); f.bola(0, 0.05, -0.88, 0.035, 0xbff6ff, 1, 1, 8); }); f.tubo(0, 0.13, -0.22, -0.02, 0.026, 0x343044, 9); f.luce(1, () => f.tubo(0, 0.13, -0.232, -0.22, 0.02, 0xff5a6a, 9));
});
const honda = con((f) => {
	f.tubo(0, 0, -0.1, 0.12, 0.03, 0x5a3b34, 8); f.tubo(0, 0, -0.18, -0.1, 0.022, 0xd8486a, 8);
	for (const s of [-1, 1]) f.en(s * 0.02, 0, -0.18, 0, s * 0.1, 0, () => f.tubo(0, 0, -0.42, 0, 0.011, 0xd8c9a0, 6)); f.caja(0, -0.01, -0.6, 0.14, 0.03, 0.1, 0x6e432f, 0.012);
	f.luce(0.75, () => f.en(0, 0.05, -0.6, 0, 0, 0, () => f.torno([[0, -0.05], [0.055, -0.045], [0.062, 0.01], [0.024, 0.05], [0.024, 0.085], [0, 0.085]], 0x8bf0a8, 9)));
});
const cerbatana = con((f) => {
	f.tubo(0, 0.02, -0.82, 0.16, 0.024, 0xb98a5e, 9, 0.024, 0.014); for (const z of [-0.78, -0.5, -0.2, 0.1]) f.tubo(0, 0.02, z - 0.025, z + 0.025, 0.031, z === -0.5 ? 0xd8486a : 0x7a5140, 9);
	for (let i = 0; i < 3; i++) f.en(0.02 - i * 0.02, -0.02, -0.5, 0.5, 0, (i - 1) * 0.5, () => f.tabla(0, -0.08, 0, 0.03, 0.16, 0.01, [0x6fe08a, 0xffd35c, 0xd77bff][i]));
});
const sahumerio = con((f) => {
	f.tubo(0, 0, -0.32, 0.26, 0.028, 0x5a3b34, 9); f.tubo(0, 0, -0.36, -0.3, 0.038, 0xd3a650, 9); f.tubo(0, 0, 0.24, 0.29, 0.038, 0xd3a650, 9); for (let i = 0; i < 4; i++) f.caja(0, (i % 2) * 0.012, -0.4 - i * 0.055, 0.028, 0.02, 0.045, 0xd3a650, 0.008);
	f.en(0, 0, -0.76, -Math.PI / 2, 0, 0, () => { f.torno([[0, -0.15], [0.08, -0.14], [0.15, -0.05], [0.16, 0.02], [0.13, 0.08], [0.07, 0.14], [0.03, 0.17], [0, 0.17]], [0xb98a3e, 0xd3a650, 0xd3a650, 0xb98a3e, 0xd3a650, 0xd3a650, 0xe8c46a, 0xe8c46a], 12); f.luce(1, () => { for (let i = 0; i < 6; i++) f.en(0, 0.02, 0, 0, i * 1.047, 0, () => f.caja(0, 0, 0.152, 0.05, 0.05, 0.03, 0x8bf0a8, 0.008)); }); });
});
const arpon = con((f) => {
	f.caja(0, 0.035, -0.16, 0.07, 0.085, 0.62, 0x8a5a38, 0.022); f.caja(0, -0.05, 0.03, 0.05, 0.14, 0.065, 0x2f2a3a, 0.018); f.caja(0, 0.03, 0.2, 0.065, 0.12, 0.16, 0x6b4636, 0.026, [1, 0.8]); f.tubo(0, 0.09, -0.98, 0.1, 0.014, 0xb8c2cc, 8);
	f.en(0, 0.09, -1.02, -Math.PI / 2, 0, 0, () => f.torno([[0.03, -0.05], [0.026, -0.02], [0.012, 0.05], [0, 0.11]], 0xe6edf6, 6)); for (const s of [-1, 1]) f.en(0, 0.09, -0.98, 0, s * 0.5, 0, () => f.caja(0, 0, 0.05, 0.014, 0.02, 0.12, 0xe6edf6, 0.004));
	// El carrete con el cabo.
	f.en(0, -0.045, -0.3, 0, 0, Math.PI / 2, () => { f.torno([[0.07, -0.045], [0.075, -0.035], [0.05, -0.03], [0.055, 0], [0.05, 0.03], [0.075, 0.035], [0.07, 0.045]], [0x2f2a3a, 0x2f2a3a, 0xe9dcb4, 0xe9dcb4, 0xe9dcb4, 0x2f2a3a, 0x2f2a3a], 10); }); for (const z of [-0.44, -0.12]) f.caja(0, 0.04, z, 0.082, 0.1, 0.03, 0xe8643a, 0.01); f.luce(0.6, () => f.bola(0, 0.09, -0.9, 0.022, 0x7fe9ff, 1, 1, 6));
});
const remo = con((f) => {
	f.tubo(0, 0, -0.78, 0.55, 0.03, 0xa9744a, 9, 0.027); f.tubo(0, 0, 0.5, 0.58, 0.042, 0xe8643a, 9); f.tubo(0, 0, -0.12, 0.16, 0.037, 0x5f5240, 9);
	f.caja(0, 0, -0.98, 0.05, 0.25, 0.5, 0xc48a58, 0.022, [1, 1]); f.caja(0, 0, -1.2, 0.056, 0.255, 0.1, 0xe8643a, 0.02); f.caja(0, 0, -0.98, 0.066, 0.03, 0.44, 0x8a5a38, 0.01); f.luce(0.5, () => { for (const s of [-1, 1]) f.caja(0, s * 0.07, -0.98, 0.058, 0.02, 0.2, 0x7fe9ff, 0.004); });
});
const atarraya = con((f) => {
	f.tubo(0, 0, -0.34, 0.08, 0.018, 0xe9dcb4, 7); f.bola(0, 0, 0.06, 0.04, 0xe8643a, 1, 1, 8);
	f.en(0, 0, -0.34, Math.PI / 2, 0, 0, () => { f.torno([[0.02, 0.02], [0.07, -0.06], [0.12, -0.2], [0.17, -0.36]], [0xe9dcb4, 0xd8caa0, 0xc9b98c, 0xb8a878], 9); for (let i = 0; i < 9; i++) { const a = i * 0.698; f.bola(Math.cos(a) * 0.17, -0.37, Math.sin(a) * 0.17, 0.03, i % 3 ? 0x8f97ac : 0xe8643a, 1, 1, 6); f.en(0, 0, 0, 0, a, 0, () => f.en(0.1, -0.18, 0, 0, 0, 0.42, () => f.caja(0, 0, 0, 0.012, 0.36, 0.012, 0x7b6d4e, 0.003))); } });
});
const hacha = con((f) => {
	f.tubo(0, 0, -0.96, 0.4, 0.031, 0xc08a4e, 9, 0.028); f.tubo(0, 0, -0.1, 0.16, 0.037, 0x2f2838, 9); f.tubo(0, 0, 0.36, 0.42, 0.042, 0xcf3a34, 9); f.caja(0, 0, -0.86, 0.085, 0.13, 0.17, 0x9aa3ba, 0.02);
	// Hoja hacia abajo y pico hacia arriba, como las de verdad.
	f.caja(0, -0.13, -0.87, 0.05, 0.18, 0.2, 0xcf3a34, 0.014, [0.9, 0.8]); f.caja(0, -0.235, -0.87, 0.03, 0.08, 0.34, 0xaab4c8, 0.01); f.caja(0, -0.285, -0.87, 0.012, 0.04, 0.38, 0xf0f5fc, 0.004); f.en(0, 0.15, -0.87, 0.18, 0, 0, () => f.caja(0, 0.02, 0, 0.045, 0.24, 0.07, 0xaab4c8, 0.01, [0.4, 0.3])); f.luce(0.6, () => { for (const s of [-1, 1]) f.caja(s * 0.027, -0.14, -0.87, 0.006, 0.05, 0.1, 0xe6ff7a, 0.003); });
});
const manguera = con((f) => {
	f.tubo(0, 0.04, -0.2, 0.14, 0.05, 0x4a4458, 10); f.tubo(0, 0.04, -0.52, -0.2, 0.05, 0xd3a650, 12, 0.03); f.tubo(0, 0.04, -0.58, -0.5, 0.046, 0xcf3a34, 12, 0.05, 0.026); f.tubo(0, 0.04, -0.24, -0.18, 0.064, 0xcf3a34, 12); f.caja(0, -0.06, -0.02, 0.046, 0.15, 0.06, 0x2f2a3a, 0.016); f.caja(0, 0.11, -0.1, 0.03, 0.05, 0.14, 0xd3a650, 0.01); f.luce(0.7, () => f.tubo(0, 0.04, -0.3, -0.27, 0.052, 0x7fe9ff, 12));
	// La manguera cuelga y da la vuelta por detrás.
	for (let i = 0; i < 7; i++) { const a = i * 0.36; f.en(0.01 * i, 0.04 - Math.sin(a) * 0.16, 0.16 + i * 0.05, a * 0.8 - 0.3, 0, 0, () => f.tubo(0, 0, -0.045, 0.045, 0.042, i % 2 ? 0xe9dcb4 : 0xd8caa0, 8)); }
});
const extintor = con((f) => {
	f.en(0, -0.12, 0.0, -0.5, 0, 0, () => { f.torno([[0, -0.3], [0.085, -0.29], [0.095, -0.25], [0.095, 0.1], [0.07, 0.17], [0.03, 0.2], [0.03, 0.25], [0, 0.25]], 0xcf3a34, 12); f.torno([[0.097, -0.12], [0.099, -0.11], [0.099, 0.01], [0.097, 0.02]], 0xf3e6c8, 12); f.torno([[0.097, -0.29], [0.1, -0.28], [0.1, -0.25], [0.097, -0.24]], 0x2f2838, 12); });
	f.caja(0, 0.13, -0.09, 0.05, 0.04, 0.2, 0x2f2838, 0.012); f.caja(0, 0.18, -0.06, 0.04, 0.025, 0.2, 0x8f97ac, 0.01); f.tubo(0, 0.1, -0.34, -0.12, 0.022, 0x2f2838, 8); f.tubo(0, 0.1, -0.6, -0.32, 0.075, 0x2f2838, 12, 0.03, 0.05); f.luce(0.8, () => { f.tubo(0, 0.1, -0.605, -0.585, 0.06, 0xbff2ff, 12); f.bola(0.05, 0.14, -0.02, 0.022, 0xbff2ff, 0.7, 1, 6); });
});
const sarten = con((f) => {
	f.tubo(0, 0, -0.34, 0.24, 0.026, 0x2f2838, 9, 0.03); f.tubo(0, 0, -0.1, 0.12, 0.034, 0x6e432f, 9); f.tubo(0, 0, 0.23, 0.27, 0.036, 0xe0483f, 9); f.tubo(0, 0, -0.42, -0.32, 0.032, 0x8f97ac, 8);
	f.en(0, 0, -0.66, 0, 0, Math.PI / 2, () => { f.torno([[0, -0.035], [0.2, -0.035], [0.25, 0.03], [0.262, 0.045], [0.245, 0.05], [0.2, -0.005], [0, -0.005]], [0x2c2836, 0x3a3546, 0x4d475c, 0x9aa3ba, 0x9aa3ba, 0x4d475c, 0x57506a], 18); f.luce(0.6, () => { for (let i = 0; i < 6; i++) f.en(0, -0.002, 0, 0, i * 1.047, 0, () => f.caja(0.13, 0, 0, 0.07, 0.008, 0.02, 0xffa24a, 0.003)); }); });
});
const cuchillos = con((f) => {
	const hoja = (x: number, a: number, k: number) => f.en(x, 0, 0, 0, a, 0, () => { f.caja(0, 0, 0.01, 0.034 * k, 0.045, 0.18, 0x3a2a2c, 0.012); for (const z of [-0.03, 0.05]) f.caja(0, 0, z, 0.037 * k, 0.016, 0.016, 0xc79a48, 0.004); f.caja(0, 0.005, -0.1, 0.03, 0.06, 0.03, 0x9aa3ba, 0.008); f.caja(0, 0.004, -0.26, 0.014, 0.085, 0.3, 0xaab4c8, 0.005, [1, 1]); f.caja(0, -0.04, -0.25, 0.006, 0.02, 0.29, 0xf2f6fd, 0.003); f.en(0, 0.0, -0.43, 0.5, 0, 0, () => f.caja(0, 0, 0, 0.012, 0.055, 0.07, 0xaab4c8, 0.004)); });
	hoja(0, 0, 1); hoja(0.035, -0.34, 0.8); hoja(-0.035, 0.34, 0.8); f.luce(0.6, () => f.caja(0, 0.02, -0.24, 0.016, 0.014, 0.16, 0xffa24a, 0.003));
});
const paila = con((f) => {
	f.en(0, -0.08, -0.34, 0, 0, 0, () => { f.torno([[0, -0.15], [0.13, -0.13], [0.21, -0.04], [0.235, 0.05], [0.25, 0.06], [0.235, 0.07], [0.2, 0.03]], [0x3a3546, 0x4d475c, 0x4d475c, 0x8f97ac, 0x9aa3ba, 0x9aa3ba, 0x4d475c], 16); f.luce(0.9, () => { f.torno([[0.21, 0.03], [0.1, 0.045], [0, 0.04]], 0xffa62e, 14); for (const [x, z] of [[0.08, 0.05], [-0.09, 0.02], [0.01, -0.1]]) f.bola(x, 0.045, z, 0.03, 0xffd98a, 0.8, 1, 6); }); for (const s of [-1, 1]) f.caja(s * 0.26, 0.05, 0, 0.06, 0.03, 0.12, 0x8f97ac, 0.012); });
	f.en(0, -0.02, -0.06, 0.25, 0, 0, () => f.caja(0, 0, 0, 0.05, 0.045, 0.22, 0x6e432f, 0.014));
});
/** Un plato servido, humeante: la Carnada. */
export function plato(): Forma {
	const f = new Forma(); f.torno([[0, 0], [0.24, 0.0], [0.42, 0.07], [0.44, 0.09], [0.4, 0.09], [0.25, 0.04], [0, 0.04]], 0xf3ede0, 16); f.torno([[0.405, 0.075], [0.425, 0.088], [0.4, 0.092]], 0xe0483f, 16);
	f.en(0.02, 0.17, 0, 0, 0.5, 0.1, () => { f.bola(0, 0, 0, 0.17, 0xc8763a, 0.75, 1.25, 10); for (const s of [-1, 1]) f.en(s * 0.13, 0.0, 0.12, 0.9, s * 0.4, 0, () => { f.bola(0, 0.02, 0, 0.085, 0xb9652e, 1.3, 1, 8); f.tabla(0, 0.14, 0, 0.03, 0.12, 0.03, 0xf3ede0); }); }); for (let i = 0; i < 7; i++) f.en(0, 0.08, 0, 0, i * 0.9 + 0.3, 0, () => f.bola(0.25, 0, 0, 0.045, i % 3 ? 0xf0c04a : 0x67a85c, 0.8, 1, 6)); return f;
}
/** Una red abierta de un metro de radio: sirve para la que vuela y, chica, para la que amarra. */
export function malla(): Forma {
	const f = new Forma(), C = 0xe9dcb4, pt = (i: number, k: number) => { const a = (i / 10) * 6.2832, r = Math.sin((k / 4) * 1.5) , h = Math.cos((k / 4) * 1.5); return [Math.cos(a) * r, h, Math.sin(a) * r]; };
	const hilo = (a: number[], b: number[]) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), h = Math.hypot(d[0], d[2]); f.en((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(h, d[1]), Math.atan2(d[0], d[2]), 0, () => f.tabla(0, 0, 0, 0.028, l, 0.028, C)); };
	for (let i = 0; i < 10; i++) for (let k = 1; k <= 4; k++) { const q = pt(i, k); hilo(q, pt(i + 1, k)); hilo(q, pt(i + (k % 2 ? 0 : 1), k - 1)); }
	for (let i = 0; i < 10; i++) { const q = pt(i + 0.5, 4); f.bola(q[0], q[1] - 0.02, q[2], 0.06, i % 3 ? 0x8f97ac : 0xe8643a, 1, 1, 6); }
	return f;
}
/** La Ola: cresta que se dobla hacia -Z. Mide un metro a cada lado, y se estira. */
export function ola(): Forma {
	const f = new Forma(), perfil: [number, number, number, number][] = [[0.75, 0.1, 0.5, 0.2], [0.42, 0.32, 0.55, 0.5], [0.12, 0.66, 0.42, 0.75], [-0.14, 1.02, 0.36, 0.55], [-0.4, 1.2, 0.36, 0.26]];
	for (let i = -3; i <= 3; i++) { const x = i * 0.29, k = 1 - Math.abs(i) * 0.1 + (i % 2) * 0.04; f.luce(0.25, () => { for (const [n, [z, h, w, a]] of perfil.entries()) f.caja(x, h * k, z + Math.abs(i) * 0.05, 0.31, a, w, [0x1f5f9e, 0x2b7cc0, 0x3b9bd8, 0x5cc0ec, 0x9fe6ff][n], 0.06); }); f.luce(0.55, () => { f.bola(x, 1.27 * k, -0.55 + Math.abs(i) * 0.05, 0.13, 0xf2fdff, 0.9, 1, 7); f.bola(x + 0.13, 1.12 * k, -0.66 + Math.abs(i) * 0.05, 0.09, 0xf2fdff, 0.9, 1, 6); f.bola(x + 0.08, 0.08, -0.42, 0.12, 0xd8f6ff, 0.7, 1, 6); }); }
	return f;
}
/** El molde de cada arma. */
export const MOLDES: Record<ClaveArma, () => Forma> = { mazo, machete, pison, clavadora, grapadora, bujia, honda, cerbatana, sahumerio, arpon, remo, atarraya, hacha, manguera, extintor, sarten, cuchillos, paila };
export function frasco(): Forma { const f = new Forma(); f.luce(0.8, () => f.torno([[0, -0.1], [0.09, -0.09], [0.1, 0.01], [0.04, 0.08], [0.04, 0.13], [0, 0.13]], 0x8bf0a8, 9)); f.caja(0, 0.15, 0, 0.07, 0.05, 0.07, 0x7a5140, 0.014); return f; }
export function pala(): Forma {
	const f = new Forma(); f.hueso = H.arma;
	f.tubo(0, 0, -0.95, 0.5, 0.026, 0x6b4636, 8); f.tabla(0, 0, 0.52, 0.2, 0.035, 0.04, 0x4a3a38); f.caja(0, 0, -1.12, 0.3, 0.05, 0.42, 0x8f97ac, 0.02, [1, 1]); f.caja(0, 0.0, -1.34, 0.2, 0.045, 0.14, 0xc3cad8, 0.02); f.caja(0, 0.03, -1.0, 0.06, 0.04, 0.24, 0x6e7488, 0.012); f.caja(0.06, 0.03, -1.2, 0.1, 0.012, 0.14, 0x6a4a50, 0.004);
	return f;
}
/** El ancla del Capitán, con su pedazo de cadena. */
export function ancla(): Forma {
	const f = new Forma(), C = 0x56607a, O = 0x8a5a4c; f.hueso = H.arma;
	f.tubo(0, 0, -1.25, 0.34, 0.05, C, 8); f.tabla(0, 0, 0.16, 0.52, 0.07, 0.07, 0x6b4636); f.en(0, 0, 0.42, 0, 0, 0, () => f.torno([[0.05, -0.03], [0.1, -0.03], [0.1, 0.03], [0.05, 0.03]], 0x8f97ac, 10));
	for (const s of [-1, 1]) { f.en(s * 0.17, 0, -1.22, 0, s * 0.95, 0, () => f.caja(0, 0, 0, 0.1, 0.1, 0.42, C, 0.03)); f.en(s * 0.38, 0, -1.02, 0, s * 0.32, 0, () => { f.caja(0, 0, 0, 0.1, 0.1, 0.3, C, 0.03); f.caja(0, 0, 0.17, 0.2, 0.12, 0.2, 0x7c86a0, 0.02, [1, 1]); }); }
	f.caja(0, 0, -1.32, 0.15, 0.13, 0.18, 0x7c86a0, 0.03); for (const [x, z] of [[0.03, -0.5], [-0.04, -0.85], [0.2, -1.1]]) f.caja(x, 0.045, z, 0.06, 0.03, 0.1, O, 0.01); for (let i = 0; i < 4; i++) f.en(0.02, -0.04 - i * 0.075, 0.5 + i * 0.05, i % 2 ? 1.2 : 0, 0, 0.3, () => f.caja(0, 0, 0, 0.055, 0.1, 0.03, 0x8f97ac, 0.012)); f.tabla(0.05, -0.12, -0.7, 0.02, 0.3, 0.05, 0x3f7f5c);
	return f;
}
/** La mata en que se convierte el Matojo: igual a las otras, menos por los ojos. */
export function matojo(): Forma { const f = new Forma(); mata(f, 0, 0, new Azar(5), 1.55, 1.2); f.luce(1, () => { for (const s of [-1, 1]) f.tabla(s * 0.1, 0.74, -0.585, 0.06, 0.035, 0.03, 0xff8a3c); }); return f; }
export function escudo(): Forma { const f = new Forma(); f.con(H.extra, () => f.en(0, -0.62, 0, 0, 0, 0, () => { f.caja(0, 0.62, 0, 0.8, 0.95, 0.15, 0x8e88a6, 0.04); f.en(0, 1.08, 0, Math.PI / 2, 0, 0, () => f.torno([[0, -0.075], [0.4, -0.075], [0.4, 0.075], [0, 0.075]], 0x8e88a6, 14)); f.caja(0, 0.9, -0.08, 0.13, 0.44, 0.03, 0x5c5674, 0.01); f.caja(0, 0.98, -0.08, 0.36, 0.12, 0.03, 0x5c5674, 0.01); f.tabla(0, 0.5, -0.08, 0.46, 0.04, 0.02, 0x5c5674); f.tabla(0, 0.41, -0.08, 0.34, 0.04, 0.02, 0x5c5674); for (const [a, b] of [[-0.3, 0.3], [0.28, 0.26], [0.33, 1.0]]) f.caja(a, b, -0.07, 0.12, 0.09, 0.04, 0x6f9a70, 0.02); })); return f; }
export function herradura(): Forma { const f = new Forma(); for (let i = 0; i < 11; i++) { const a = 0.5 + (i / 10) * 5.28; f.en(Math.sin(a) * 0.15, 0, -Math.cos(a) * 0.18, 0, -a, 0, () => f.caja(0, 0, 0, 0.1, 0.05, 0.06, 0xc3cad8, 0.012)); } f.luce(0.5, () => f.caja(0, 0, 0.17, 0.05, 0.05, 0.05, 0xffb347, 0.01)); return f; }
export function piedra(): Forma { const f = new Forma(); lapida(f, 0, 0, 0, 0); return f; }
