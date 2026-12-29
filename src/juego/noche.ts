// La noche a medias: al empezar cada preparación se guarda, y si la pestaña se cierra se sigue desde ahí.
import { LLAVE } from '../nombre';
import { equipoSano } from '../nucleo/armas';
import { LISTA_OFICIOS, TODAS_OBRAS, type Oficio } from '../nucleo/datos';
import { LISTA_MEJORAS } from '../nucleo/mejoras';
import { reglasSanas, type Reglas } from '../nucleo/modos';
import { LISTA_MAPAS, type ClaveMapa, type Mundo } from '../nucleo/mundo';
import { colocar } from '../nucleo/procesion';
import { crearPartida, meter, type Jugador, type Obra, type Partida } from '../nucleo/partida';

const V = 1;
export interface Guardada { v: number; mapa: ClaveMapa; reglas: Reglas; semilla: number; azar: number; t: number; sigue: number; oleada: number; reloj: number; farol: number; yo: number; jugadores: Jugador[]; obras: Obra[] }
export function empacar(p: Partida, yo: Jugador): Guardada { return { v: V, mapa: p.mundo.datos.id, reglas: p.reglas, semilla: p.semilla, azar: p.azar.s, t: p.t, sigue: p.sigue, oleada: p.oleada, reloj: p.reloj, farol: p.farol.vida, yo: yo.id, jugadores: p.jugadores, obras: p.obras }; }
const num = (x: unknown, a: number, b: number): number => { if (typeof x !== 'number' || !Number.isFinite(x)) throw new Error('número'); return Math.max(a, Math.min(b, x)); };
/** Arma la partida otra vez. Devuelve nulo si lo guardado no cuadra: mejor empezar de nuevo que abrir algo roto. */
export function desempacar(d: unknown, mundo: (m: ClaveMapa) => Mundo): { p: Partida; yo: Jugador } | null {
	try {
		const g = d as Guardada; if (!g || g.v !== V || !LISTA_MAPAS.includes(g.mapa) || !Array.isArray(g.jugadores) || !Array.isArray(g.obras) || !g.jugadores.length || g.jugadores.length > 4) return null;
		const p = crearPartida(mundo(g.mapa), num(g.semilla, -(2 ** 31), 2 ** 32) | 0, reglasSanas(g.reglas)); p.obras = [];
		for (const s of g.jugadores) {
			const o = LISTA_OFICIOS.find((k) => k === s.oficio) as Oficio; if (!o) return null;
			const j = meter(p, String(s.nombre).slice(0, 20), o, s.bot === true, equipoSano(o, s.equipo)), base = j as unknown as Record<string, unknown>, suyo = s as unknown as Record<string, unknown>;
			for (const k of Object.keys(base)) if (typeof base[k] === 'number' && k in suyo) base[k] = num(suyo[k], -1e6, 1e6);
			j.mejoras = Object.fromEntries(LISTA_MEJORAS.filter((k) => s.mejoras?.[k]).map((k) => [k, Math.round(num(s.mejoras[k], 1, 9))])); j.ofrece = LISTA_MEJORAS.filter((k) => s.ofrece?.includes(k)).slice(0, 3); j.listo = false; j.fuera = false;
		}
		for (const o of g.obras.slice(0, 80)) if (TODAS_OBRAS.includes(o.clase)) p.obras.push({ id: num(o.id, 0, 65535), clase: o.clase, x: num(o.x, -30, 30), z: num(o.z, -30, 30), g: o.g ? 1 : 0, vida: num(o.vida, 1, 9999), vidaMax: num(o.vidaMax, 1, 9999), de: num(o.de, 0, 65535), enfria: 0, giro: num(o.giro, -99, 99), carga: 0, pua: num(o.pua, 0, 9), rapida: num(o.rapida, 0, 9) });
		p.azar.s = num(g.azar, -(2 ** 31), 2 ** 32) | 0; p.t = Math.round(num(g.t, 0, 1e9)); p.oleada = Math.round(num(g.oleada, 1, p.reglas.modo === 'desvelo' ? 250 : p.mundo.datos.oleadas.length)); p.reloj = Math.round(num(g.reloj, 240, 1800)); colocar(p); p.farol.vida = num(g.farol, 1, p.farol.max); p.sigue = Math.round(num(g.sigue, 100, 60000)); p.sucio = true;
		const yo = p.jugadores.find((j) => j.id === g.yo); return yo && !yo.bot ? { p, yo } : null;
	} catch { return null; }
}
export function guardarNoche(g: Guardada | null) { try { if (g) localStorage.setItem(LLAVE + ':noche', JSON.stringify(g)); else localStorage.removeItem(LLAVE + ':noche'); } catch { /* sin guardar */ } }
export function leerNoche(): Guardada | null { try { const g = JSON.parse(localStorage.getItem(LLAVE + ':noche') ?? 'null') as Guardada | null; return g && g.v === V && LISTA_MAPAS.includes(g.mapa) && Array.isArray(g.jugadores) ? { ...g, reglas: reglasSanas(g.reglas) } : null; } catch { return null; } }
