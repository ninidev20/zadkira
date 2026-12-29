// Las mejoras: al acabar cada oleada escoges una de tres. Duran hasta que amanece o se apaga el farol.
import type { Azar } from './azar';
import type { TipoArma } from './armas';
import type { Oficio } from './datos';

export interface Mejora { nombre: string; que: string; max: number; de?: Oficio; /** Solo si el arma es de esta forma. */ arma?: TipoArma }
export const MEJORAS = {
	filo: { nombre: 'Mano pesada', que: 'Pegas 20 % más fuerte', max: 5 },
	corazon: { nombre: 'Sancocho de la abuela', que: '25 más de vida, y te cura', max: 4 },
	pies: { nombre: 'Cutarras nuevas', que: 'Caminas 9 % más rápido', max: 3 },
	saque: { nombre: 'Buen quiebre', que: 'Un esquive más', max: 2 },
	mano: { nombre: 'Café bien cargado', que: 'Tus habilidades vuelven 18 % antes', max: 4 },
	sed: { nombre: 'Segundo aire', que: 'Cada muerto que tumbas te cura 2', max: 3 },
	carpinteria: { nombre: 'Buena madera', que: 'Tus obras aguantan 40 % más', max: 3 },
	ahorro: { nombre: 'Bolsillo hondo', que: '30 % más de clavos', max: 3 },
	pua: { nombre: 'Alambre de púas', que: 'Tus barricadas cortan a quien les pega', max: 3 },
	aceite: { nombre: 'Aceite fino', que: 'Tus torretas disparan 35 % más rápido', max: 3 },
	onda: { nombre: 'Golpe de campana', que: 'El último golpe suelta una onda', max: 2, arma: 'golpe' },
	ritmo: { nombre: 'Brazo de fragua', que: 'Pegas 14 % más seguido', max: 3, arma: 'golpe' },
	rebote: { nombre: 'Herradura de la suerte', que: 'La herradura rebota dos veces más', max: 2, de: 'herrera' },
	yunque: { nombre: 'Yunque al rojo', que: 'El Yunque abarca y pega 30 % más', max: 2, de: 'herrera' },
	coraza: { nombre: 'Delantal de cuero', que: 'Te duele 14 % menos', max: 3, de: 'herrera' },
	pasa: { nombre: 'Clavo de cuatro', que: 'Lo que tiras atraviesa a uno más', max: 2, arma: 'tiro' },
	cargador: { nombre: 'Caja grande', que: 'Cargas 45 % más y recargas antes', max: 3, arma: 'tiro' },
	cadena: { nombre: 'Cable pelado', que: 'El Cortocircuito salta a tres más', max: 3, de: 'electricista' },
	chispa: { nombre: 'Punta viva', que: 'Cada tanto un tiro suelta una chispa', max: 2, arma: 'tiro' },
	ojo: { nombre: 'Buen ojo', que: 'En la cabeza duele 40 % más', max: 2, arma: 'tiro' },
	frasco: { nombre: 'Frasco grande', que: 'Revienta 20 % más ancho', max: 3, arma: 'lanza' },
	suelta: { nombre: 'Mano suelta', que: 'Lanzas 15 % más seguido', max: 3, arma: 'lanza' },
	mata: { nombre: 'Hierbabuena', que: 'Curas 25 % más', max: 3, de: 'curandera' },
	humo: { nombre: 'Humo espeso', que: 'Tu Humo abarca y dura 25 % más', max: 2, de: 'curandera' },
	corro: { nombre: 'Corro grande', que: 'Tu Corro abarca 25 % más', max: 2, de: 'curandera' },
	malla: { nombre: 'Malla ancha', que: 'Tu Red abarca 20 % más', max: 2, de: 'pescador' },
	marea: { nombre: 'Marea alta', que: 'Tu Ola es 30 % más ancha y fuerte', max: 2, de: 'pescador' },
	nudo: { nombre: 'Nudo de pescador', que: 'Pegas 18 % más a los amarrados', max: 3, de: 'pescador' },
	sirena: { nombre: 'Sirena grande', que: 'Tu Sirena se oye 25 % más lejos y dura más', max: 2, de: 'bombera' },
	chorro: { nombre: 'Manguera doble', que: 'Tu Cortina pega y empuja 50 % más', max: 2, de: 'bombera' },
	casco: { nombre: 'Casco de rescate', que: 'Te duele 12 % menos', max: 3, de: 'bombera' },
	sal: { nombre: 'Una pizca más', que: 'Tu Sazón da 10 % más de fuerza', max: 2, de: 'cocinero' },
	hueso: { nombre: 'Carnada con hueso', que: 'Tu Carnada revienta 40 % más fuerte', max: 2, de: 'cocinero' },
	propina: { nombre: 'Propina', que: 'Lo que tumbes tú te paga un clavo más', max: 2, de: 'cocinero' },
	lleno: { nombre: 'Barriga llena', que: 'Con la vida casi llena pegas 15 % más', max: 2 },
	terco: { nombre: 'Cabeza dura', que: 'Con menos de media vida te duele 15 % menos', max: 2 },
	cuchara: { nombre: 'Cuchara honda', que: 'Las ollas te curan 50 % más', max: 2 },
	remata: { nombre: 'Punto final', que: 'A los que están por caer les pegas 30 % más', max: 2 },
	vela: { nombre: 'A la luz del farol', que: 'Cerca del farol pegas 15 % más', max: 2 },
	impulso: { nombre: 'Buen impulso', que: 'Después de esquivar pegas 35 % más un momento', max: 2 }
} satisfies Record<string, Mejora>;
export type ClaveMejora = keyof typeof MEJORAS;
export const LISTA_MEJORAS = Object.keys(MEJORAS) as ClaveMejora[];
export const mejora = (k: ClaveMejora): Mejora => MEJORAS[k];

/** Tres distintas que todavía sirvan: al menos una es de su clase o de su arma. */
export function sortear(z: Azar, oficio: Oficio, tiene: Partial<Record<ClaveMejora, number>>, tipo: TipoArma): ClaveMejora[] {
	const sirve = LISTA_MEJORAS.filter((k) => { const m = mejora(k); return (!m.de || m.de === oficio) && (!m.arma || m.arma === tipo) && (tiene[k] ?? 0) < m.max; });
	const saca = (l: ClaveMejora[]) => { const k = l[z.entero(l.length)]; if (k) sirve.splice(sirve.indexOf(k), 1); return k; };
	const propias = sirve.filter((k) => mejora(k).de || mejora(k).arma), r = [saca(propias.length ? propias : sirve), saca(sirve), saca(sirve)].filter(Boolean) as ClaveMejora[];
	for (let i = r.length - 1; i > 0; i--) { const k = z.entero(i + 1); [r[i], r[k]] = [r[k], r[i]]; }
	return r;
}
