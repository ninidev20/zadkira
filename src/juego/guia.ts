// La primera campanada como maestra: un paso a la vez, y cada uno se cumple haciéndolo.
import type { Oficio } from '../nucleo/datos';
import type { Aparato } from './controles';

/** Lo que ya hizo quien juega, contado desde que entró. */
export interface Hecho { anduvo: number; miro: number; puso: number; suena: boolean; tumbo: number; segundo: boolean; habilidad: boolean; esquivo: boolean; aguanto: boolean }
export const NADA: Hecho = { anduvo: 0, miro: 0, puso: 0, suena: false, tumbo: 0, segundo: false, habilidad: false, esquivo: false, aguanto: false };
export interface Paso { k: string; ya(h: Hecho): boolean; dice(a: Aparato, o: Oficio, t: (accion: string) => string, poderes: [string, string]): string }
const con = (a: Aparato, dedos: string, control: string, teclado: string) => (a === 'tactil' ? dedos : a === 'control' ? control : teclado);
/** W, A, S y D se leen de corrido; si alguna tiene nombre largo, van separadas. */
export const juntas = (l: string[]) => l.join(l.every((x) => x.length < 2) ? '' : ' ');
/** Cuándo conviene el poder grande de cada quien. */
export const PARA: Record<Oficio, string> = { herrera: 'cuando estén juntos', electricista: 'cuando estén juntos', curandera: 'cuando te duela', pescador: 'cuando vengan de frente', bombera: 'cuando lleguen al farol', cocinero: 'antes de lo más duro' };
export const PASOS: Paso[] = [
	{ k: 'camina', ya: (h) => h.anduvo > 3, dice: (a, _o, t) => con(a, 'Camina: arrastra el pulgar en el círculo', 'Camina con la palanca izquierda', `Camina con ${juntas(['arriba', 'izq', 'abajo', 'der'].map(t))}`) },
	{ k: 'mira', ya: (h) => h.miro > 1.3, dice: (a) => con(a, 'Mira alrededor: arrastra el otro pulgar', 'Mira alrededor con la palanca derecha', 'Mira alrededor con el ratón') },
	{ k: 'construye', ya: (h) => h.puso > 0, dice: (a) => con(a, 'Toca el martillo y pon una barricada donde apuntan las flechas', 'Y, y luego gatillo derecho: pon una barricada donde apuntan las flechas', 'Tecla 1 y clic: pon una barricada donde apuntan las flechas') },
	{ k: 'suena', ya: (h) => h.suena, dice: (a, _o, t) => con(a, 'Toca la campana cuando estés. Aquí nadie te apura', 'Select para que suene la campana. Aquí nadie te apura', `${t('listo')} para que suene la campana. Aquí nadie te apura`) },
	{ k: 'pega', ya: (h) => h.tumbo >= 2, dice: (a, o) => (o === 'curandera' ? con(a, 'Deja apretado y apunta al piso, donde estén', 'Gatillo derecho: apunta al piso, donde estén', 'Clic, apuntando al piso donde estén') : o === 'herrera' || o === 'bombera' || o === 'cocinero' ? con(a, 'Deja apretado para pegar: el tercero es el fuerte', 'Gatillo derecho apretado: el tercer golpe es el fuerte', 'Deja apretado el clic: el tercer golpe es el fuerte') : o === 'pescador' ? con(a, 'Deja apretado: el arpón los trae hasta ti', 'Gatillo derecho: el arpón los trae hasta ti', 'Clic: el arpón los trae hasta ti') : con(a, 'Deja apretado para tirar: a la cabeza duele más', 'Gatillo derecho para tirar: a la cabeza duele más', 'Clic para tirar: a la cabeza duele más')) },
	{ k: 'segundo', ya: (h) => h.segundo, dice: (a, _o, t, [p]) => con(a, `${p}: el botón de abajo, junto al grande`, `${p}: gatillo izquierdo`, `${p}: ${t('segundo')} o clic derecho`) },
	{ k: 'habilidad', ya: (h) => h.habilidad, dice: (a, o, t, [, p]) => con(a, `${p}: el botón de orilla violeta, ${PARA[o]}`, `${p}: RB, ${PARA[o]}`, `${p}: ${t('habilidad')}, ${PARA[o]}`) },
	{ k: 'esquiva', ya: (h) => h.esquivo, dice: (a, _o, t) => con(a, 'Esquiva con el botón de la flecha: mientras dura no te pegan', 'Esquiva con A: mientras dura no te pegan', `Esquiva con ${t('esquiva')}: mientras dura no te pegan`) },
	{ k: 'farol', ya: (h) => h.aguanto, dice: () => 'Ya sabes todo. Que no lleguen al farol: si se apaga, se pierde' }
];
/** Los que se cumplen antes de que salga nadie; mientras tanto el reloj no corre. */
export const SIN_PRISA = 4;
/** El primer paso que falta desde donde va: lo que ya se hizo sin que lo pidieran no se repite. */
export function toca(h: Hecho, desde: number): number { let i = desde; while (i < PASOS.length && PASOS[i].ya(h)) i++; return i; }
