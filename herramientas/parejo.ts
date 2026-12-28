// Juega muchas partidas con compañeros automáticos y dice hasta dónde llegan.
// Con MAPA=puerto, MODO=desvelo y DUREZA=brava se cambia dónde y cómo.
// `bun herramientas/parejo.ts <veces> <equipo> [nivel]`, con el equipo como arma+arma: mazo+honda. `todo` prueba cada arma sola.
import { ARMAS, equipoSano, LISTA_ARMAS, type ClaveArma } from '../src/nucleo/armas';
import { Bot, MANOS } from '../src/nucleo/bot';
import { MAPAS, Mundo, type ClaveMapa } from '../src/nucleo/mundo';
import { reglasSanas } from '../src/nucleo/modos';
import { avanzar, crearPartida, meter } from '../src/nucleo/partida';
const veces = Number(process.argv[2] ?? 6), pide = process.argv[3] ?? 'todo', nivel = Number(process.argv[4] ?? 1), mundo = new Mundo(MAPAS[(process.env.MAPA as ClaveMapa) ?? 'plaza']());
const reglas = reglasSanas({ modo: process.env.MODO, dureza: process.env.DUREZA });
export function jugar(equipo: ClaveArma[], mano: keyof typeof MANOS, semilla: number) {
	const p = crearPartida(mundo, semilla, reglas), bots = equipo.map((k, i) => new Bot(meter(p, 'b' + i, ARMAS[k].oficio, true, equipoSano(ARMAS[k].oficio, { arma: k, nivel })).id, MANOS[mano], semilla)); let ms = 0, n = 0;
	while (p.fase !== 'gana' && p.fase !== 'pierde' && p.t < 60 * 60 * 40) { const m = new Map(bots.map((b) => [b.id, b.decidir(p)])), a = performance.now(); avanzar(p, m); ms += performance.now() - a; n++; }
	return { p, ms: ms / n };
}
if (import.meta.main) for (const equipo of (pide === 'todo' ? LISTA_ARMAS.map((k) => [k]) : [pide.split('+')]) as ClaveArma[][]) for (const mano of (process.argv[5] ? [process.argv[5]] : ['nueva', 'normal', 'buena']) as (keyof typeof MANOS)[]) {
	let gana = 0, ms = 0, min = 0; const olas: number[] = [], por = { farol: 0, gente: 0 };
	for (let i = 0; i < veces; i++) { const r = jugar(equipo, mano, 100 + i * 37); if (r.p.fase === 'gana') gana++; else if (r.p.farol.vida <= 0) por.farol++; else por.gente++; olas.push(r.p.oleada); ms += r.ms; min += r.p.t / 3600; }
	olas.sort((a, b) => a - b);
	console.log(equipo.join('+').padEnd(22), mano.padEnd(7), `gana ${gana}/${veces}`, `oleadas ${olas[0]}..${olas[veces >> 1]}..${olas[veces - 1]}`, `farol ${por.farol} gente ${por.gente}`, `${(min / veces).toFixed(1)} min`, `${(ms / veces).toFixed(3)} ms/tic`);
}
