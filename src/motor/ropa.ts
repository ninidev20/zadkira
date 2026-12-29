// Lo que se ve de la ropa: el uniforme con otros colores y lo que va en la espalda (la espalda es +Z).
import type { Genero, Oficio } from '../nucleo/datos';
import { TRAJES, type ClaveEspalda, type ClaveTraje } from '../nucleo/ropa';
import { Forma, P } from './forma';
import { H, PALETAS } from './figuras';

const hechas = new Map<string, Float32Array>(), rgb = (n: number) => [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
/** Los colores de una clase con un traje puesto. La piel, el pelo y el casco son los suyos. */
export function paletaDe(o: Oficio, g: Genero, t: ClaveTraje | '' = ''): Float32Array {
	const suya = PALETAS[o][g]; if (!t) return suya; const k = o + g + t; let p = hechas.get(k); if (p) return p;
	const [cam, pan, ace, , met] = TRAJES[t].tela, cue = TRAJES[t].tela[3]; p = suya.slice(); for (const [i, c] of [[1, cam], [2, pan], [3, ace], [5, cue], [7, met]]) p.set(rgb(c), i * 3); hechas.set(k, p); return p;
}
const ORO = 0xe0b75c, HILO = [0xd8434f, 0xffc23d, 0x2aa7a0, 0x5a34b8];
const FORMAS: Record<ClaveEspalda, (f: Forma) => void> = {
	// La bolsa tejida, cruzada, con sus franjas.
	chacara: (f) => { f.en(0.04, 0.08, 0.2, 0.12, 0, 0, () => { for (let i = 0; i < 6; i++) f.caja(0, 0.12 - i * 0.055, 0, 0.27 - Math.abs(i - 2.5) * 0.022, 0.056, 0.13 - Math.abs(i - 3) * 0.012, i % 2 ? 0xead9b0 : HILO[(i / 2) % 4], 0.016); for (let i = 0; i < 5; i++) f.tabla(-0.1 + i * 0.05, -0.23, 0, 0.012, 0.09, 0.012, HILO[i % 4]); }); f.en(0, 0.3, 0.02, 0, 0, 0.72, () => { f.tabla(0, 0, 0.145, 0.5, 0.035, 0.014, 0xead9b0); f.tabla(0, 0, -0.165, 0.5, 0.035, 0.014, 0xead9b0); }); },
	capa: (f) => { for (let i = 0; i < 5; i++) f.en(0, 0.44 - i * 0.17, 0.16 + i * 0.035, 0.2, 0, 0, () => f.caja(0, -0.085, 0, 0.42 + i * 0.045, 0.19, 0.022, P(1, 0.78 + (i % 2) * 0.05), 0.008)); f.torno([[0.13, 0.44], [0.17, 0.46], [0.15, 0.5], [0.12, 0.5]], P(3), 12); f.caja(0, 0.42, -0.16, 0.07, 0.07, 0.02, P(7), 0.01); },
	globos: (f) => { for (const [i, [x, y, z]] of ([[-0.2, 1.02, 0.3], [0.16, 1.2, 0.26], [0.02, 0.86, 0.46]] as const).entries()) { const c = [0xff5d73, 0xffc23d, 0x5aa8ff][i]; f.en(x, y, z, 0.1, 0, -x * 0.6, () => { f.luce(0.2, () => f.torno([[0.02, 0], [0.08, 0.05], [0.15, 0.17], [0.155, 0.26], [0.12, 0.35], [0, 0.39]], c, 10, true)); f.tabla(-0.07, 0.27, 0.13, 0.03, 0.07, 0.012, 0xffffff); }); const l = Math.hypot(x, y - 0.2, z - 0.17); f.en(x / 2, (y + 0.2) / 2, (z + 0.17) / 2, Math.atan2(z - 0.17, y - 0.2), 0, -Math.atan2(x, y - 0.2), () => f.tabla(0, 0, 0, 0.01, l, 0.01, 0xe8dcf0)); } f.caja(0, 0.2, 0.17, 0.08, 0.05, 0.04, P(5), 0.01); },
	flores: (f) => { f.en(0, 0.28, 0.21, 0, 0, 0.55, () => { f.tubo(0, 0, -0.01, 0.05, 0.05, 0x3f7a4a, 7); for (let i = 0; i < 6; i++) f.en(0, 0, 0, 0, 0, (i - 2.5) * 0.24, () => { f.tabla(0, 0.17, 0, 0.014, 0.34, 0.014, 0x3f7a4a); f.bola(0, 0.36 + (i % 2) * 0.05, 0.01, 0.062, [0xff9d2e, 0xe0348b, 0xffd76a][i % 3], 0.8, 1, 7); f.bola(0, 0.36 + (i % 2) * 0.05, 0.05, 0.026, 0xfff0c0, 1, 1, 6); }); f.tabla(0, -0.12, 0, 0.06, 0.24, 0.03, 0x3f7a4a); f.caja(0, 0, 0.01, 0.13, 0.06, 0.09, P(3), 0.012); }); },
	tambor: (f) => { f.en(0, 0.22, 0.27, 0, 0, 0.35, () => { f.torno([[0, -0.17], [0.13, -0.17], [0.15, 0], [0.13, 0.17], [0, 0.17]], [0xe8dcc0, 0xb8623a, 0xb8623a, 0xf2e8d4], 12); for (const y of [-0.15, 0.15]) f.torno([[0.137, y - 0.015], [0.147, y], [0.137, y + 0.015]], ORO, 12); for (let i = 0; i < 8; i++) { const a = i * 0.785; f.en(Math.cos(a) * 0.146, 0, Math.sin(a) * 0.146, 0, -a, 0, () => f.en(0, 0, 0, i % 2 ? 0.3 : -0.3, 0, 0, () => f.tabla(0, 0, 0, 0.01, 0.29, 0.012, 0xf6ecd8))); } }); f.en(0, 0.3, 0, 0, 0, 0.72, () => { f.tabla(0, 0, 0.15, 0.48, 0.03, 0.014, P(5)); f.tabla(0, 0, -0.165, 0.48, 0.03, 0.014, P(5)); }); },
	farolito: (f) => { f.en(0, 0.04, 0.24, 0, 0, 0, () => { f.torno([[0.1, 0], [0.11, 0.03], [0.07, 0.04]], ORO, 8); f.luce(1, () => { f.torno([[0.02, 0.05], [0.055, 0.1], [0.03, 0.19], [0, 0.24]], 0xb98aff, 7); f.foco(0, 0.13, 0.08, 0.1, 0xd6a6ff); }); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; f.tabla(Math.cos(a) * 0.085, 0.14, Math.sin(a) * 0.085, 0.014, 0.22, 0.014, ORO); } f.torno([[0.12, 0.25], [0.1, 0.28], [0.03, 0.34], [0.03, 0.38], [0, 0.4]], [ORO, 0x4d4468, ORO, ORO], 8); }); f.tabla(0, 0.44, 0.2, 0.03, 0.08, 0.1, P(5)); }
};
export function espalda(k: ClaveEspalda): Forma { const f = new Forma(); f.con(H.torso, () => FORMAS[k](f)); return f; }
