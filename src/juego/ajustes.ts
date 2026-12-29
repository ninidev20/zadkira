// Lo que cada quien acomoda, guardado en su navegador. Si no se puede guardar, se juega igual.
import type { Idioma } from '../idioma/idioma';
import { LLAVE } from '../nombre';
import { LISTA_OFICIOS, type Oficio } from '../nucleo/datos';
import { LISTA_MAPAS, type ClaveMapa } from '../nucleo/mundo';
import { reglasSanas, type ClaveModo, type Dureza } from '../nucleo/modos';
import { progresoSano, type Progreso } from '../nucleo/progreso';
import { letrasSanas, teclasSanas, type Letras, type Teclas } from './teclas';

/** La copia de probar trae el interruptor de abrirlo todo; la del sitio no. */
export const PRIVADA = typeof __PRIVADA__ === 'undefined' || __PRIVADA__;
export type Con = 'solo' | 'amigos' | 'gente';
export interface Ajustes { oficio: Oficio; mapa: ClaveMapa; modo: ClaveModo; dureza: Dureza; companeros: 0 | 1 | 3; /** Con quién se juega: es lo primero que se escoge. */ con: Con; /** En la sala de amigos, si los puestos libres los cubre el juego. */ llenar: boolean; sonido: number; musica: number; ambiente: number; raton: number; dedo: number; invertir: boolean; temblor: boolean; calidad: 'auto' | 'minima' | 'baja' | 'media' | 'alta'; /** Dibuja 30 veces por segundo, para gastar menos batería. */ ahorra: boolean; /** Todo lo que se lee, más grande. */ letra: boolean; /** Con «auto» manda el navegador. */ idioma: Idioma; /** Amarillo y azul en vez de rojo y verde. */ claros: boolean; /** Solo se camina: mirar y pegar van solos. */ unaMano: boolean; nombre: string; /** Lo mejor que ha llegado. */ mejor: number; ganadas: number; jugadas: number; /** Todo abierto en el taller, para probar. Se quita antes de publicar. */ prueba: boolean; /** Ya pasó por la guía de la primera campanada. */ guiada: boolean; /** Botones de pelear a la izquierda. */ zurdo: boolean; teclas: Teclas; /** Lo que dice cada tecla en su teclado, si no es lo de siempre. */ letras: Letras }
const BASE: Ajustes = { oficio: 'herrera', mapa: 'plaza', modo: 'noche', dureza: 'tranquila', companeros: 0, con: 'solo', llenar: false, sonido: 0.8, musica: 0.5, ambiente: 0.5, raton: 1, dedo: 1, invertir: false, temblor: true, calidad: 'auto', ahorra: false, letra: false, idioma: 'auto', claros: false, unaMano: false, nombre: '', mejor: 0, ganadas: 0, jugadas: 0, prueba: false, guiada: false, zurdo: false, teclas: {}, letras: {} };
export function leerAjustes(): Ajustes {
	try { const d = JSON.parse(localStorage.getItem(LLAVE + ':ajustes') ?? '{}') as Record<string, unknown>, r: Ajustes = { ...BASE }; if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) r.temblor = false; for (const k of Object.keys(BASE) as (keyof Ajustes)[]) if (typeof d[k] === typeof BASE[k]) (r as unknown as Record<string, unknown>)[k] = d[k]; if (!['auto', 'es', 'en'].includes(r.idioma)) r.idioma = 'auto'; if (!LISTA_OFICIOS.includes(r.oficio)) r.oficio = 'herrera'; if (!LISTA_MAPAS.includes(r.mapa)) r.mapa = 'plaza'; Object.assign(r, reglasSanas(r)); r.teclas = teclasSanas(d.teclas); r.letras = letrasSanas(d.letras); /* Quien ya jugaba antes de las dificultades sigue en la de siempre y no necesita la guía. */ if (r.jugadas && d.dureza === undefined) { r.dureza = 'normal'; r.guiada = true; } if (![0, 1, 3].includes(r.companeros)) r.companeros = 0; if (!['solo', 'amigos', 'gente'].includes(r.con)) r.con = 'solo'; if (!PRIVADA) r.prueba = false; return r; } catch { return { ...BASE }; }
}
export function guardarAjustes(a: Ajustes) { try { localStorage.setItem(LLAVE + ':ajustes', JSON.stringify(a)); } catch { /* sin guardar */ } }
export function leerProgreso(): Progreso { try { return progresoSano(JSON.parse(localStorage.getItem(LLAVE + ':progreso') ?? 'null')); } catch { return progresoSano(null); } }
/** Todo lo guardado en un texto que se puede llevar a otro navegador. */
export function sacarCopia(p: Progreso) { return 'ZADKIRA1.' + btoa(unescape(encodeURIComponent(JSON.stringify(p)))); }
/** Lee una copia. Nulo si no es de aquí o llegó cortada. */
export function leerCopia(t: string): Progreso | null { try { const q = t.trim().match(/^ZADKIRA1\.([A-Za-z0-9+/=]+)$/); if (!q) return null; const d = JSON.parse(decodeURIComponent(escape(atob(q[1])))) as { v?: number }; return d?.v === 1 ? progresoSano(d) : null; } catch { return null; } }
export function guardarProgreso(p: Progreso) { try { localStorage.setItem(LLAVE + ':progreso', JSON.stringify(p)); } catch { /* sin guardar */ } }
