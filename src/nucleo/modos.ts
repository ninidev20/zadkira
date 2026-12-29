// Cómo se juega la noche: el modo, la dificultad y, en Desvelo, qué trae cada campanada.
// Todo sale de la semilla, así el navegador y el servidor arman lo mismo sin contárselo.
import { Azar } from './azar';
import { esJefe, type ClaseMuerto, type Oleada } from './datos';
import type { DatosMapa } from './mundo';

export type ClaveModo = 'noche' | 'desvelo' | 'procesion';
export const MODOS: Record<ClaveModo, { nombre: string; que: string }> = {
	noche: { nombre: 'Noche', que: 'Ocho campanadas, un jefe y amanece.' },
	desvelo: { nombre: 'Desvelo', que: 'No amanece. Cada campanada es peor y cada cinco viene un jefe. ¿Hasta dónde llegas?' },
	procesion: { nombre: 'Procesión', que: 'El farol sale a prender siete altares. Ábranle camino y tráiganlo de vuelta.' }
};
export const LISTA_MODOS = Object.keys(MODOS) as ClaveModo[];

export type Dureza = 'tranquila' | 'normal' | 'brava';
/** Por cuánto se multiplica lo que aguantan, lo que duelen, cuántos vienen, su paso y lo que se gana. */
export interface DatosDureza { nombre: string; que: string; vida: number; dano: number; cuantos: number; paso: number; paga: number }
export const DUREZAS: Record<Dureza, DatosDureza> = {
	tranquila: { nombre: 'Tranquila', que: 'Duelen menos y vienen menos. Para aprender o para una noche suave.', vida: 0.8, dano: 0.6, cuantos: 0.8, paso: 0.94, paga: 0.75 },
	normal: { nombre: 'Normal', que: 'Se gana si cuidas la llama. Si vas solo, usa tus obras.', vida: 0.96, dano: 0.8, cuantos: 0.94, paso: 0.97, paga: 1 },
	brava: { nombre: 'Brava', que: 'Vienen más, aguantan más y no perdonan. Pagan 60 % más.', vida: 1.25, dano: 1.25, cuantos: 1.12, paso: 1.06, paga: 1.6 }
};
export const LISTA_DUREZAS = Object.keys(DUREZAS) as Dureza[];
export interface Reglas { modo: ClaveModo; dureza: Dureza }
export const REGLAS: Reglas = { modo: 'noche', dureza: 'normal' };
/** Lee reglas ajenas o viejas sin creerles. */
export const reglasSanas = (r: unknown): Reglas => { const q = (r && typeof r === 'object' ? r : {}) as Partial<Reglas>; return { modo: LISTA_MODOS.find((k) => k === q.modo) ?? 'noche', dureza: LISTA_DUREZAS.find((k) => k === q.dureza) ?? 'normal' }; };

// ── Desvelo ───────────────────────────────────────────────────────────────────────────────────────
/** Lo que cambia una campanada de Desvelo para que ninguna sea igual a la anterior. */
export type ClaveSena = 'carrera' | 'soplo' | 'losas' | 'nubarron' | 'vientos' | 'cosecha';
export const SENAS: Record<ClaveSena, { nombre: string; que: string }> = {
	carrera: { nombre: 'Vienen corriendo', que: 'Son rápidos, pero aguantan menos' },
	soplo: { nombre: 'Van por la llama', que: 'Casi todos soplan el farol' },
	losas: { nombre: 'Día de losas', que: 'Vienen con su lápida por delante' },
	nubarron: { nombre: 'Se fue la luna', que: 'No se ve más allá de las luces' },
	vientos: { nombre: 'Cuatro vientos', que: 'Salen por las cuatro entradas a la vez' },
	cosecha: { nombre: 'Bolsillos llenos', que: 'Son muchos y sueltan el doble de clavos' }
};
export const LISTA_SENAS = Object.keys(SENAS) as ClaveSena[];
export const CADA_JEFE = 5;
export interface OleadaDe extends Oleada { sena?: ClaveSena }

/** Los que vienen en la campanada `n` de Desvelo. Crece sin tope, pero lo que hay a la vez sí lo tiene. */
export function desvelar(d: DatosMapa, semilla: number, n: number, jefes: ClaseMuerto[]): OleadaDe {
	const z = new Azar((semilla ^ Math.imul(n, 0x9e3779b1)) | 0); z.n();
	const jefe = n % CADA_JEFE === 0, sena = senaDe(semilla, n);
	// Cuántos valen: la primera ya trae gente, y desde la doce sube más despacio porque también aguantan más.
	let fuerza = 18 + 8 * Math.min(n, 12) + 3 * Math.max(0, n - 12);
	if (jefe) fuerza *= 0.62; if (sena === 'cosecha') fuerza *= 1.35; if (sena === 'losas') fuerza *= 0.8;
	const parte: Partial<Record<ClaseMuerto, number>> = { tieso: 1, apurao: n < 2 ? 0 : 0.35 + 0.03 * Math.min(n, 12), soplon: n < 3 ? 0 : 0.12, lapidao: n < 4 ? 0 : 0.1 + 0.015 * Math.min(n, 14) };
	// Los que son de este mapa también se desvelan.
	if (d.oleadas.some((o) => o.muertos.matojo)) parte.matojo = n < 3 ? 0 : 0.22; if (d.oleadas.some((o) => o.muertos.toldero)) parte.toldero = n < 4 ? 0 : 0.06 + 0.004 * Math.min(n, 14); if (d.oleadas.some((o) => o.muertos.globero)) parte.globero = n < 3 ? 0 : 0.18; if (d.oleadas.some((o) => o.muertos.tamborero)) parte.tamborero = n < 4 ? 0 : 0.05 + 0.003 * Math.min(n, 14);
	if (sena === 'carrera') { parte.apurao = 1.6; parte.lapidao = 0; } if (sena === 'soplo') parte.soplon = 0.9; if (sena === 'losas') parte.lapidao = 1.4;
	const suma = Object.values(parte).reduce((a, b) => a + b, 0), muertos: Oleada['muertos'] = {};
	for (const [k, v] of Object.entries(parte) as [ClaseMuerto, number][]) { const c = Math.round((fuerza * v) / suma); if (c) muertos[k] = c; }
	if (jefe) { const vez = n / CADA_JEFE - 1, propio = Object.keys(d.oleadas[d.oleadas.length - 1].muertos).find((c) => esJefe(c as ClaseMuerto)) as ClaseMuerto, l = [propio, ...jefes.filter((c) => c !== propio)]; muertos[l[vez % l.length]] = 1; }
	const cuantas = sena === 'vientos' || n > 9 ? 4 : n > 5 ? 3 : n > 2 ? 2 : 1, puertas = [0, 1, 2, 3]; for (let i = 3; i > 0; i--) { const k = z.entero(i + 1); [puertas[i], puertas[k]] = [puertas[k], puertas[i]]; }
	return { muertos, puertas: puertas.slice(0, cuantas).sort(), ritmo: jefe ? 80 : Math.max(13, Math.round(44 - 2.6 * Math.min(n, 11) - 0.2 * Math.max(0, n - 11))), sena };
}
/** Desde la tercera, casi todas traen una seña, y nunca la misma dos veces seguidas. */
function senaDe(semilla: number, n: number): ClaveSena | undefined {
	let r: ClaveSena | undefined, antes: ClaveSena | undefined;
	for (let i = 3; i <= n; i++) {
		const z = new Azar((semilla + Math.imul(i, 7919)) | 0); z.n();
		if (i % CADA_JEFE === 0 || z.n() < 0.15) { r = undefined; continue; }
		const l = LISTA_SENAS.filter((k) => k !== antes && (k !== 'losas' || i > 3)); antes = r = l[z.entero(l.length)];
	}
	return r;
}
/** Lo que se endurecen con las campanadas de Desvelo, además de lo que ya crecen en vida. */
/** Vida del jefe según cuándo le toca: el primero llega más flojo que el de la Noche; el cuarto, casi el doble. */
export const jefeDe = (n: number) => 0.3 + 0.08 * n;
export const furiaDe = (n: number) => 1 + 0.035 * Math.max(0, n - 5);
