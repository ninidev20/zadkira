// Lo único que hay que cambiar para encender las salas de verdad. Mientras diga false, el menú lo cuenta
// y el servidor no abre ninguna. Cambiarlo espera el sí del dueño. Para probar en tu máquina: SALAS=si.
export const SALAS = false;
export const prendidas = () => SALAS || (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.SALAS === 'si';
/** Dónde vive el juego dentro del sitio. */
export const RUTA = '/zadkira';
