// La música, en datos: cada tema es una escala, unos acordes y capas que entran según el peligro.
// Aquí no suena nada: se dice qué nota toca en cada paso, y `sonido.ts` la toca. Así se prueba sin parlantes.
import type { Partida } from '../nucleo/partida';
import type { ClaveMapa } from '../nucleo/mundo';

export type ClaveTema = 'plaza' | 'puerto' | 'cafetal' | 'feria' | 'marcha' | 'pala' | 'capitan' | 'tuli' | 'diablico';
/** Una capa: qué instrumento, qué toca y desde cuánto peligro entra. En `pat`, un punto es silencio y cada
 *  letra un grado de la escala (0 a 9, y después a, b, c). En percusión, x es golpe y o es golpe suave. */
interface Capa { ins: string; vol: number; desde: number; /** Hasta cuánto peligro suena; sin él, siempre. */ hasta?: number; pat: string[]; octava?: number; /** Se mueve con el acorde. */ sigue?: boolean; /** Toca el acorde completo. */ llena?: boolean }
export interface Tema { bpm: number; /** Para que todos queden igual de fuertes. */ parejo: number; /** Pasos por compás: 16 o 12. */ pasos: 12 | 16; escala: number[]; /** Semitonos desde La. */ raiz: number; acordes: number[]; capas: Capa[] }

const MENOR = [0, 2, 3, 5, 7, 8, 10], ARMONICA = [0, 2, 3, 5, 7, 8, 11], DORICA = [0, 2, 3, 5, 7, 9, 10], FRIGIA = [0, 1, 3, 5, 7, 8, 10];
export const TEMAS: Record<ClaveTema, Tema> = {
	// Tamborito de noche: cuerdas a contratiempo y acordeón cuando aprieta.
	plaza: { parejo: 1, bpm: 106, pasos: 16, escala: ARMONICA, raiz: 0, acordes: [0, 0, 3, 4, 0, 5, 3, 4], capas: [
		{ ins: 'bajo', vol: 0.62, desde: 0, sigue: true, pat: ['0.....4...0...2.', '0..0..4...0.4...'] },
		{ ins: 'maraca', vol: 0.2, desde: 0, pat: ['x.o.x.o.x.o.x.oo'] },
		{ ins: 'cuerda', vol: 0.3, desde: 0.1, sigue: true, llena: true, pat: ['....0.......0...', '....0.....0.....'] },
		{ ins: 'marimba', vol: 0.3, desde: 0.3, sigue: true, octava: 0, pat: ['4.2.0.2.4...2...', '4.2.0.2.5.4.2...'] },
		{ ins: 'bombo', vol: 0.8, desde: 0.25, pat: ['x..x..x.x..x..x.'] },
		{ ins: 'caja', vol: 0.4, desde: 0.5, pat: ['..o..xx...x..xox', '..o..xx.o.x..xxx'] },
		{ ins: 'acordeon', vol: 0.26, desde: 0.62, pat: ['7...6.7.9...7...', '7.6.4.......4.6.', '5...4.5.7...5...', '4.5.6...4.......', 'b...9.b.a...9...', '7.9.7.5.4.......', '5.7.9...7.5.4...', '6...6.7.8.......'] },
		{ ins: 'coro', vol: 0.2, desde: 0.82, sigue: true, llena: true, pat: ['0...............'] }
	] },
	// El muelle: clave, bajo que se adelanta y metal de isla.
	puerto: { parejo: 1.1, bpm: 114, pasos: 16, escala: DORICA, raiz: -2, acordes: [0, 3, 0, 6, 0, 3, 4, 4], capas: [
		{ ins: 'bajo', vol: 0.62, desde: 0, sigue: true, pat: ['0.....4.....2...', '0.....4.....4.0.'] },
		{ ins: 'clave', vol: 0.24, desde: 0, pat: ['x..x..x.....x.x.'] },
		{ ins: 'marimba', vol: 0.28, desde: 0.08, sigue: true, pat: ['..0...2.4.......', '..4...2.0...2...'] },
		{ ins: 'maraca', vol: 0.18, desde: 0.25, pat: ['x.oox.oox.oox.oo'] },
		{ ins: 'bombo', vol: 0.78, desde: 0.3, pat: ['x.....x...x...x.', 'x.....x...x..xx.'] },
		{ ins: 'cuerda', vol: 0.26, desde: 0.42, sigue: true, llena: true, pat: ['0..0..0...0.0...'] },
		{ ins: 'caja', vol: 0.36, desde: 0.55, pat: ['..oo.x....oox...', '..oo.x....oox.xx'] },
		{ ins: 'flauta', vol: 0.24, desde: 0.62, pat: ['4..5..7.....5.4.', '7..5..4.........', '4..5..7.....9.7.', '8..7..5.........', 'b..a..9.....7.9.', 'a..9..7.........', '8.7.5.8.7.5.4...', '5...4...........'] },
		{ ins: 'coro', vol: 0.18, desde: 0.82, sigue: true, llena: true, pat: ['0.......0.......'] }
	] },
	// El cafetal: mejorana de monte. Cuerda de seis por ocho, flauta lejos y la caja que se acerca.
	cafetal: { parejo: 1.05, bpm: 104, pasos: 12, escala: MENOR, raiz: -5, acordes: [0, 0, 5, 6, 0, 3, 4, 0], capas: [
		{ ins: 'cuerda', vol: 0.34, desde: 0, sigue: true, pat: ['0.2.4.7.4.2.', '0.4.2.4.7.4.'] },
		{ ins: 'bajo', vol: 0.6, desde: 0, sigue: true, pat: ['0.....4..2..', '0.....0..4..'] },
		{ ins: 'flauta', vol: 0.2, desde: 0, hasta: 0.55, pat: ['4.....7.6...', '5...........', '7..9..8.7...', '6.....4.....', '4.....7.9...', '8..7..5.....', '6...5.4.3...', '4...........'] },
		{ ins: 'maraca', vol: 0.18, desde: 0.2, pat: ['x.ox.ox.ox.o'] },
		{ ins: 'bombo', vol: 0.78, desde: 0.3, pat: ['x..x..x.x...', 'x..x..x.x.x.'] },
		{ ins: 'marimba', vol: 0.26, desde: 0.4, sigue: true, pat: ['7.4.2.4.7.9.', '7.9.7.4.2.4.'] },
		{ ins: 'caja', vol: 0.36, desde: 0.52, pat: ['..x..xo.x.ox', '..x..xo.xxox'] },
		{ ins: 'acordeon', vol: 0.24, desde: 0.62, pat: ['7..9..b.a.9.', '9..7........', '9..b..c.b.9.', 'a..8........', 'b..9..7.9.b.', 'c..b..9.....', '8..7..6.5.6.', '7...........'] },
		{ ins: 'coro', vol: 0.2, desde: 0.82, sigue: true, llena: true, pat: ['0.....0.....'] }
	] },
	// La feria: un vals de organillo que nadie apagó, con la murga entrando por debajo.
	feria: { parejo: 1.1, bpm: 112, pasos: 12, escala: ARMONICA, raiz: 3, acordes: [0, 4, 4, 0, 3, 0, 4, 0], capas: [
		{ ins: 'tuba', vol: 0.42, desde: 0, sigue: true, octava: -1, pat: ['0.....4.....'] },
		{ ins: 'cuerda', vol: 0.26, desde: 0, sigue: true, llena: true, pat: ['..0.0...0.0.'] },
		{ ins: 'organillo', vol: 0.2, desde: 0, pat: ['4...7...9...', '8.....7.6...', '6...8...a...', '9.....8.7...', 'b...a.9.7...', '9...7.5.4...', '6...5.4.3...', '4.......7...'] },
		{ ins: 'maraca', vol: 0.17, desde: 0.22, pat: ['x.o.o.x.o.o.'] },
		{ ins: 'bombo', vol: 0.78, desde: 0.3, pat: ['x..x..x..x..', 'x..x..x.xx..'] },
		{ ins: 'marimba', vol: 0.26, desde: 0.4, sigue: true, octava: 1, pat: ['0.2.4.7.4.2.', '4.2.0.2.4.7.'] },
		{ ins: 'caja', vol: 0.36, desde: 0.52, pat: ['x.oox.x.oox.', 'x.oox.xoxoxx'] },
		{ ins: 'clarinete', vol: 0.24, desde: 0.62, pat: ['b.a.b.9...7.', '8...6.......', 'a.9.a.8...6.', '7...4.......', 'a.b.c.b.a.9.', 'b...9...7...', '8.7.6.5.4.3.', '4.....7.....'] },
		{ ins: 'platillo', vol: 0.24, desde: 0.7, pat: ['x.....x.....'] },
		{ ins: 'coro', vol: 0.18, desde: 0.82, sigue: true, llena: true, pat: ['0...........'] }
	] },
	// La procesión: banda de pueblo a paso lento.
	marcha: { parejo: 1.2, bpm: 84, pasos: 16, escala: ARMONICA, raiz: 5, acordes: [0, 4, 0, 3, 5, 3, 4, 0], capas: [
		{ ins: 'tuba', vol: 0.5, desde: 0, sigue: true, octava: -1, pat: ['0.......4.......'] },
		{ ins: 'bombo', vol: 0.62, desde: 0, pat: ['x.......x.......'] },
		{ ins: 'cuerda', vol: 0.24, desde: 0, hasta: 0.6, sigue: true, llena: true, pat: ['....0.......0...'] },
		{ ins: 'caja', vol: 0.34, desde: 0.2, pat: ['x...oooox...x.oo', 'x...oooox.x.xoxo'] },
		{ ins: 'clarinete', vol: 0.25, desde: 0.12, pat: ['4.......7.....6.', '8...7...6.......', '7.......4.....5.', '5...4...3.......', '9.......7.....5.', '7...5...3.......', '6...5...4...6...', '7...............'] },
		{ ins: 'tuba', vol: 0.34, desde: 0.5, sigue: true, octava: 0, pat: ['....0..0....0..0'] },
		{ ins: 'platillo', vol: 0.28, desde: 0.55, pat: ['x.......x.......'] },
		{ ins: 'bajo', vol: 0.4, desde: 0.62, sigue: true, pat: ['0.0.0.0.4.4.4.4.'] },
		{ ins: 'coro', vol: 0.24, desde: 0.75, sigue: true, llena: true, pat: ['0...............'] }
	] },
	// Don Pala: pesado, con campana de entierro.
	pala: { parejo: 0.66, bpm: 128, pasos: 16, escala: FRIGIA, raiz: -5, acordes: [0, 0, 1, 0, 0, 5, 1, 1], capas: [
		{ ins: 'bajo', vol: 0.7, desde: 0, sigue: true, pat: ['0.00.0.00.0.1.0.', '0.00.0.00.3.1.0.'] },
		{ ins: 'bombo', vol: 0.9, desde: 0, pat: ['x...x..xx...x.x.'] },
		{ ins: 'caja', vol: 0.46, desde: 0, pat: ['....x..o....x.oo', '....x..o..x.xxxx'] },
		{ ins: 'tuba', vol: 0.4, desde: 0, sigue: true, llena: true, pat: ['0.....0...0.....', '0.....0.........'] },
		{ ins: 'campanon', vol: 0.34, desde: 0, sigue: true, pat: ['0...............', '................'] },
		{ ins: 'marimba', vol: 0.24, desde: 0.35, sigue: true, octava: 1, pat: ['0.2.4.2.0.2.4.2.'] },
		{ ins: 'coro', vol: 0.3, desde: 0.55, sigue: true, llena: true, pat: ['0.......0.......'] },
		{ ins: 'platillo', vol: 0.3, desde: 0.55, pat: ['x...............', 'x.......x.......'] }
	] },
	// La Tulivieja: una canción de cuna que se dañó.
	tuli: { parejo: 0.85, bpm: 138, pasos: 12, escala: ARMONICA, raiz: -3, acordes: [0, 0, 5, 4, 0, 3, 1, 4], capas: [
		{ ins: 'bajo', vol: 0.7, desde: 0, sigue: true, pat: ['0..0..4..0..', '0..0..4..2..'] },
		{ ins: 'bombo', vol: 0.9, desde: 0, pat: ['x..x..x..x.x'] },
		{ ins: 'caja', vol: 0.4, desde: 0, pat: ['...x.....x.o', '...x..o..xxx'] },
		{ ins: 'marimba', vol: 0.3, desde: 0, octava: 1, pat: ['4..2..4..2..', '4..5..4.....', '7..5..7..5..', '6..5..4.....', '4..2..4..7..', '6..5..3.....', '4..3..1..3..', '4.....6.....'] },
		{ ins: 'flauta', vol: 0.26, desde: 0.35, pat: ['b.....a..9..', '7...........', 'c.....b..a..', '8...........', 'b..9..7.....', 'a..8..5.....', '8..7..5..3..', '4.....6.....'] },
		{ ins: 'cuerda', vol: 0.28, desde: 0.3, sigue: true, llena: true, pat: ['..0..0..0..0'] },
		{ ins: 'coro', vol: 0.34, desde: 0, sigue: true, llena: true, pat: ['0...........'] },
		{ ins: 'platillo', vol: 0.3, desde: 0.55, pat: ['x...........'] }
	] },
	// El Diablico: zapateo y castañuelas, siempre un pelo más rápido de lo que uno quisiera.
	diablico: { parejo: 0.72, bpm: 146, pasos: 16, escala: FRIGIA, raiz: 0, acordes: [0, 0, 1, 0, 3, 1, 0, 1], capas: [
		{ ins: 'bajo', vol: 0.68, desde: 0, sigue: true, pat: ['0..0..0...0.1...', '0..0..0...2.1.0.'] },
		{ ins: 'bombo', vol: 0.9, desde: 0, pat: ['x..x..x.x..x..x.'] },
		{ ins: 'clave', vol: 0.3, desde: 0, pat: ['x.xxx.xxx.xxx.xx', 'x.xxx.xxxxxxx.xx'] },
		{ ins: 'caja', vol: 0.42, desde: 0, pat: ['..x..xo...x..xoo', '..x..xo.x.xxxxxx'] },
		{ ins: 'cuerda', vol: 0.34, desde: 0, sigue: true, llena: true, pat: ['0...0.0...0.0.0.'] },
		{ ins: 'acordeon', vol: 0.26, desde: 0.3, pat: ['7.8.7...4...7...', '8.9.8.7.5.......', '9.8.7.8.9...b...', '8...7...........', 'b.a.9.a.b...9...', '8.9.a.9.8...5...', '7.8.7.5.4.5.7...', '8.......7.......'] },
		{ ins: 'tuba', vol: 0.36, desde: 0.3, sigue: true, octava: -1, pat: ['0.......0...0...'] },
		{ ins: 'coro', vol: 0.3, desde: 0.55, sigue: true, llena: true, pat: ['0.......0.......'] },
		{ ins: 'platillo', vol: 0.3, desde: 0.55, pat: ['x.......x...x...'] }
	] },
	// El Capitán: una tonada de marineros que se fue a pique.
	capitan: { parejo: 0.9, bpm: 122, pasos: 12, escala: MENOR, raiz: 2, acordes: [0, 0, 6, 0, 5, 6, 4, 0], capas: [
		{ ins: 'bajo', vol: 0.68, desde: 0, sigue: true, pat: ['0..4..0..4..', '0..4..0.0.2.'] },
		{ ins: 'bombo', vol: 0.88, desde: 0, pat: ['x.....x..x..'] },
		{ ins: 'caja', vol: 0.42, desde: 0, pat: ['...x.o...x.o', '...x.o...xxx'] },
		{ ins: 'acordeon', vol: 0.28, desde: 0, pat: ['7.79.7b.9.7.', '7.5.4.7.....', '6.68.6a.8.6.', '7.9.b.7.....', '9.9b.9c.b.9.', '8.8a.8b.a.8.', '6.68.a8.6.4.', '7.4.0.7.....'] },
		{ ins: 'tuba', vol: 0.38, desde: 0.2, sigue: true, octava: -1, pat: ['0.....0.....'] },
		{ ins: 'cuerda', vol: 0.28, desde: 0.35, sigue: true, llena: true, pat: ['...0.....0..'] },
		{ ins: 'coro', vol: 0.28, desde: 0.55, sigue: true, llena: true, pat: ['0.....0.....'] },
		{ ins: 'platillo', vol: 0.3, desde: 0.55, pat: ['x...........'] }
	] }
};
/** La nota en que está grabado cada instrumento, en semitonos desde el La de 220. Los que no están, no tienen nota. */
export const BASE: Record<string, number> = { bajo: -24, tuba: -12, cuerda: 0, coro: 0, campanon: 0, marimba: 12, acordeon: 12, flauta: 12, clarinete: 12, organillo: 12 };
export interface Nota { ins: string; vol: number; /** Por cuánto se acelera la grabación. */ tono: number; /** Semitonos desde el La de 220. */ semi: number }

const letra = (c: string) => (c >= 'a' ? c.charCodeAt(0) - 87 : +c);
const semi = (t: Tema, g: number) => t.raiz + t.escala[((g % 7) + 7) % 7] + 12 * Math.floor(g / 7);
/** Lo que suena en un paso con ese peligro, de 0 a 1. Las capas entran de a poco, no de golpe. */
export function notasDe(t: Tema, paso: number, fuerza: number): Nota[] {
	const i = paso % t.pasos, n = Math.floor(paso / t.pasos), a = t.acordes[n % t.acordes.length], r: Nota[] = [];
	for (const c of t.capas) {
		const s = c.pat[n % c.pat.length][i]; if (s === '.' || fuerza < c.desde || (c.hasta !== undefined && fuerza > c.hasta)) continue;
		const v = t.parejo * c.vol * Math.min(1, 0.55 + (fuerza - c.desde) * 3), base = BASE[c.ins];
		if (base === undefined) { r.push({ ins: c.ins, vol: v * (s === 'o' ? 0.45 : 1), tono: 1, semi: 0 }); continue; }
		const g = letra(s) + (c.sigue ? a : 0), l = c.llena ? [g, g + 2, g + 4] : [g];
		for (const q of l) { const m = semi(t, q) + base + 12 * (c.octava ?? 0); r.push({ ins: c.ins, vol: v / Math.sqrt(l.length), semi: m, tono: 2 ** ((m - base) / 12) }); }
	}
	return r;
}
export const segundosPaso = (t: Tema) => 60 / t.bpm / (t.pasos === 12 ? 3 : 4);

export type ClaveJefe = 'pala' | 'capitan' | 'tuli' | 'diablico';
/** Qué tema toca y con cuánto peligro, según lo que está pasando. */
export function queToca(p: Partida, mapa: ClaveMapa, jefe: ClaveJefe | null, cerca: number): { tema: ClaveTema; fuerza: number } {
	const tema: ClaveTema = jefe ?? (p.reglas.modo === 'procesion' ? 'marcha' : mapa), apuro = 1 - p.farol.vida / p.farol.max;
	if (p.fase === 'prepara') return { tema: p.reglas.modo === 'procesion' ? 'marcha' : mapa, fuerza: 0.12 };
	return { tema, fuerza: Math.min(1, 0.32 + p.muertos.length / 60 + cerca * 0.07 + apuro * 0.35 + (jefe && p.muertos.some((z) => z.furia) ? 0.4 : 0)) };
}
