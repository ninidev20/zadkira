// Cómo se ve cada quien: mujer u hombre, y la ropa que dan los logros, colores para el uniforme y algo para la espalda.
import type { Genero } from './datos';
/** Colores de camisa, pantalón, cuero, adorno y metal. La piel y el pelo son de cada quien. */
export interface Traje { nombre: string; tela: [number, number, number, number, number] }
export const TRAJES = {
	madrugada: { nombre: 'Madrugada', tela: [0x5a5fb0, 0x2b2f5e, 0xffb46a, 0xf6d9a8, 0xc9cfe6] },
	entierro: { nombre: 'De entierro', tela: [0x2c2834, 0x1f1c28, 0x8d8798, 0xd9d2e0, 0xb7bccb] },
	marea: { nombre: 'Marea', tela: [0x1f8f94, 0x15506b, 0xf3e3b4, 0xff7f5a, 0xd5e2e8] },
	cafetalero: { nombre: 'Cafetalero', tela: [0x7a4a2c, 0x3f5a38, 0xd64541, 0xf0dcae, 0xb59a6a] },
	comparsa: { nombre: 'Comparsa', tela: [0xe0348b, 0x2aa7a0, 0xffd23d, 0x5a34b8, 0xf0c04a] },
	gala: { nombre: 'De gala', tela: [0xf7f2ea, 0xe6ddd0, 0xc83c5a, 0xd3a650, 0xe8c46a] },
	violeta: { nombre: 'Llama violeta', tela: [0x7a35ff, 0x3a1a78, 0xd6a6ff, 0xf2e4ff, 0xb98aff] },
	brasa: { nombre: 'Brasa', tela: [0xb8321f, 0x2a1512, 0xff9d3c, 0xffd35c, 0xc9a24d] },
	desvelo: { nombre: 'Ojos abiertos', tela: [0x23344f, 0x16202f, 0x6fe3ff, 0x9ff0ff, 0x8fb6c8] },
	hierba: { nombre: 'Hierbabuena', tela: [0x5fae6a, 0x2f5a44, 0xf0e6c8, 0x9be08a, 0xc4cbb8] },
	oro: { nombre: 'Primera luz', tela: [0xffd76a, 0xd9902e, 0xfff3cf, 0xffffff, 0xffe9a8] }
} satisfies Record<string, Traje>;
export type ClaveTraje = keyof typeof TRAJES;
export const LISTA_TRAJES = Object.keys(TRAJES) as ClaveTraje[];
/** Lo que se lleva en la espalda. */
export const ESPALDAS = { chacara: 'Chácara tejida', capa: 'Capa de lona', globos: 'Tres globos', flores: 'Ramo del altar', tambor: 'Tambor chico', farolito: 'Farolito' } as const;
export type ClaveEspalda = keyof typeof ESPALDAS;
export const LISTA_ESPALDAS = Object.keys(ESPALDAS) as ClaveEspalda[];
export interface Ropa { traje: ClaveTraje | ''; espalda: ClaveEspalda | ''; /** Mujer u hombre; vacío es como nació la clase. */ cuerpo?: Genero | '' }
export const SIN_ROPA: Ropa = { traje: '', espalda: '' };
/** Lee ropa ajena sin creerle. */
export const ropaSana = (d: unknown): Ropa => { const q = (d && typeof d === 'object' ? d : {}) as Partial<Ropa>; return { traje: LISTA_TRAJES.find((k) => k === q.traje) ?? '', espalda: LISTA_ESPALDAS.find((k) => k === q.espalda) ?? '', ...(q.cuerpo === 'mujer' || q.cuerpo === 'hombre' ? { cuerpo: q.cuerpo } : {}) }; };

