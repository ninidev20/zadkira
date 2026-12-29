// Los logros, el cuaderno y la noche del día. Aquí solo hay datos y cuentas: qué pasó en la noche y qué se cumple con eso.
import { NIVEL_ARMA } from './armas';
import { LISTA_MUERTOS, OBRAS_DE, LISTA_OFICIOS, type ClaseMuerto, type ClaseObra, type Oficio } from './datos';
import { LISTA_MAPAS, type ClaveMapa } from './mundo';
import type { Reglas } from './modos';
import { LISTA_ESPALDAS, LISTA_TRAJES, SIN_ROPA, type ClaveEspalda, type ClaveTraje, type Ropa } from './ropa';

// ── Lo que pasó en la noche ───────────────────────────────────────────────────────────────────────
export interface Noche {
	mapa: ClaveMapa; reglas: Reglas; oficio: Oficio; gana: boolean; /** Hasta dónde llegó. */ llego: number; /** Lo que tumbaste tú. */ bajas: number;
	/** Los que cayeron en la noche, entre todos. */ cayeron: Partial<Record<ClaseMuerto, number>>; obras: ClaseObra[]; /** Lo más bajo que estuvo el farol, de 0 a 1. */ farol: number;
	caidas: number; levanto: number; juegos: number[]; /** Personas de verdad, sin contarte. */ gente: number; /** Fecha si era la noche del día. */ dia: string;
}
export const nocheNueva = (mapa: ClaveMapa, reglas: Reglas, oficio: Oficio): Noche => ({ mapa, reglas, oficio, gana: false, llego: 1, bajas: 0, cayeron: {}, obras: [], farol: 1, caidas: 0, levanto: 0, juegos: [], gente: 0, dia: '' });
/** Lo que se acumula para los logros, el cuaderno y el final. */
export interface Hoja { logros: ClaveLogro[]; /** Cuántos de cada clase han caído contigo. */ visto: Partial<Record<ClaseMuerto, number>>; /** Clases con las que has visto amanecer. */ con: Oficio[]; dias: { ultimo: string; van: number; mejor: number }; /** Ya vio el final. */ final: boolean; ropa: Record<Oficio, Ropa> }
export const hojaNueva = (): Hoja => ({ logros: [], visto: {}, con: [], dias: { ultimo: '', van: 0, mejor: 0 }, final: false, ropa: Object.fromEntries(LISTA_OFICIOS.map((o) => [o, { ...SIN_ROPA }])) as Record<Oficio, Ropa> });
/** Lo que hace falta saber de lo guardado, sin depender de cómo se guarda. */
export interface Lleva extends Hoja { /** Noches ganadas en un mapa, con el modo y la dureza que se pidan. */ gano(m: ClaveMapa, modo?: Reglas['modo'], dureza?: Reglas['dureza']): number; nivelClase: number; nivelArma: number }

export type Premio = { hierro: number } | { traje: ClaveTraje } | { espalda: ClaveEspalda };
export interface Logro { nombre: string; que: string; da: Premio; /** Cuánto va y cuánto pide. Se cumple cuando va llega a pide. */ va(l: Lleva, n: Noche): [number, number] }
const si = (b: boolean): [number, number] => [b ? 1 : 0, 1], suma = (o: Partial<Record<string, number>>) => Object.values(o).reduce((a: number, n) => a + (n ?? 0), 0);
const cayo = (n: Noche, c: ClaseMuerto) => si(!!n.cayeron[c]), mapas = (f: (m: ClaveMapa) => boolean): [number, number] => [LISTA_MAPAS.filter(f).length, LISTA_MAPAS.length];
export const LOGROS = {
	amanece: { nombre: 'Primera luz', que: 'Mira amanecer una vez', da: { hierro: 40 }, va: (_, n) => si(n.gana) },
	pala: { nombre: 'Sin entierro', que: 'Tumba a Don Pala', da: { traje: 'entierro' }, va: (_, n) => cayo(n, 'pala') },
	capitan: { nombre: 'Hombre al agua', que: 'Tumba a El Capitán', da: { traje: 'marea' }, va: (_, n) => cayo(n, 'capitan') },
	tuli: { nombre: 'Ya no llora', que: 'Tumba a La Tulivieja', da: { traje: 'cafetalero' }, va: (_, n) => cayo(n, 'tuli') },
	diablico: { nombre: 'Se acabó la danza', que: 'Tumba a El Diablico', da: { traje: 'comparsa' }, va: (_, n) => cayo(n, 'diablico') },
	mapas: { nombre: 'Todo el pueblo', que: 'Mira amanecer en los cuatro mapas', da: { traje: 'gala' }, va: (l) => mapas((m) => l.gano(m) > 0) },
	intacto: { nombre: 'Ni un parpadeo', que: 'Amanece sin que el farol baje de la mitad', da: { espalda: 'farolito' }, va: (_, n) => si(n.gana && n.farol >= 0.5) },
	depie: { nombre: 'De pie', que: 'Amanece sin caerte ni una vez', da: { hierro: 60 }, va: (_, n) => si(n.gana && !n.caidas) },
	normal: { nombre: 'Como debe ser', que: 'Gana una noche en Normal', da: { hierro: 60 }, va: (_, n) => si(n.gana && n.reglas.dureza === 'normal') },
	brava: { nombre: 'Brava', que: 'Gana una noche en Brava', da: { traje: 'brasa' }, va: (_, n) => si(n.gana && n.reglas.dureza === 'brava') },
	bravas: { nombre: 'Sin miedo', que: 'Gana en Brava en los cuatro mapas', da: { traje: 'oro' }, va: (l) => mapas((m) => l.gano(m, undefined, 'brava') > 0) },
	desvelo10: { nombre: 'Mala noche', que: 'Llega a la campanada 10 de Desvelo', da: { hierro: 60 }, va: (_, n) => [n.reglas.modo === 'desvelo' ? n.llego : 0, 10] },
	desvelo20: { nombre: 'Ojos abiertos', que: 'Llega a la campanada 20 de Desvelo', da: { traje: 'desvelo' }, va: (_, n) => [n.reglas.modo === 'desvelo' ? n.llego : 0, 20] },
	desvelo30: { nombre: 'No amanece', que: 'Llega a la campanada 30 de Desvelo', da: { hierro: 200 }, va: (_, n) => [n.reglas.modo === 'desvelo' ? n.llego : 0, 30] },
	marcha: { nombre: 'De vuelta', que: 'Completa una Procesión', da: { espalda: 'flores' }, va: (_, n) => si(n.gana && n.reglas.modo === 'procesion') },
	marchas: { nombre: 'Los veintiocho altares', que: 'Completa la Procesión en los cuatro mapas', da: { traje: 'violeta' }, va: (l) => mapas((m) => l.gano(m, 'procesion') > 0) },
	clases: { nombre: 'De todo un poco', que: 'Mira amanecer con las seis clases', da: { traje: 'madrugada' }, va: (l) => [l.con.length, LISTA_OFICIOS.length] },
	nivel5: { nombre: 'Buen oficio', que: 'Sube una clase a nivel 5', da: { espalda: 'capa' }, va: (l) => [l.nivelClase, 5] },
	nivel13: { nombre: 'Maestría', que: 'Sube una clase al máximo', da: { hierro: 200 }, va: (l) => [l.nivelClase, 13] },
	arma: { nombre: 'La de siempre', que: 'Sube un arma al máximo', da: { hierro: 80 }, va: (l) => [l.nivelArma, NIVEL_ARMA] },
	cien: { nombre: 'Cien en una noche', que: 'Tumba a cien tú, en una sola noche', da: { espalda: 'tambor' }, va: (_, n) => [n.bajas, 100] },
	mil: { nombre: 'Mil descansos', que: 'Mil muertos que ya descansan', da: { hierro: 120 }, va: (l) => [suma(l.visto), 1000] },
	obras: { nombre: 'Maestro de obras', que: 'Pon en una noche las cuatro cosas que construye tu clase', da: { hierro: 60 }, va: (_, n) => [n.obras.filter((c) => OBRAS_DE[n.oficio].includes(c)).length, OBRAS_DE[n.oficio].length] },
	mano: { nombre: 'Arriba, vecino', que: 'Levanta a tres en una noche', da: { traje: 'hierba' }, va: (_, n) => [n.levanto, 3] },
	juegos: { nombre: 'Una vuelta más', que: 'Prende los tres juegos de La Feria en una noche', da: { espalda: 'globos' }, va: (_, n) => [new Set(n.juegos).size, 3] },
	amigo: { nombre: 'En compañía', que: 'Termina una noche con otra persona', da: { espalda: 'chacara' }, va: (_, n) => si(n.gente > 0 && (n.gana || n.llego > 3)) },
	cuatro: { nombre: 'Equipo completo', que: 'Termina una noche entre cuatro personas', da: { hierro: 100 }, va: (_, n) => si(n.gente > 2 && (n.gana || n.llego > 3)) },
	dia: { nombre: 'La de hoy', que: 'Juega una noche del día', da: { hierro: 40 }, va: (l) => [l.dias.van, 1] },
	dias: { nombre: 'Siete noches', que: 'Juega siete noches del día', da: { hierro: 150 }, va: (l) => [l.dias.van, 7] },
	cuaderno: { nombre: 'Los conozco a todos', que: 'Llena la hoja de los muertos en el cuaderno', da: { hierro: 100 }, va: (l) => [LISTA_MUERTOS.filter((c) => l.visto[c]).length, LISTA_MUERTOS.length] }
} satisfies Record<string, Logro>;
export type ClaveLogro = keyof typeof LOGROS;
export const LISTA_LOGROS = Object.keys(LOGROS) as ClaveLogro[];
export const logro = (k: ClaveLogro): Logro => LOGROS[k];
/** Los que se cumplen ahora y todavía no se tenían. */
export const nuevos = (l: Lleva, n: Noche): ClaveLogro[] => LISTA_LOGROS.filter((k) => { if (l.logros.includes(k)) return false; const [va, pide] = logro(k).va(l, n); return va >= pide; });
/** Con qué ropa cuenta quien tiene estos logros. */
export function ropero(l: ClaveLogro[]): { trajes: ClaveTraje[]; espaldas: ClaveEspalda[] } { const d = l.map((k) => logro(k).da); return { trajes: LISTA_TRAJES.filter((t) => d.some((p) => 'traje' in p && p.traje === t)), espaldas: LISTA_ESPALDAS.filter((e) => d.some((p) => 'espalda' in p && p.espalda === e)) }; }
/** El que está más cerca de cumplirse, sin repetir los de una sola noche que ya se vieron arriba. */
export function cerca(l: Lleva, n: Noche): { k: ClaveLogro; va: number; pide: number } | null {
	const f = LISTA_LOGROS.filter((k) => !l.logros.includes(k)).map((k) => { const [va, pide] = logro(k).va(l, n); return { k, va: Math.min(va, pide), pide }; }); if (!f.length) return null;
	return f.sort((a, b) => b.va / b.pide - a.va / a.pide || a.pide - b.pide)[0];
}

// ── La noche del día ──────────────────────────────────────────────────────────────────────────────
/** La fecha de quien juega, como 2026-12-29. */
export const fechaDe = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** Igual para todos en esa fecha: mapa, modo, dureza, clase y semilla. */
export function nocheDelDia(fecha: string): { mapa: ClaveMapa; reglas: Reglas; oficio: Oficio; semilla: number } {
	let s = 2166136261; for (const c of fecha) s = Math.imul(s ^ c.charCodeAt(0), 16777619); s ^= s >>> 15; const n = (k: number, m: number) => { const x = Math.imul(s + k * 2654435761, 1597334677); return ((x ^ (x >>> 16)) >>> 0) % m; };
	return { mapa: LISTA_MAPAS[n(1, 4)], reglas: { modo: (['noche', 'noche', 'procesion'] as const)[n(2, 3)], dureza: 'normal' }, oficio: LISTA_OFICIOS[n(3, 6)], semilla: s >>> 1 };
}
