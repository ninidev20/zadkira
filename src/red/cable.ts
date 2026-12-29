// Lo que viaja entre el navegador y el servidor. Lo que pasa muchas veces por segundo va en binario;
// lo que pasa de vez en cuando (entrar, quién está, empezar) va en JSON.
import type { Equipo } from '../nucleo/armas';
import type { ClaveMapa } from '../nucleo/mundo';
import type { Reglas } from '../nucleo/modos';
import { esJefe, LISTA_MUERTOS, TODAS_OBRAS, type Oficio } from '../nucleo/datos';
import { LISTA_MEJORAS } from '../nucleo/mejoras';
import type { Muerto } from '../nucleo/muertos';
import type { Farol } from '../nucleo/procesion';
import { QUE, type Aviso, type Entrada, type Evento, type Jugador, type Nube, type Obra, type Olla, type Partida, type Vuelo } from '../nucleo/partida';

/** Sube cada vez que cambia lo que viaja: una página vieja se entera y pide recargar. */
export const VERSION = 11;
/** Cada cuántos tics sale una foto de la partida, y cada cuántas fotos van las obras. */
export const CADA = 3, OBRAS_CADA = 4, GENTE = 4;
export const TIPO = { entradas: 1, foto: 2, eco: 3 } as const;

export class Escribe {
	private v: DataView; private b: Uint8Array; n = 0;
	constructor(tam = 2048) { this.b = new Uint8Array(tam); this.v = new DataView(this.b.buffer); }
	private cabe(k: number) { if (this.n + k <= this.b.length) return; const b = new Uint8Array(this.b.length * 2 + k); b.set(this.b); this.b = b; this.v = new DataView(b.buffer); }
	u8(x: number) { this.cabe(1); this.v.setUint8(this.n, Math.max(0, Math.min(255, Math.round(x)))); this.n += 1; }
	u16(x: number) { this.cabe(2); this.v.setUint16(this.n, Math.max(0, Math.min(65535, Math.round(x)))); this.n += 2; }
	i16(x: number) { this.cabe(2); this.v.setInt16(this.n, Math.max(-32767, Math.min(32767, Math.round(x)))); this.n += 2; }
	u32(x: number) { this.cabe(4); this.v.setUint32(this.n, x); this.n += 4; }
	f32(x: number) { this.cabe(4); this.v.setFloat32(this.n, x); this.n += 4; }
	trozo(o: Uint8Array) { this.cabe(o.length); this.b.set(o, this.n); this.n += o.length; }
	sacar(): Uint8Array<ArrayBuffer> { return this.b.slice(0, this.n) as Uint8Array<ArrayBuffer>; }
}
export class Lee {
	private v: DataView; n = 0;
	constructor(b: ArrayBuffer | Uint8Array) { this.v = b instanceof Uint8Array ? new DataView(b.buffer, b.byteOffset, b.byteLength) : new DataView(b); }
	get queda() { return this.v.byteLength - this.n; }
	u8() { return this.v.getUint8(this.n++); }
	u16() { const x = this.v.getUint16(this.n); this.n += 2; return x; }
	i16() { const x = this.v.getInt16(this.n); this.n += 2; return x; }
	u32() { const x = this.v.getUint32(this.n); this.n += 4; return x; }
	f32() { const x = this.v.getFloat32(this.n); this.n += 4; return x; }
}

// ── Cómo viaja cada cosa ──────────────────────────────────────────────────────────────────────────
/** Un campo y su forma: b un byte, s dos bytes, f exacto, m centímetros, g un giro, l sí o no. */
type Forma = 'b' | 's' | 'f' | 'm' | 'g' | 'l';
type Lista<T> = readonly (readonly [keyof T & string, Forma])[];
const G = 65536 / (Math.PI * 2), giro = (x: number) => ((Math.round(x * G) % 65536) + 65536) % 65536;
function pon<T>(w: Escribe, o: T, l: Lista<T>) {
	for (const [k, f] of l) { const x = Number(o[k]); if (f === 'b' || f === 'l') w.u8(x); else if (f === 's') w.u16(x); else if (f === 'f') w.f32(x); else if (f === 'm') w.i16(x * 100); else w.u16(giro(x)); }
}
function saca<T>(r: Lee, l: Lista<T>): T {
	const o: Record<string, unknown> = {};
	for (const [k, f] of l) o[k] = f === 'b' ? r.u8() : f === 'l' ? r.u8() === 1 : f === 's' ? r.u16() : f === 'f' ? r.f32() : f === 'm' ? r.i16() / 100 : r.u16() / G;
	return o as T;
}
const JUGADOR: Lista<Jugador> = [['id', 's'], ['x', 'f'], ['z', 'f'], ['vx', 'f'], ['vz', 'f'], ['ix', 'f'], ['iz', 'f'], ['ex', 'f'], ['ez', 'f'], ['at', 'f'], ['abre', 'f'], ['giro', 'g'], ['alza', 'f'], ['vida', 'f'], ['vidaMax', 's'], ['sazon', 's'], ['escudo', 's'], ['derribo', 's'], ['ayuda', 's'], ['fuera', 'l'], ['velas', 'b'], ['clavos', 's'], ['listo', 'l'], ['accion', 'b'], ['combo', 'b'], ['cadena', 'b'], ['pide', 'b'], ['congela', 'b'], ['limpio', 'b'], ['dolor', 'b'], ['esquive', 'b'], ['cargas', 'b'], ['vuelve', 's'], ['e2', 's'], ['e3', 's'], ['balas', 'b'], ['recarga', 'b'], ['enfria', 'b'], ['cuenta', 's'], ['bajas', 's'], ['salto', 'b'], ['brio', 'b'], ['terca', 's']];
const MUERTO: Lista<Muerto> = [['id', 's'], ['x', 'm'], ['z', 'm'], ['vx', 'm'], ['vz', 'm'], ['giro', 'g'], ['vida', 'f'], ['vidaMax', 's'], ['lapida', 'b'], ['sale', 'b'], ['ataca', 'b'], ['aturde', 'b'], ['congela', 'b'], ['brinca', 'b']];
/** Lo que solo llevan los jefes. */
const JEFE: Lista<Muerto> = [['plan', 'b'], ['pt', 'b'], ['rendido', 's'], ['furia', 'l']];
const OBRA: Lista<Obra> = [['id', 's'], ['x', 'm'], ['z', 'm'], ['g', 'b'], ['vida', 's'], ['vidaMax', 's'], ['giro', 'g'], ['carga', 's'], ['de', 's']];
const VUELO: Lista<Vuelo> = [['id', 's'], ['clase', 'b'], ['x', 'm'], ['y', 'm'], ['z', 'm']];
const AVISO: Lista<Aviso> = [['clase', 'b'], ['x', 'm'], ['z', 'm'], ['giro', 'g'], ['r', 'm'], ['ancho', 'm'], ['t', 'b'], ['dura', 'b']];
const OLLA: Lista<Olla> = [['id', 's'], ['x', 'm'], ['z', 'm'], ['t', 's']];
const NUBE: Lista<Nube> = [['id', 's'], ['clase', 'b'], ['x', 'm'], ['z', 'm'], ['r', 'm'], ['t', 's'], ['dura', 's']];
const FAROL: Lista<Farol> = [['vida', 'f'], ['x', 'm'], ['z', 'm'], ['lleva', 's'], ['prende', 's'], ['alza', 's']];
const EVENTO: Lista<Evento> = [['a', 's'], ['x', 'm'], ['y', 'm'], ['z', 'm'], ['u', 'm'], ['w', 'm']];
const FASES: Partida['fase'][] = ['prepara', 'pelea', 'gana', 'pierde'];

export type EventoCon = Evento & { t: number };
export type JugadorFoto = Omit<Jugador, 'nombre' | 'bot' | 'oficio' | 'hecho' | 'equipo' | 'firme'>;
export interface Foto { t: number; /** Última entrada mía que ya cuenta. */ ya: number; fase: Partida['fase']; oleada: number; reloj: number; farol: Omit<Farol, 'max'>; cola: number; jugadores: JugadorFoto[]; muertos: Muerto[]; obras: Obra[] | null; vuelos: Vuelo[]; avisos: Aviso[]; ollas: Olla[]; nubes: Nube[]; juegos: { t: number; enfria: number; de: number }[]; eventos: EventoCon[] }

/** La parte que es igual para todos. Cada quien recibe delante su propio acuse. */
export function escribirFoto(p: Partida, eventos: EventoCon[], obras: boolean): Uint8Array {
	const w = new Escribe();
	w.u8(FASES.indexOf(p.fase)); w.u8(p.oleada); w.u16(Math.max(0, p.reloj)); pon(w, p.farol, FAROL); w.u16(p.cola.length);
	w.u8(p.jugadores.length); for (const j of p.jugadores) { pon(w, j, JUGADOR); const m = Object.entries(j.mejoras); w.u8(m.length); for (const [k, n] of m) { w.u8(LISTA_MEJORAS.indexOf(k as never)); w.u8(n!); } w.u8(j.ofrece.length); for (const k of j.ofrece) w.u8(LISTA_MEJORAS.indexOf(k)); }
	w.u8(p.muertos.length); for (const z of p.muertos) { w.u8(LISTA_MUERTOS.indexOf(z.clase)); pon(w, z, MUERTO); w.u8(Math.min(255, p.t - z.dolio)); w.u8((z.quema > 0 ? 1 : 0) | (z.veneno > 0 ? 2 : 0) | (z.sangra > 0 ? 4 : 0) | (z.dormido > 0 ? 8 : 0) | (z.lento > 6 ? 16 : 0) | (z.red > 0 ? 32 : 0) | (z.moja > 0 ? 64 : 0) | (z.oculto ? 128 : 0)); w.u8((z.hielo > 0 ? 1 : 0) | (z.llama > 0 ? (z.tras < 0 ? 4 : 2) : 0) | (z.alumbra > 0 ? 8 : 0) | (z.globos << 4)); if (esJefe(z.clase)) pon(w, z, JEFE); }
	w.u8(obras ? 1 : 0); if (obras) { w.u8(p.obras.length); for (const o of p.obras) { w.u8(TODAS_OBRAS.indexOf(o.clase)); pon(w, o, OBRA); } }
	w.u8(p.vuelos.length); for (const v of p.vuelos) pon(w, v, VUELO);
	w.u8(p.avisos.length); for (const a of p.avisos) pon(w, a, AVISO);
	w.u8(p.ollas.length); for (const o of p.ollas) pon(w, o, OLLA);
	w.u8(p.nubes.length); for (const n of p.nubes) pon(w, n, NUBE);
	w.u8(p.juegos.length); for (const q of p.juegos) { w.u16(q.t); w.u16(q.enfria); w.u16(q.de); }
	w.u16(eventos.length); for (const e of eventos) { w.u8(QUE.indexOf(e.q)); w.u8(p.t - e.t); w.i16(e.b); pon(w, e, EVENTO); }
	return w.sacar();
}
export function conAcuse(t: number, ya: number, cuerpo: Uint8Array) { const w = new Escribe(cuerpo.length + 7); w.u8(TIPO.foto); w.u32(t); w.u16(ya); w.trozo(cuerpo); return w.sacar(); }
const raros = (m: number) => ({ hielo: m & 1 ? 9 : 0, llama: m & 6 ? 9 : 0, tras: m & 4 ? -1 : 0, alumbra: m & 8 ? 9 : 0, globos: (m >> 4) & 3 });
/** Lee una foto; el primer byte (el tipo) ya se leyó. */
export function leerFoto(r: Lee): Foto {
	const t = r.u32(), ya = r.u16(), n = <T>(k: number, f: () => T) => Array.from({ length: k }, f);
	const f: Foto = { t, ya, fase: FASES[r.u8()], oleada: r.u8(), reloj: r.u16(), farol: saca<Farol>(r, FAROL), cola: r.u16(), jugadores: [], muertos: [], obras: null, vuelos: [], avisos: [], ollas: [], nubes: [], juegos: [], eventos: [] };
	f.jugadores = n(r.u8(), () => { const j = saca<JugadorFoto>(r, JUGADOR as Lista<JugadorFoto>); j.mejoras = Object.fromEntries(n(r.u8(), () => [LISTA_MEJORAS[r.u8()], r.u8()])); j.ofrece = n(r.u8(), () => LISTA_MEJORAS[r.u8()]); return j; });
	f.muertos = n(r.u8(), () => { const clase = LISTA_MUERTOS[r.u8()], z = saca<Muerto>(r, MUERTO); z.clase = clase; z.dolio = t - r.u8(); const m = r.u8(), si = (b: number) => (m & b ? 9 : 0); Object.assign(z, { quema: si(1), veneno: si(2), sangra: si(4), dormido: si(8), lento: si(16), red: si(32), moja: si(64), oculto: (m & 128) > 0, quieto: 0, frio: 0, ...raros(r.u8()), mal: 0, clavos: 0, ix: 0, iz: 0, contra: 0, obra: 0, enfria: 0, aire: 1, atasco: 0, ax: 0, az: 0, ultimo: 0, plan: 0, pt: 0, aguante: 0, rendido: 0, furia: false, descansa: 0, vueltas: 0 }); if (esJefe(clase)) Object.assign(z, saca<Muerto>(r, JEFE)); return z; });
	if (r.u8()) f.obras = n(r.u8(), () => { const clase = TODAS_OBRAS[r.u8()]; return { ...saca<Obra>(r, OBRA), clase, enfria: 0, pua: 0, rapida: 0 }; });
	f.vuelos = n(r.u8(), () => ({ ...saca<Vuelo>(r, VUELO), vx: 0, vy: 0, vz: 0, vive: 9, rebota: 0, de: 0, ya: [], dano: 0 }));
	f.avisos = n(r.u8(), () => saca<Aviso>(r, AVISO)); f.ollas = n(r.u8(), () => saca<Olla>(r, OLLA)); f.nubes = n(r.u8(), () => ({ ...saca<Nube>(r, NUBE), de: 0, k: 1 })); f.juegos = n(r.u8(), () => ({ t: r.u16(), enfria: r.u16(), de: r.u16() }));
	f.eventos = n(r.u16(), () => { const q = QUE[r.u8()], hace = r.u8(), b = r.i16(); return { ...saca<Evento>(r, EVENTO), q, b, t: t - hace }; });
	return f;
}

// ── Entradas ──────────────────────────────────────────────────────────────────────────────────────
export interface Orden { n: number; e: Entrada }
const BITS = ['atacar', 'segundo', 'habilidad', 'esquivar', 'recargar', 'listo', 'cargar'] as const;
/** Deja la entrada como va a llegar: el navegador adelanta con esto mismo y así no se desvía del servidor. */
export function redondear(e: Entrada): Entrada { return { ...e, x: Math.round(e.x * 100) / 100, z: Math.round(e.z * 100) / 100, giro: giro(e.giro) / G, alza: Math.round(e.alza * 1e4) / 1e4 }; }
export function escribirEntradas(l: Orden[]): Uint8Array<ArrayBuffer> {
	const w = new Escribe(16 + l.length * 16); w.u8(TIPO.entradas); w.u8(l.length);
	for (const { n, e } of l) {
		w.u16(n); w.u32(Math.max(0, e.visto ?? 0)); w.i16(e.x * 100); w.i16(e.z * 100); w.u16(giro(e.giro)); w.i16(e.alza * 1e4);
		w.u8(BITS.reduce((a, k, i) => a | (e[k] ? 1 << i : 0), 0)); w.u8((e.obra & 7) | ((e.og & 1) << 3) | ((e.elige + 1) << 4)); if (e.obra) { w.i16(e.ox * 100); w.i16(e.oz * 100); }
	}
	return w.sacar();
}
/** Lee entradas ajenas: nada de lo que llega se cree sin pasarlo por aquí. */
export function leerEntradas(r: Lee): Orden[] {
	const k = Math.min(32, r.u8()), l: Orden[] = [];
	for (let i = 0; i < k; i++) {
		const n = r.u16(), visto = r.u32(); let x = r.i16() / 100, z = r.i16() / 100; const g = r.u16() / G, alza = Math.max(-1.2, Math.min(1.2, r.i16() / 1e4)), b = r.u8(), c = r.u8(), m = Math.hypot(x, z);
		if (m > 1.001) { x /= m; z /= m; }
		const e = { x, z, giro: g, alza, visto, obra: c & 7, og: (c >> 3) & 1, elige: ((c >> 4) & 3) - 1, ox: 0, oz: 0 } as Entrada;
		BITS.forEach((q, j) => { e[q] = !!(b & (1 << j)); }); if (e.obra) { e.ox = r.i16() / 100; e.oz = r.i16() / 100; } l.push({ n, e });
	}
	return l;
}

// ── De vez en cuando, en JSON ─────────────────────────────────────────────────────────────────────
export interface Quien { id: number; nombre: string; oficio: Oficio; equipo: Equipo; bot: boolean; esta: boolean; /** En la espera de una sala con gente: ya quiere arrancar. */ listo: boolean }
export type DeAqui = { q: 'hola'; v: number; nombre: string; oficio: Oficio; equipo: Equipo; llave: string } | { q: 'oficio'; oficio: Oficio; equipo: Equipo; nombre?: string } | { q: 'reglas'; mapa: ClaveMapa; reglas: Reglas; llenar: boolean } | { q: 'empezar' } | { q: 'otra' } | { q: 'sena'; n: number };
export type DeAlla = { q: 'sala'; codigo: string; publica: boolean; mapa: ClaveMapa; reglas: Reglas; /** Los puestos libres los cubren compañeros del juego. */ llenar: boolean; estado: 'espera' | 'jugando' | 'fin'; yo: number; manda: number; gente: Quien[]; /** Segundos para que arranque sola; -1 si espera a quien la hizo. */ falta: number } | { q: 'empieza'; mapa: ClaveMapa; reglas: Reglas; semilla: number; gente: Quien[]; yo: number; /** Campanada por la que va, si ya había empezado. */ va: number } | { q: 'cambia'; gente: Quien[]; llega: number } | { q: 'sena'; de: number; n: number } | { q: 'no'; porque: 'llena' | 'vieja' | 'empezada' };
/** Los nombres son lo único que un desconocido ve de otro: cortos y sin nada raro. */
export function limpiarNombre(s: unknown): string { const n = (typeof s === 'string' ? s : '').normalize('NFC').replace(/[^\p{L}\p{N} _.-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14); return n && !FEAS.test(pelado(n)) ? n : 'Vecino'; }
const pelado = (n: string) => n.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/0/g, 'o').replace(/[1!]/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/[^a-z]/g, '');
/** Lo más grosero, para que nadie se lo encuentre en letras grandes. No pretende atajarlo todo. */
const FEAS = /put[ao](s|$)|verga(s|$)|mierda|pendej|maric(a|on)(s|$)|culo(s|$)|chinga|cabron|violador|nazi(s|$)|hitler|nigg|faggot|fuck|cunt|bitch|rapist/;
/** Las señas rápidas: lo único que un desconocido te puede decir. Van por número. */
export const SENAS_RAPIDAS = ['¡Vengan aquí!', '¡Ayuda!', '¡Al farol!', '¡Gracias!'] as const;
export const NOMBRES_SENAS = ['Aquí', 'Ayuda', 'Al farol', 'Gracias'] as const;
export const LETRAS = 'abcdefghjkmnpqrstuvwxyz23456789';
/** Las salas públicas empiezan por q: así cualquiera sabe qué es una sala con solo ver su código. */
export const esPublica = (c: string) => c[0] === 'q';
export function codigoNuevo(publica = false) { const b = crypto.getRandomValues(new Uint8Array(6)), c = [...b].map((x) => LETRAS[x % LETRAS.length]).join(''); return publica ? 'q' + c.slice(1) : c[0] === 'q' ? 'z' + c.slice(1) : c; }
export const esCodigo = (s: string) => /^[a-z2-9]{6}$/.test(s);
