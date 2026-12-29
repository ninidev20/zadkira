// Fotos de la ropa: cada traje en una clase distinta, de frente y de espaldas con lo que se lleva atrás. Salen en /tmp/fotos.
import { mkdirSync } from 'node:fs';
import { abrir } from './mesa';
import { LISTA_OFICIOS } from '../src/nucleo/datos';
import { LISTA_ESPALDAS, LISTA_TRAJES } from '../src/nucleo/ropa';
const m = await abrir(900, 506), j = m.j, D = '/tmp/fotos'; mkdirSync(D, { recursive: true }); j.ajustes.prueba = true; j.ajustes.calidad = 'alta';
for (let v = 0; v < 2; v++) for (const lado of ['frente', 'espalda']) {
	j.vitrina(); LISTA_OFICIOS.forEach((o, i) => { j.p.jugadores[i].equipo = { ...j.p.jugadores[i].equipo, ropa: { traje: LISTA_TRAJES[(i + v * 6) % 11], espalda: LISTA_ESPALDAS[(i + v * 2) % 6] } }; if (lado === 'espalda') j.p.jugadores[i].giro += Math.PI; void o; });
	Object.defineProperty(j.ajustes, 'oficio', { get: () => j.foco, set() {}, configurable: true }); j.foco = 'nadie'; await m.pasar(0.6); await m.foto(`${D}/ropa-${v}-${lado}.png`);
}
process.exit(0);
