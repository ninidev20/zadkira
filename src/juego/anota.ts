// Va anotando lo que pasa en la noche, para los logros y el cuaderno. Mira y cuenta; no cambia nada.
import { LISTA_MUERTOS, TODAS_OBRAS } from '../nucleo/datos';
import { nocheNueva, type Noche } from '../nucleo/logros';
import { dePie, type Evento, type Jugador, type Partida } from '../nucleo/partida';

export class Anota {
	n: Noche = nocheNueva('plaza', { modo: 'noche', dureza: 'normal' }, 'herrera'); private abajo = new Set<number>();
	/** `sigue`: la noche venía a medias o empezada, así que no se sabe si alguien se cayó antes. */
	empieza(p: Partida, yo: Jugador, dia = '', sigue = false) { this.abajo.clear(); this.n = { ...nocheNueva(p.mundo.datos.id, { ...p.reglas }, yo.oficio), dia, caidas: sigue ? 1 : 0, farol: sigue ? 0 : 1 }; }
	evento(p: Partida, yo: Jugador, e: Evento) {
		const n = this.n, lejos = Math.hypot(e.x - yo.x, e.z - yo.z);
		if (e.q === 'muere') { const c = LISTA_MUERTOS[e.b]; if (c) n.cayeron[c] = (n.cayeron[c] ?? 0) + 1; }
		else if (e.q === 'pone') { const c = TODAS_OBRAS[e.b]; if (c && lejos < 6 && !n.obras.includes(c)) n.obras.push(c); }
		else if (e.q === 'tumba') { if (e.a === yo.id) n.caidas++; else this.abajo.add(e.a); }
		else if (e.q === 'levanta') { if (e.a !== yo.id && this.abajo.has(e.a) && !e.b && dePie(yo) && lejos < 3.2) n.levanto++; this.abajo.delete(e.a); }
		else if (e.q === 'prende') { if (e.a === yo.id && !n.juegos.includes(e.b)) n.juegos.push(e.b); }
	}
	tic(p: Partida) { if (p.fase === 'pelea') this.n.farol = Math.min(this.n.farol, Math.max(0, p.farol.vida / p.farol.max)); }
	cierra(p: Partida, yo: Jugador): Noche { return Object.assign(this.n, { gana: p.fase === 'gana', llego: p.oleada, bajas: yo.bajas, gente: p.jugadores.filter((j) => j !== yo && !j.bot).length }); }
}
