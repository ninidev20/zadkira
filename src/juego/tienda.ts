// La cuenta y la compra viven en ninidev20.dev/cuenta, una sola para todos los juegos. En el sitio el juego va
// de demo (el dueño, 29 dic 2026), salvo para quien lo tenga en su cuenta. Mientras allá no se venda, dice
// «Muy pronto» y no se puede comprar. Aquí no se cobra nada ni pasa ninguna tarjeta.
import { LLAVE } from '../nombre';
import type { Oficio } from '../nucleo/datos';
import type { ClaveMapa } from '../nucleo/mundo';
import type { ClaveModo, Dureza } from '../nucleo/modos';
import { juntar, progresoSano, type Progreso } from '../nucleo/progreso';

export interface Tienda { precio: string; pronto: boolean }
export interface Cuenta { nombre: string; comprado: boolean }
/** Una noche entera con su jefe, y todo lo del taller de dos clases, solo, con amigos o con gente. Nunca corta a media partida. */
export const DEMO = { mapas: ['plaza'] as ClaveMapa[], oficios: ['herrera', 'electricista'] as Oficio[], modos: ['noche'] as ClaveModo[], durezas: ['tranquila', 'normal'] as Dureza[] };
/** Lo que se dice mientras el sitio no lo venda: sin precio y sin botón. */
const PRONTO: Tienda = { precio: '', pronto: true };
const JUEGO = 'zadkira', API = '/cuenta/api/', YA = LLAVE + ':tienda';
/** `volver` hace que el sitio regrese aquí al terminar de entrar. */
export const ENTRAR = `/cuenta?volver=${JUEGO}`, CUENTA = '/cuenta', COMPRAR = `/cuenta?comprar=${JUEGO}`;
/** Donde están todos los juegos de NiniDev20. */
export const CASA = '/recreo/';
/** Solo el sitio tiene cuenta: la página suelta y la de prueba van completas. */
export const enSitio = () => typeof location === 'object' && /^\/zadkira(\/|$)/.test(location.pathname);

export interface Noticia { tienda: Tienda | null; cuenta: Cuenta | null; hay: boolean }
const NADA: Noticia = { tienda: null, cuenta: null, hay: false };
/** Lo último que se supo: así nadie ve candados que no le tocan, ni al revés, mientras contesta el sitio. */
export function recordar(): Noticia { if (!enSitio()) return NADA; const nuevo = { ...NADA, tienda: PRONTO, hay: true }; try { const d = JSON.parse(localStorage.getItem(YA) ?? 'null') as Noticia | null; return d && typeof d === 'object' ? { ...nuevo, ...d } : nuevo; } catch { return nuevo; } }
/** Pregunta en el sitio. Nulo si no contestó: se sigue con lo último que se supo. */
export async function preguntar(): Promise<Noticia | null> {
	if (!enSitio()) return null;
	try {
		const r = await fetch(API + 'yo'); if (!r.ok || !r.headers.get('content-type')?.includes('json')) return null;
		const d = (await r.json()) as { ventas?: Record<string, { precio?: unknown; pronto?: unknown } | undefined>; cuenta?: { nombre?: unknown; juegos?: unknown } | null; puertas?: Record<string, unknown> }, v = d.ventas?.[JUEGO];
		const n: Noticia = { tienda: v ? { precio: String(v.precio ?? ''), pronto: v.pronto === true } : PRONTO, cuenta: d.cuenta ? { nombre: String(d.cuenta.nombre ?? ''), comprado: Array.isArray(d.cuenta.juegos) && d.cuenta.juegos.includes(JUEGO) } : null, hay: Object.values(d.puertas ?? {}).some(Boolean) };
		try { localStorage.setItem(YA, JSON.stringify(n)); } catch { /* sin guardar */ } return n;
	} catch { return null; }
}

const mandar = (datos: Progreso, version: number) => fetch(API + 'partida', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ juego: JUEGO, datos, version }), /* Llega aunque la página se esté cerrando. */ keepalive: true });
let version = 0;
/** Junta lo de este aparato con lo de la cuenta y deja el resultado en los dos. Nulo si no se pudo. */
export async function sincronizar(p: Progreso): Promise<Progreso | null> {
	try {
		for (let i = 0; i < 3; i++) {
			const r = await fetch(`${API}partida?juego=${JUEGO}`); if (!r.ok) return null;
			const n = (await r.json()) as { datos: unknown; version: number }, junto = n.datos ? juntar(p, progresoSano(n.datos)) : p, s = await mandar(junto, n.version);
			if (s.ok) { version = ((await s.json()) as { version: number }).version; return junto; }
			// Otro aparato guardó en medio: se vuelve a leer.
			if (s.status !== 409) return null;
		}
	} catch { /* sin red queda en el navegador */ }
	return null;
}
/** Guarda sin leer primero. Si otro aparato se adelantó, junta y devuelve lo que quedó. */
export async function subir(p: Progreso): Promise<Progreso | null> {
	try { const r = await mandar(p, version); if (r.ok) { version = ((await r.json()) as { version: number }).version; return null; } return r.status === 409 ? await sincronizar(p) : null; } catch { return null; }
}
