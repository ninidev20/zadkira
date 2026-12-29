// Lo que se queda contigo entre noches: hierro, armas, modificaciones y el árbol de cada clase.
// Se guarda entre noches: cada una te deja un poco más fuerte.
import { ARMAS, armasDe, costoNivel, costoRama, equipoSano, leQueda, LISTA_ARMAS, LISTA_MODS, LISTA_RAMAS, MODS, modsDe, NIVEL_ARMA, puestos, RAMAS, type ClaveArma, type ClaveMod, type ClaveRama, type Equipo } from './armas';
import { LISTA_MUERTOS, LISTA_OFICIOS, type Genero, type Oficio } from './datos';
import { hojaNueva, LISTA_LOGROS, logro, nuevos, ropero, type ClaveLogro, type Hoja, type Lleva, type Noche } from './logros';
import { LISTA_ESPALDAS, LISTA_TRAJES, ropaSana } from './ropa';
import { LISTA_MAPAS, type ClaveMapa } from './mundo';
import { CADA_JEFE, DUREZAS, LISTA_DUREZAS, LISTA_MODOS, type Reglas } from './modos';

/** Lo mejor que has hecho en un mapa, un modo y una dificultad. */
export interface Marca { llego: number; gano: number; veces: number }
export type ClaveMarca = `${ClaveMapa}:${Reglas['modo']}:${Reglas['dureza']}`;
export const marcaDe = (m: ClaveMapa, r: Reglas): ClaveMarca => `${m}:${r.modo}:${r.dureza}`;
export interface Progreso { v: 1; marcas: Partial<Record<ClaveMarca, Marca>>; hierro: number; /** Nivel de cada arma que ya es tuya. */ armas: Partial<Record<ClaveArma, number>>; mods: ClaveMod[]; /** Lo que lleva puesto cada arma. */ puesto: Partial<Record<ClaveArma, ClaveMod[]>>; lleva: Record<Oficio, ClaveArma>; xp: Record<Oficio, number>; ramas: Record<Oficio, ClaveRama[]>; /** Logros, cuaderno, ropa y noches del día. */ hoja: Hoja }
const por = <T>(f: (o: Oficio) => T) => Object.fromEntries(LISTA_OFICIOS.map((o) => [o, f(o)])) as Record<Oficio, T>;
export const progresoNuevo = (): Progreso => ({ v: 1, marcas: {}, hierro: 0, armas: Object.fromEntries(LISTA_OFICIOS.map((o) => [armasDe(o)[0], 1])), mods: [], puesto: {}, lleva: por((o) => armasDe(o)[0]), xp: por(() => 0), ramas: por(() => []), hoja: hojaNueva() });
/** Todo abierto, para probar. No toca lo que de verdad tienes. */
export const progresoLleno = (): Progreso => ({ ...progresoNuevo(), hierro: 9999, armas: Object.fromEntries(LISTA_ARMAS.map((k) => [k, NIVEL_ARMA])), mods: [...LISTA_MODS], xp: por(() => 99999), hoja: { ...hojaNueva(), logros: [...LISTA_LOGROS] } });

/** Nivel de clase, del 1 al 13: cada uno da un punto para el árbol, que se llena con 12. */
export const NIVEL_CLASE = 13, xpPara = (n: number) => 60 + 25 * (n - 1);
export function nivelClase(xp: number): { nivel: number; va: number; falta: number } { let n = 1; while (n < NIVEL_CLASE && xp >= xpPara(n)) { xp -= xpPara(n); n++; } return { nivel: n, va: n === NIVEL_CLASE ? 0 : xp, falta: n === NIVEL_CLASE ? 0 : xpPara(n) }; }
export const puntos = (p: Progreso, o: Oficio) => nivelClase(p.xp[o]).nivel - 1 - p.ramas[o].reduce((a, k) => a + costoRama(k), 0);

/** Lo que deja una noche. Perder también paga: siempre se avanza algo. */
export function paga(oleada: number, gana: boolean, bajas: number, r?: Reglas): { hierro: number; xp: number } {
	const pasadas = gana ? oleada : oleada - 1, k = r ? DUREZAS[r.dureza].paga : 1, jefes = r?.modo === 'desvelo' ? Math.floor(pasadas / CADA_JEFE) : 0;
	return { hierro: Math.round((8 * pasadas + bajas * 0.2 + (gana ? 50 : 0) + 20 * jefes) * k), xp: Math.round((14 * pasadas + bajas * 0.25 + (gana ? 60 : 0) + 24 * jefes) * k) };
}
/** Anota la noche en su marca. Devuelve si es la mejor que has hecho ahí. */
export function anotar(p: Progreso, k: ClaveMarca, llego: number, gana: boolean): boolean {
	const m = p.marcas[k] ?? { llego: 0, gano: 0, veces: 0 }, mejor = llego > m.llego || (gana && !m.gano);
	p.marcas[k] = { llego: Math.max(m.llego, llego), gano: m.gano + (gana ? 1 : 0), veces: m.veces + 1 }; return mejor;
}

/** Lo guardado, visto como lo preguntan los logros. */
export const llevaDe = (p: Progreso): Lleva => ({ ...p.hoja, gano: (m, modo, dureza) => LISTA_MODOS.filter((x) => !modo || x === modo).reduce((a, x) => a + LISTA_DUREZAS.filter((d) => !dureza || d === dureza).reduce((b, d) => b + (p.marcas[marcaDe(m, { modo: x, dureza: d })]?.gano ?? 0), 0), 0), nivelClase: Math.max(...LISTA_OFICIOS.map((o) => nivelClase(p.xp[o]).nivel)), nivelArma: Math.max(...Object.values(p.armas)) });
/** Cierra la noche en la hoja: el cuaderno, los días y los logros que se cumplen. Se llama con la marca y la paga ya puestas. */
export function cerrarNoche(p: Progreso, n: Noche): ClaveLogro[] {
	const h = p.hoja; for (const c of LISTA_MUERTOS) if (n.cayeron[c]) h.visto[c] = (h.visto[c] ?? 0) + n.cayeron[c]!; if (n.gana && !h.con.includes(n.oficio)) h.con.push(n.oficio);
	if (n.dia && n.dia !== h.dias.ultimo) { h.dias.ultimo = n.dia; h.dias.van++; h.dias.mejor = 0; } if (n.dia) h.dias.mejor = Math.max(h.dias.mejor, n.gana ? 99 : n.llego);
	const l: ClaveLogro[] = []; for (const k of nuevos(llevaDe(p), n)) { h.logros.push(k); l.push(k); const da = logro(k).da; if ('hierro' in da) p.hierro += da.hierro; } return l;
}
/** El final se ve una vez, al completar los cuatro mapas. */
export const tocaFinal = (p: Progreso) => !p.hoja.final && LISTA_MAPAS.every((m) => llevaDe(p).gano(m) > 0);
/** Ponerse o quitarse algo del ropero. */
export function vestirse(p: Progreso, o: Oficio, q: { traje?: string; espalda?: string; cuerpo?: Genero }): string {
	const r = p.hoja.ropa[o]; if (q.cuerpo) r.cuerpo = q.cuerpo; const hay = ropero(p.hoja.logros); if (q.traje !== undefined) { const t = LISTA_TRAJES.find((k) => k === q.traje); if (q.traje && (!t || !hay.trajes.includes(t))) return 'Todavía no te lo ganas'; r.traje = r.traje === t ? '' : (t ?? ''); }
	if (q.espalda !== undefined) { const e = LISTA_ESPALDAS.find((k) => k === q.espalda); if (q.espalda && (!e || !hay.espaldas.includes(e))) return 'Todavía no te lo ganas'; r.espalda = r.espalda === e ? '' : (e ?? ''); } return '';
}
function hojaSana(d: unknown): Hoja {
	const b = hojaNueva(), q = (d && typeof d === 'object' ? d : {}) as Partial<Hoja>, num = (x: unknown, m: number) => (typeof x === 'number' && Number.isFinite(x) ? Math.max(0, Math.min(m, Math.round(x))) : 0);
	b.logros = Array.isArray(q.logros) ? LISTA_LOGROS.filter((k) => q.logros!.includes(k)) : []; for (const c of LISTA_MUERTOS) { const n = num(q.visto?.[c], 1e6); if (n) b.visto[c] = n; } b.con = Array.isArray(q.con) ? LISTA_OFICIOS.filter((o) => q.con!.includes(o)) : [];
	b.dias = { ultimo: typeof q.dias?.ultimo === 'string' && /^\d{4}-\d\d-\d\d$/.test(q.dias.ultimo) ? q.dias.ultimo : '', van: num(q.dias?.van, 9999), mejor: num(q.dias?.mejor, 99) }; b.final = q.final === true;
	const hay = ropero(b.logros); for (const o of LISTA_OFICIOS) { const r = ropaSana(q.ropa?.[o]); b.ropa[o] = { traje: r.traje && hay.trajes.includes(r.traje) ? r.traje : '', espalda: r.espalda && hay.espaldas.includes(r.espalda) ? r.espalda : '', ...(r.cuerpo ? { cuerpo: r.cuerpo } : {}) }; } return b;
}

// Cada compra devuelve por qué no, o vacío si se hizo.
const pagar = (p: Progreso, n: number) => { if (p.hierro < n) return `Te faltan ${n - p.hierro} de hierro`; p.hierro -= n; return ''; };
export function comprarArma(p: Progreso, k: ClaveArma) { if (p.armas[k]) return 'Ya es tuya'; const no = pagar(p, ARMAS[k].precio); if (!no) { p.armas[k] = 1; p.lleva[ARMAS[k].oficio] = k; } return no; }
export function subirArma(p: Progreso, k: ClaveArma) { const n = p.armas[k]; if (!n) return 'Primero cómprala'; if (n >= NIVEL_ARMA) return 'Ya está al máximo'; const no = pagar(p, costoNivel(n)); if (!no) p.armas[k] = n + 1; return no; }
export function comprarMod(p: Progreso, k: ClaveMod) { if (p.mods.includes(k)) return 'Ya es tuya'; const no = pagar(p, MODS[k].precio); if (!no) p.mods.push(k); return no; }
/** Pone o quita. Si no hay puesto, cambia la más vieja. */
export function ponerMod(p: Progreso, a: ClaveArma, k: ClaveMod) {
	const n = puestos(p.armas[a] ?? 0), l = p.puesto[a] ?? []; if (!p.mods.includes(k)) return 'Primero cómprala'; if (!leQueda(a, k)) return 'No le queda a esta arma'; if (!n) return 'Sube el arma al nivel 2 para ponerle algo';
	p.puesto[a] = l.includes(k) ? l.filter((x) => x !== k) : [...l, k].slice(-n); return '';
}
export function abrirRama(p: Progreso, k: ClaveRama) {
	const q = RAMAS[k], l = p.ramas[q.oficio]; if (l.includes(k)) return 'Ya la tienes';
	if (LISTA_RAMAS.some((x) => RAMAS[x].oficio === q.oficio && RAMAS[x].rama === q.rama && RAMAS[x].paso < q.paso && !l.includes(x))) return 'Abre primero la de antes'; if (puntos(p, q.oficio) < costoRama(k)) return 'Te faltan puntos: juega con esta clase'; l.push(k); return '';
}
export const reiniciarRamas = (p: Progreso, o: Oficio) => { p.ramas[o] = []; };
export function equipoDe(p: Progreso, o: Oficio): Equipo { const a = p.lleva[o]; return equipoSano(o, { arma: a, nivel: p.armas[a] ?? 1, mods: p.puesto[a] ?? [], ramas: p.ramas[o], ropa: p.hoja.ropa[o] }); }

/** Lee lo guardado sin creerle: lo que no cuadre vuelve a su sitio. */
export function progresoSano(d: unknown): Progreso {
	const b = progresoNuevo(), q = (d && typeof d === 'object' ? d : {}) as Partial<Progreso>, num = (x: unknown, m: number) => (typeof x === 'number' && Number.isFinite(x) ? Math.max(0, Math.min(m, Math.round(x))) : 0);
	b.hierro = num(q.hierro, 99999); for (const k of LISTA_ARMAS) { const n = num(q.armas?.[k], NIVEL_ARMA); if (n) b.armas[k] = n; const l = q.puesto?.[k]; if (Array.isArray(l) && b.armas[k]) b.puesto[k] = modsDe(k).filter((m) => l.includes(m)).slice(0, puestos(b.armas[k]!)); }
	for (const a of LISTA_MAPAS) for (const modo of LISTA_MODOS) for (const dureza of LISTA_DUREZAS) { const k = marcaDe(a, { modo, dureza }), m = q.marcas?.[k]; if (m && num(m.veces, 99999)) b.marcas[k] = { llego: num(m.llego, 255), gano: num(m.gano, 99999), veces: num(m.veces, 99999) }; }
	b.mods = Array.isArray(q.mods) ? LISTA_MODS.filter((m) => q.mods!.includes(m)) : [];
	for (const o of LISTA_OFICIOS) { b.xp[o] = num(q.xp?.[o], 99999); const a = q.lleva?.[o]; if (a && armasDe(o).includes(a) && b.armas[a]) b.lleva[o] = a; b.ramas[o] = equipoSano(o, { ramas: q.ramas?.[o] }).ramas; if (puntos(b, o) < 0) b.ramas[o] = []; }
	b.hoja = hojaSana(q.hoja); return b;
}
/** Lo de dos aparatos en uno: lo mejor de cada lado. El hierro no se suma: queda el de quien más ha jugado. */
export function juntar(a: Progreso, b: Progreso): Progreso {
	const jugado = (p: Progreso) => LISTA_OFICIOS.reduce((n, o) => n + p.xp[o], 0), [m, n] = jugado(b) > jugado(a) ? [b, a] : [a, b], r = progresoSano(JSON.parse(JSON.stringify(m)));
	for (const k of LISTA_ARMAS) { const v = Math.max(m.armas[k] ?? 0, n.armas[k] ?? 0); if (v) r.armas[k] = v; r.puesto[k] ??= n.puesto[k]; } r.mods = LISTA_MODS.filter((k) => m.mods.includes(k) || n.mods.includes(k));
	for (const o of LISTA_OFICIOS) if (n.xp[o] > m.xp[o]) { r.xp[o] = n.xp[o]; r.ramas[o] = [...n.ramas[o]]; r.lleva[o] = n.lleva[o]; }
	for (const o of LISTA_OFICIOS) if (!r.hoja.ropa[o].cuerpo && n.hoja.ropa[o].cuerpo) r.hoja.ropa[o].cuerpo = n.hoja.ropa[o].cuerpo;
	for (const [k, q] of Object.entries(n.marcas) as [ClaveMarca, Marca][]) { const d = r.marcas[k]; r.marcas[k] = d ? { llego: Math.max(d.llego, q.llego), gano: Math.max(d.gano, q.gano), veces: Math.max(d.veces, q.veces) } : { ...q }; }
	const h = r.hoja, x = n.hoja; h.logros = LISTA_LOGROS.filter((k) => h.logros.includes(k) || x.logros.includes(k)); h.con = LISTA_OFICIOS.filter((o) => h.con.includes(o) || x.con.includes(o)); h.final ||= x.final;
	for (const k of LISTA_MUERTOS) { const v = Math.max(h.visto[k] ?? 0, x.visto[k] ?? 0); if (v) h.visto[k] = v; } if (x.dias.ultimo > h.dias.ultimo) h.dias = { ...x.dias, van: Math.max(h.dias.van, x.dias.van) }; else h.dias.van = Math.max(h.dias.van, x.dias.van);
	return progresoSano(r);
}
