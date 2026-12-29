// Qué tan pareja está cada clase jugando sola: noches ganadas y campanada promedio, por arma y por dificultad.
// Uso: bun herramientas/clases.ts [noches] [arma,arma] [nivel]. Con MAPA se cambia de mapa.
import { ARMAS, equipoSano, LISTA_ARMAS, type ClaveArma } from '../src/nucleo/armas';
import { Bot, MANOS } from '../src/nucleo/bot';
import { LISTA_DUREZAS } from '../src/nucleo/modos';
import { MAPAS, Mundo, type ClaveMapa } from '../src/nucleo/mundo';
import { avanzar, crearPartida, meter } from '../src/nucleo/partida';
const [n = '6', l = '', nivel = '1'] = process.argv.slice(2), mundo = new Mundo(MAPAS[(process.env.MAPA ?? 'plaza') as ClaveMapa]());
for (const k of (l ? l.split(',') : LISTA_ARMAS) as ClaveArma[]) {
	const o = ARMAS[k].oficio, r = LISTA_DUREZAS.filter((d) => !process.env.DUREZA || d === process.env.DUREZA).map((dureza) => { let g = 0, c = 0; for (let s = 0; s < +n; s++) { const p = crearPartida(mundo, 100 + s * 37, { modo: 'noche', dureza }), b = new Bot(meter(p, 'A', o, true, equipoSano(o, { arma: k, nivel: +nivel, mods: [], ramas: [] })).id, MANOS.normal, s); while (p.fase !== 'gana' && p.fase !== 'pierde' && p.t < 60 * 1200) avanzar(p, new Map([[b.id, b.decidir(p)]])); if (p.fase === 'gana') { g++; c += 9; } else c += p.oleada; } return `${dureza} ${g}/${n} ${(c / +n).toFixed(1)}`; });
	console.log(o.padEnd(12), k.padEnd(10), r.join('  '));
}
