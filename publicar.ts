import type { ClaveMapa } from './src/nucleo/mundo';
// El interruptor de las salas en línea. Encendidas el 28 dic 2026 con el sí del dueño. Si dice false, el menú
// lo cuenta y el servidor no abre ninguna. Es lo que hay que cambiar si un día se pasan del cupo gratis.
export const SALAS = true;
export const prendidas = () => SALAS || (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.SALAS === 'si';
/** Los mapas donde se junta la gente al azar. Mientras el juego vaya de demo, solo el que todos tienen. */
export const DE_GENTE: ClaveMapa[] = ['plaza'];
/** Dónde vive el juego dentro del sitio. */
export const RUTA = '/zadkira';
