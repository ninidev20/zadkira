// Procesión: el farol sale de su pedestal y va de altar en altar por el pueblo. Lo lleva un vecino, despacio
// y con miedo, o alguien del grupo, que va más rápido pero no puede pelear. Al final vuelve a su sitio.
import { Azar } from './azar';
import { Campo } from './caminos';
import { DT, esJefe, TICS, type ClaseMuerto } from './datos';
import type { OleadaDe } from './modos';
import { centro, N, sacar, type DatosMapa, type Mundo } from './mundo';
import { avisar, dePie, golpear, morir, oleadaDe, type Entrada, type Jugador, type Partida } from './partida';

/** El vecino camina a `paso`; quien lo cargue, a `carga` de lo suyo. `prende`: lo que tarda un altar. */
export const MARCHA = { altares: 7, paso: 1.5, carga: 0.5, prende: 12 * TICS, cerca: 1.5, toma: 2.4, miedo: 2.5, solo: 9, radio: 0.45, alto: 1.95, devuelve: 0.7 } as const;
/** Alzar el farol: los aparta a todos y los deja viendo luces. El vecino también sabe, pero le cuesta más. */
export const FOGON = { radio: 4.6, empuja: 10, aturde: 80, cada: 8 * TICS, vecino: 15 * TICS } as const;

export interface Farol {
	vida: number; max: number; x: number; z: number;
	/** Quién lo lleva: 0 es el vecino, o nadie si está en su pedestal. */
	lleva: number;
	/** Tics que lleva prendiendo el altar de este tramo. */
	prende: number;
	/** Tics para poder alzarlo otra vez. */
	alza: number;
}
export const enProcesion = (p: Partida) => p.reglas.modo === 'procesion';
/** Si el farol está en su pedestal, en medio del mapa. */
export const enSuSitio = (p: Partida) => !enProcesion(p) || (p.oleada > MARCHA.altares && p.farol.prende >= MARCHA.prende);
export const radioFarol = (p: Partida) => (enSuSitio(p) ? p.mundo.datos.farol.r : MARCHA.radio);
/** Si esta persona lo carga: tiene las dos manos ocupadas. */
export const carga = (p: Partida, j: Jugador) => p.farol.lleva === j.id && j.id > 0;

const PIE = { x: 0, z: 2.3 };
const rutas = new Map<string, number[]>();
/** Los altares de esta noche, en orden. Cada tramo cruza buena parte del pueblo y ninguno se repite. */
export function rutaDe(d: DatosMapa, semilla: number): number[] {
	const k = d.id + semilla, ya = rutas.get(k); if (ya) return ya;
	const z = new Azar(semilla ^ 0x51ab), r: number[] = []; z.n(); let x = PIE.x, w = PIE.z;
	while (r.length < MARCHA.altares) {
		const libres = d.altares.map((a, i) => ({ i, d: Math.hypot(a.x - x, a.z - w) })).filter((a) => !r.includes(a.i)), buenos = libres.filter((a) => a.d > 13 && a.d < 32), l = buenos.length ? buenos : libres.sort((a, b) => b.d - a.d).slice(0, 1), q = l[z.entero(l.length)].i;
		r.push(q); x = d.altares[q].x; w = d.altares[q].z;
	}
	if (rutas.size > 40) rutas.clear(); rutas.set(k, r); return r;
}
/** Hasta dónde va el tramo `n`: un altar, o el pedestal si es el último. */
export function metaDe(p: Partida, n = p.oleada): { x: number; z: number } { return n > MARCHA.altares ? PIE : n < 1 ? PIE : p.mundo.datos.altares[rutaDe(p.mundo.datos, p.semilla)[n - 1]]; }
/** El altar queda pegado a la orilla, detrás de donde se para el farol, y mira hacia adentro. */
export function muebleDe(d: DatosMapa, n: number): { x: number; z: number; g: number } { const a = d.altares[n], sx = Math.sign(a.x), sz = Math.sign(a.z); return d.lado - Math.abs(a.x) < d.lado - Math.abs(a.z) ? { x: a.x + sx * 1.15, z: a.z, g: (-sx * Math.PI) / 2 } : { x: a.x, z: a.z + sz * 1.15, g: sz > 0 ? Math.PI : 0 }; }
/** Que nadie camine por dentro de los altares. */
export function chocarAltares(p: Partida, q: { x: number; z: number }, r: number) { if (enProcesion(p)) for (const n of rutaDe(p.mundo.datos, p.semilla)) { const m = muebleDe(p.mundo.datos, n), l = Math.abs(Math.sin(m.g)) > 0.5, w = l ? 0.5 : 0.85, d = l ? 0.85 : 0.5; sacar(q, r, { x0: m.x - w, x1: m.x + w, z0: m.z - d, z1: m.z + d }); } }
/** Lo pone donde empieza el tramo que toca. */
export function colocar(p: Partida) { const s = enProcesion(p) ? metaDe(p, p.oleada - 1) : p.mundo.datos.farol; Object.assign(p.farol, { x: s.x, z: s.z, lleva: 0, prende: 0, alza: 0 }); }

/** Los del mapa, pero menos y más seguidos, y saliendo por las entradas que quedan hacia donde va la marcha. */
export function oleadaMarcha(p: Partida, n: number): OleadaDe {
	const l = p.mundo.datos.oleadas, o = l[Math.min(l.length, n) - 1], m = metaDe(p, n), muertos: OleadaDe['muertos'] = {};
	for (const [c, k] of Object.entries(o.muertos) as [ClaseMuerto, number][]) muertos[c] = esJefe(c) ? k : Math.max(1, Math.round(k * 0.6));
	const puertas = p.mundo.datos.puertas.map((g, i) => ({ i, d: Math.hypot(g.x - m.x, g.z - m.z) })).sort((a, b) => a.d - b.d).slice(0, Math.max(n > 2 ? 2 : 1, o.puertas.length)).map((g) => g.i).sort();
	return { muertos, puertas, ritmo: Math.round(o.ritmo * (o.ritmo > 60 ? 0.8 : 0.66)) };
}

const NADA = new Uint8Array(N * N);
const campos = new Map<string, Campo>();
/** Las distancias a una meta, sin contar lo construido: la gente lo salta. */
export function campoA(m: Mundo, a: { x: number; z: number }): Campo { const k = `${m.datos.id}:${a.x}:${a.z}`; let c = campos.get(k); if (!c) { if (campos.size > 40) campos.clear(); c = new Campo(); c.llenar(m, [a], NADA); campos.set(k, c); } return c; }
/** El siguiente paso hacia la meta de este tramo. */
function haciaMeta(p: Partida, x: number, z: number, m = metaDe(p)): [number, number] {
	const dx = m.x - x, dz = m.z - z, l = Math.hypot(dx, dz) || 1; if (l < 2) return [dx / l, dz / l];
	const n = campoA(p.mundo, m).baja(p.mundo, x, z, NADA); if (n < 0) return [dx / l, dz / l];
	const [a, b] = centro(n), q = Math.hypot(a - x, b - z) || 1; return [(a - x) / q, (b - z) / q];
}
/** El camino que se dibuja en el piso, de donde está el farol a la meta. */
export function camino(p: Partida, de: { x: number; z: number } = p.farol): { x: number; z: number }[] {
	const r = [{ x: de.x, z: de.z }], m = metaDe(p); let x = de.x, z = de.z;
	for (let i = 0; i < 160 && Math.hypot(m.x - x, m.z - z) > 0.7; i++) { const [a, b] = haciaMeta(p, x, z, m); x += a * 0.6; z += b * 0.6; r.push({ x, z }); }
	return r;
}
export const falta = (p: Partida) => (enSuSitio(p) ? 0 : campoA(p.mundo, metaDe(p)).lejos(p.farol.x, p.farol.z));

/** Qué está pasando con la marcha, para contarlo y para mover al vecino. */
export type Paso = 'aguarda' | 'espera' | 'miedo' | 'anda' | 'prende' | 'sitio';
export function pasoDe(p: Partida): Paso {
	const f = p.farol; if (enSuSitio(p)) return 'sitio'; if (p.fase !== 'pelea') return 'aguarda';
	const m = metaDe(p); if (Math.hypot(m.x - f.x, m.z - f.z) < MARCHA.cerca) return 'prende'; if (f.lleva) return 'anda';
	if (p.muertos.some((z) => z.sale <= 0 && z.aturde <= 0 && Math.hypot(z.x - f.x, z.z - f.z) < MARCHA.miedo)) return 'miedo';
	return p.jugadores.some((j) => dePie(j) && Math.hypot(j.x - f.x, j.z - f.z) < MARCHA.solo) ? 'anda' : 'espera';
}
/** Cargar o soltar el farol. */
export function pasarFarol(p: Partida, j: Jugador): boolean {
	const f = p.farol; if (!enProcesion(p) || p.fase !== 'pelea' || enSuSitio(p) || !dePie(j)) return false;
	if (f.lleva === j.id) { f.lleva = 0; avisar(p, 'toma', j.id, 0, f.x, 0, f.z); return true; }
	if (f.lleva || Math.hypot(j.x - f.x, j.z - f.z) > MARCHA.toma) return false;
	f.lleva = j.id; j.accion = 0; j.at = 0; j.recarga = 0; avisar(p, 'toma', j.id, 1, f.x, 0, f.z); return true;
}
export function alzar(p: Partida, j: Jugador | null) {
	const f = p.farol; if (f.alza > 0) return; f.alza = j ? FOGON.cada : FOGON.vecino;
	avisar(p, 'fogon', j?.id ?? 0, 0, f.x, MARCHA.alto, f.z, FOGON.radio);
	golpear(p, j, f.x, f.z, FOGON.radio, 6, FOGON.empuja, FOGON.aturde, 2);
}
/** Quien lo carga camina, se quita y lo alza. Nada más. */
export const conManos = (e: Entrada): Entrada => ({ ...e, atacar: false, segundo: false, habilidad: false, recargar: false, obra: 0 });

/** Un tic de la marcha. Devuelve si el tramo ya terminó. */
export function marchar(p: Partida): boolean {
	const f = p.farol; if (f.alza > 0) f.alza--;
	if (enSuSitio(p)) { f.x = p.mundo.datos.farol.x; f.z = p.mundo.datos.farol.z; f.lleva = 0; return !jefeVivo(p); }
	const j = p.jugadores.find((q) => q.id === f.lleva);
	if (f.lleva && (!j || !dePie(j))) { f.lleva = 0; avisar(p, 'toma', j?.id ?? 0, 2, f.x, 0, f.z); }
	if (j && f.lleva) { f.x = j.x; f.z = j.z; }
	const q = pasoDe(p), cerca = p.muertos.filter((z) => z.sale <= 0 && z.aturde <= 0 && Math.hypot(z.x - f.x, z.z - f.z) < MARCHA.miedo + 0.3).length;
	if (!f.lleva && cerca >= 4) alzar(p, null);
	if (q === 'anda' && !f.lleva) { const [a, b] = haciaMeta(p, f.x, f.z), s = { x: f.x + a * MARCHA.paso * DT, z: f.z + b * MARCHA.paso * DT }; p.mundo.empujar(s, 0.36, true); f.x = s.x; f.z = s.z; }
	if (q === 'prende') {
		// Con uno o dos encima prende a la mitad; con más, espera a que los quiten.
		const antes = f.prende; f.prende += cerca > 2 ? 0 : cerca ? 0.5 : 1; if (antes === 0) avisar(p, 'altar', p.oleada, 0, f.x, 0, f.z);
		if (f.prende >= MARCHA.prende) {
			f.lleva = 0; avisar(p, 'altar', p.oleada, 1, f.x, 0, f.z);
			if (p.oleada <= MARCHA.altares) { p.cola = []; for (const z of [...p.muertos]) { z.vida = 0; morir(p, z, null, 2); } return true; }
			f.vida = Math.min(f.max, f.vida + f.max * 0.35); return !jefeVivo(p) && !p.cola.some((c) => esJefe(c.clase));
		}
	}
	return false;
}
const jefeVivo = (p: Partida) => p.muertos.some((z) => esJefe(z.clase)) || p.cola.some((c) => esJefe(c.clase));
/** No paran mientras el altar siga apagado: si se acabó la fila, llegan más, de a poco. */
export function otroMas(p: Partida) {
	if (enSuSitio(p) || p.oleada > MARCHA.altares) return; const o = oleadaDe(p); p.cola.push({ clase: p.oleada > 2 && p.azar.n() < 0.35 ? 'apurao' : 'tieso', puerta: o.puertas[p.azar.entero(o.puertas.length)] }); p.sale = Math.round(o.ritmo * 2.4);
}
