// Lo que dice el cuaderno de cada muerto. Mientras no lo hayas tumbado, solo se sabe dónde sale.
import type { ClaseMuerto } from './datos';
import { ESPALDAS, TRAJES } from './ropa';
import type { Premio } from './logros';

export const CUADERNO: Record<ClaseMuerto, { sale: string; que: string; como: string }> = {
	tieso: { sale: 'En todas partes', que: 'Camina derecho a la llama, sin pensarlo mucho.', como: 'Tres golpes seguidos y ya descansa.' },
	apurao: { sale: 'En todas partes', que: 'Va tarde a todo, también a su entierro.', como: 'Pega flojo pero llega rápido. Una barricada le quita la prisa.' },
	soplon: { sale: 'En todas partes', que: 'Infla los cachetes y sopla el farol desde lejos.', como: 'Búscalo primero: él solo te apaga la llama.' },
	lapidao: { sale: 'En todas partes', que: 'Carga su lápida por delante para que no le den.', como: 'Rómpele la losa, rodéalo o pégale por la espalda.' },
	matojo: { sale: 'En El Cafetal', que: 'Se hace mata cuando lo miras de lejos.', como: 'Un Reflector no lo deja esconderse. También se cansa.' },
	toldero: { sale: 'En El Cafetal', que: 'Lleva un toldo que tapa a los que caminan con él.', como: 'Túmbalo a él primero y los demás quedan al descubierto.' },
	globero: { sale: 'En La Feria', que: 'Tres globos lo pasan por encima de tus obras.', como: 'Pínchale los globos y cae al piso.' },
	tamborero: { sale: 'En La Feria', que: 'Los que oyen su tambor van más rápido.', como: 'Cállalo antes de que junte a toda la comparsa.' },
	pala: { sale: 'Es el jefe de La Plaza', que: 'Enterró a medio pueblo y no quiere que nadie se levante sin permiso.', como: 'Antes de pegar pinta en el piso dónde va a caer. Sal de ahí.' },
	capitan: { sale: 'Es el jefe de El Puerto', que: 'Su barco nunca llegó. Él sí.', como: 'Si te alcanza con el ancla, te jala. Quítate de la raya del piso.' },
	tuli: { sale: 'Es la jefa de El Cafetal', que: 'Busca algo que perdió en el río y llora mientras camina.', como: 'Cuando llore, arrímate: pegado a ella no se oye.' },
	diablico: { sale: 'Es el jefe de La Feria', que: 'Baila mejor que cualquiera y deja candela donde pisa.', como: 'No pises su candela y espera a que se le acabe la danza.' }
};
/** Cómo se lee lo que da un logro. */
export const premio = (d: Premio) => ('hierro' in d ? `${d.hierro} de hierro` : 'traje' in d ? `Traje: ${TRAJES[d.traje].nombre}` : `${ESPALDAS[d.espalda]}`);
