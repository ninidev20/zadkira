// Lo que cada quien acomoda, guardado en su navegador. Si no se puede guardar, se juega igual.
import { LLAVE } from '../nombre';
import { LISTA_OFICIOS, type Oficio } from '../nucleo/datos';
import { LISTA_MAPAS, type ClaveMapa } from '../nucleo/mundo';
import { reglasSanas, type ClaveModo, type Dureza } from '../nucleo/modos';
import { progresoSano, type Progreso } from '../nucleo/progreso';

export interface Ajustes { oficio: Oficio; mapa: ClaveMapa; modo: ClaveModo; dureza: Dureza; companeros: 0 | 1 | 3; sonido: number; musica: number; raton: number; dedo: number; invertir: boolean; temblor: boolean; calidad: 'auto' | 'baja' | 'media' | 'alta'; nombre: string; /** Lo mejor que ha llegado. */ mejor: number; ganadas: number; jugadas: number; /** Todo abierto en el taller, para probar. Se quita antes de publicar. */ prueba: boolean }
const BASE: Ajustes = { oficio: 'herrera', mapa: 'plaza', modo: 'noche', dureza: 'normal', companeros: 0, sonido: 0.8, musica: 0.5, raton: 1, dedo: 1, invertir: false, temblor: true, calidad: 'auto', nombre: '', mejor: 0, ganadas: 0, jugadas: 0, prueba: false };
export function leerAjustes(): Ajustes {
	try { const d = JSON.parse(localStorage.getItem(LLAVE + ':ajustes') ?? '{}') as Record<string, unknown>, r: Ajustes = { ...BASE }; for (const k of Object.keys(BASE) as (keyof Ajustes)[]) if (typeof d[k] === typeof BASE[k]) (r as unknown as Record<string, unknown>)[k] = d[k]; if (!LISTA_OFICIOS.includes(r.oficio)) r.oficio = 'herrera'; if (!LISTA_MAPAS.includes(r.mapa)) r.mapa = 'plaza'; Object.assign(r, reglasSanas(r)); if (![0, 1, 3].includes(r.companeros)) r.companeros = 0; return r; } catch { return { ...BASE }; }
}
export function guardarAjustes(a: Ajustes) { try { localStorage.setItem(LLAVE + ':ajustes', JSON.stringify(a)); } catch { /* sin guardar */ } }
export function leerProgreso(): Progreso { try { return progresoSano(JSON.parse(localStorage.getItem(LLAVE + ':progreso') ?? 'null')); } catch { return progresoSano(null); } }
export function guardarProgreso(p: Progreso) { try { localStorage.setItem(LLAVE + ':progreso', JSON.stringify(p)); } catch { /* sin guardar */ } }
