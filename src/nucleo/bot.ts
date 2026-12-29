// El compañero automático. Mira lo mismo que cualquiera y pide lo mismo que cualquiera: sirve para
// jugar acompañado sin internet y para medir si las oleadas están parejas.
import { Azar } from './azar';
import { esJefe, MUERTOS, OBRAS_DE, PREPARA, type ClaseObra, type Genero, type Oficio } from './datos';
import type { Muerto } from './muertos';
import { juegoCerca, JUEGOS, PRENDER } from './juegos';
import { centro } from './mundo';
import { campoA, enProcesion, metaDe, pasoDe } from './procesion';
import { cuantasTiene, cuadrar, noPone, plana, precio, topeObra } from './obras';
import { equipoSano } from './armas';
import { armaDe, dePie, puertasDe, QUIETO, type Entrada, type Jugador, type Partida } from './partida';

/** Qué tan buena mano tiene: 1 es alguien que ya jugó varias veces. */
export interface Mano { punteria: number; reflejo: number }
export const MANOS = { nueva: { punteria: 0.35, reflejo: 0.35 }, normal: { punteria: 0.7, reflejo: 0.65 }, buena: { punteria: 1, reflejo: 0.95 } };

export class Bot {
	private z: Azar;
	private giro = 0; private alza = 0;
	private meta: Muerto | null = null;
	private lado = 1; private piensa = 0;
	private error = 0;
	private puso = 0;
	constructor(readonly id: number, private mano: Mano = MANOS.normal, semilla = 7) { this.z = new Azar(semilla ^ (id * 7919)); }

	decidir(p: Partida): Entrada {
		const j = p.jugadores.find((q) => q.id === this.id), e: Entrada = { ...QUIETO };
		if (!j || !dePie(j)) return e;
		e.giro = this.giro; e.alza = this.alza;
		if (j.ofrece.length) e.elige = this.z.entero(j.ofrece.length);
		if (p.fase === 'prepara') { this.preparar(p, j, e); return e; }
		this.pelear(p, j, e);
		return e;
	}
	private ir(j: Jugador, e: Entrada, x: number, z: number, cerca = 0.6) { const dx = x - j.x, dz = z - j.z, l = Math.hypot(dx, dz); if (l < cerca) return true; e.x += dx / l; e.z += dz / l; return false; }

	/** Llega hasta el farol dando la vuelta a lo que estorbe. */
	private alFarol(p: Partida, j: Jugador, e: Entrada, cerca: number) {
		const f = p.farol, d = Math.hypot(f.x - j.x, f.z - j.z); if (d < cerca) return true; if (d < 4) return this.ir(j, e, f.x, f.z, cerca);
		const n = p.luz.baja(p.mundo, j.x, j.z, p.tapa); if (n < 0) return this.ir(j, e, f.x, f.z, cerca); const [a, b] = centro(n); return this.ir(j, e, a, b, 0.05);
	}
	/** De lo suyo, lo que menos tenga puesto y pueda pagar. */
	private queFalta(p: Partida, j: Jugador, guarda: number): ClaseObra | null {
		const l = OBRAS_DE[j.oficio].filter((c) => c !== 'barricada' && c !== 'reja' && c !== 'reflector' && cuantasTiene(p, j, c) < topeObra(p, j, c)).sort((a, b) => cuantasTiene(p, j, a) - cuantasTiene(p, j, b));
		return l[0] && j.clavos >= precio(j, l[0]) + guarda ? l[0] : null;
	}
	private preparar(p: Partida, j: Jugador, e: Entrada) {
		if (enProcesion(p)) {
			// Adelantarse a dejar algo suyo junto al altar que viene, si hay con qué y da tiempo.
			const m = metaDe(p), c = this.queFalta(p, j, 10), s = c && [[1.6, 1.6], [-1.6, 1.6], [1.6, -1.6], [-1.6, -1.6]].map(([a, b]) => ({ x: m.x + a, z: m.z + b })).find((q) => Math.abs(q.x) < 19.5 && Math.abs(q.z) < 19.5 && noPone(p, { ...j, x: q.x, z: q.z } as Jugador, c, ...cuadrar(c, q.x, q.z, 0), 0) === '');
			if (c && s && p.reloj > PREPARA.antes) {
				if (Math.hypot(s.x - j.x, s.z - j.z) < 4) { if (p.t % 14 === 0) { e.obra = OBRAS_DE[j.oficio].indexOf(c) + 1; e.ox = s.x; e.oz = s.z; } return; }
				const n = campoA(p.mundo, m).baja(p.mundo, j.x, j.z, p.tapa), [a, b] = n < 0 ? [m.x, m.z] : centro(n); this.ir(j, e, a, b, 0.05); return;
			}
			if (this.alFarol(p, j, e, 2.4)) e.listo = true; this.apuntar(j, m.x, 1, m.z, 0.2); e.giro = this.giro; return;
		}
		// Lo que pelea solo va junto al farol; lo del piso y las barricadas, en la puerta que viene.
		const puertas = puertasDe(p), g = p.mundo.datos.puertas[puertas[(this.puso + j.id) % puertas.length]], og = g.dx ? 1 : 0, en = (k: number, f: number): [number, number] => [g.dx ? -g.dx * f : k * 2, g.dx ? k * 2 : -g.dz * f];
		const quiere = (c: ClaseObra, x: number, z: number, v: number) => {
			const [a, b] = cuadrar(c, x, z, v), no = noPone(p, { ...j, x: a, z: b } as Jugador, c, a, b, v);
			if (no) return false;
			if (Math.hypot(a - j.x, b - j.z) > 4.5) { this.ir(j, e, a - Math.sign(a) * 2, b - Math.sign(b) * 2, 0.4); return true; }
			if (p.t % 14 === 0) { e.obra = OBRAS_DE[j.oficio].indexOf(c) + 1; e.ox = a; e.oz = b; e.og = v; this.puso++; }
			return true;
		};
		const c = this.queFalta(p, j, j.oficio === 'electricista' ? 0 : 10);
		if (c && (plana(c) || c === 'tanque')) { for (const f of [8, 6, 10]) for (const k of [0, 1, -1]) if (quiere(c, ...en(k, f), 0)) return; } else if (c) for (const [x, z] of [[3, -3], [-3, 3], [3, 3], [-3, -3], [5, 0], [-5, 0]]) if (quiere(c, x + g.dx * -2, z + g.dz * -2, 0)) return;
		if (j.clavos >= precio(j, 'barricada')) for (const k of [0, -1, 1]) for (const f of [13, 9]) if (quiere('barricada', ...en(k, f), og)) return;
		if (this.ir(j, e, p.mundo.datos.farol.x - g.dx * 4, p.mundo.datos.farol.z - g.dz * 4, 1.5) || p.reloj < PREPARA.antes) e.listo = true;
		this.apuntar(j, g.x, 1, g.z, 0.2); e.giro = this.giro;
	}
	private apuntar(j: Jugador, x: number, y: number, z: number, k: number) {
		const g = Math.atan2(-(x - j.x), -(z - j.z)), d = Math.atan2(Math.sin(g - this.giro), Math.cos(g - this.giro));
		this.giro += d * k; this.alza += (Math.atan2(y - 1.25, Math.hypot(x - j.x, z - j.z)) - this.alza) * k;
		return Math.abs(d);
	}
	private pelear(p: Partida, j: Jugador, e: Entrada) {
		const w = armaDe(j), melee = w.tipo === 'golpe', lanza = w.tipo === 'lanza', cura = j.oficio === 'curandera', corta = !!w.tiro && w.tiro.alcance < 21, m = this.mano, marcha = enProcesion(p), cx = marcha ? p.farol.x : 0, cz = marcha ? p.farol.z : 0;
		if (--this.piensa <= 0) { this.piensa = 20 + this.z.entero(30); if (this.z.n() < 0.4) this.lado = -this.lado; this.error = (this.z.n() - 0.5) * 0.16 * (1.15 - m.punteria); }
		// Escoge: lo cercano primero, y los que le soplan al farol pesan más.
		let nota = Infinity; this.meta = null;
		for (const z of p.muertos) {
			if (z.sale > 10 || (z.oculto && m.punteria < 0.9) || (marcha && !esJefe(z.clase) && Math.hypot(z.x - cx, z.z - cz) > 11)) continue;
			const d = Math.hypot(z.x - j.x, z.z - j.z), df = Math.hypot(z.x - cx, z.z - cz), n = d - (z.clase === 'soplon' ? 5 : 0) - (df < 4 ? 4 : 0) - (z.clase === 'tamborero' && !melee ? 5 : 0) - (z.globos > 0 && !melee ? 3 : 0) + (z.lapida > 0 && !melee ? 5 : 0) - (esJefe(z.clase) ? 3 : 0);
			if (n < nota && (melee || p.mundo.ve(j.x, j.z, z.x, z.z, 1.2))) { nota = n; this.meta = z; }
		}
		// Quitarse de lo que está marcado en el piso.
		let peligro = false;
		for (const a of p.avisos) {
			if (a.t > 40 * m.reflejo + 6 || a.t < 0) continue;
			const dx = j.x - a.x, dz = j.z - a.z, d = Math.hypot(dx, dz) || 1, fx = -Math.sin(a.giro), fz = -Math.cos(a.giro), va = dx * fx + dz * fz, cruza = dx * -fz + dz * fx;
			// Del aro se sale por el lado que quede más cerca: hacia ella o hacia afuera.
			if (a.clase === 3) { if (d > a.ancho - 0.4 && d < a.r + 0.5) { peligro = true; const s = d - a.ancho < a.r - d ? -1 : 1; e.x += (dx / d) * 3 * s; e.z += (dz / d) * 3 * s; } continue; }
			if (a.clase === 2 ? va > -0.5 && va < a.r && Math.abs(cruza) < a.ancho / 2 + 0.6 : d < a.r + 0.5) { peligro = true; const s = Math.sign(cruza) || 1; if (a.clase === 2) { e.x += -fz * s * 3; e.z += fx * s * 3; } else { e.x += (dx / d) * 3; e.z += (dz / d) * 3; } }
		}
		for (const n of p.nubes) if (n.clase === 8) { const dx = j.x - n.x, dz = j.z - n.z, d = Math.hypot(dx, dz) || 1; if (d < n.r + 0.7) { e.x += (dx / d) * 2.4; e.z += (dz / d) * 2.4; } }
		// Un juego a mano y varios alrededor: se prende.
		if (p.t % 30 === j.id % 30 && j.clavos >= PRENDER.precio + 15) { const q = juegoCerca(p, j); if (q && !q.t && !q.enfria && p.muertos.filter((z) => z.sale <= 0 && Math.hypot(z.x - q.x, z.z - q.z) < (q.k === 'tiro' ? 11 : JUEGOS[q.k].radio + 1)).length >= 4) e.cargar = true; }
		if (peligro && this.z.n() < 0.12 * m.reflejo) e.esquivar = true;
		// Alguien tumbado: ir por él.
		const caido = p.jugadores.find((q) => q !== j && q.derribo > 0 && !q.fuera && Math.hypot(q.x - j.x, q.z - j.z) < 16);
		const olla = j.vida < j.vidaMax * 0.6 ? p.ollas.find((o) => Math.hypot(o.x - j.x, o.z - j.z) < 9) : undefined;
		const z = this.meta;
		let cerca = 0, ex = 0, ez = 0;
		for (const q of p.muertos) { const dx = j.x - q.x, dz = j.z - q.z, d = Math.hypot(dx, dz) || 1; if (d < 3.4 && q.sale <= 0) { cerca++; ex += dx / d / d; ez += dz / d / d; } }
		if (!z && marcha) { if (caido) this.ir(j, e, caido.x, caido.z, 1); else this.alFarol(p, j, e, 2 + (j.id % 3) * 0.6); const k = metaDe(p); this.apuntar(j, k.x, 1, k.z, 0.1); e.giro = this.giro; e.alza = 0; if (j.balas < 16) e.recargar = true; return; }
		if (!z) { const q = p.muertos.filter((o) => o.sale <= 0).sort((a, b) => Math.hypot(a.x - j.x, a.z - j.z) - Math.hypot(b.x - j.x, b.z - j.z))[0]; if (q) { const g = Math.atan2(q.x - j.x, q.z - j.z) + 0.7 * this.lado; e.x = Math.sin(g); e.z = Math.cos(g); } else this.ir(j, e, 0, 4.5, 2); e.giro = this.giro; e.alza = this.alza; if (j.balas < 16) e.recargar = true; if (caido) this.ir(j, e, caido.x, caido.z, 1); return; }
		const d = Math.hypot(z.x - j.x, z.z - j.z), a = MUERTOS[z.clase], dx = (z.x - j.x) / (d || 1), dz = (z.z - j.z) / (d || 1);
		const falla = this.apuntar(j, z.x, (melee ? 0.6 : lanza ? 0.45 : m.punteria > 0.8 ? 0.84 : 0.62) * a.alto, z.z, 0.1 + 0.16 * m.punteria);
		e.giro = this.giro + this.error; e.alza = this.alza + this.error * 0.3;
		if (caido && !peligro) this.ir(j, e, caido.x, caido.z, 1);
		else if (olla && !peligro) this.ir(j, e, olla.x, olla.z, 0.2);
		else if (!peligro) {
			if (melee) {
				if (d > a.radio + 1.5) { e.x += dx; e.z += dz; } else { e.x += -dz * this.lado * 0.5; e.z += dx * this.lado * 0.5; }
				if (j.vida < j.vidaMax * 0.3 && cerca > 2) { e.x = ex * 2; e.z = ez * 2; }
			} else {
				const lejos = esJefe(z.clase) ? 8 : corta ? 4.4 : 7;
				if (d < lejos - 1.5) { e.x -= dx; e.z -= dz; } else if (d > lejos + 4) { e.x += dx; e.z += dz; }
				e.x += -dz * this.lado * 0.7 + ex; e.z += dx * this.lado * 0.7 + ez;
				// No dejarse arrinconar.
				const c = marcha ? 0 : Math.hypot(j.x, j.z); if (c > 14) { e.x -= (j.x / c) * 1.4; e.z -= (j.z / c) * 1.4; }
			}
		}
		// En la marcha nadie deja solo al farol, y menos si el que lo lleva no se atreve a seguir.
		if (marcha && !peligro && !caido) { const l = Math.hypot(j.x - cx, j.z - cz), tope = pasoDe(p) === 'miedo' ? 5 : 7.5; if (l > tope) { e.x = e.z = 0; this.alFarol(p, j, e, 2); } }
		e.atacar = melee ? d < a.radio + 2.6 && falla < 0.8 : falla < 0.14 + a.radio / Math.max(2, d) && d < (lanza ? 13 : corta ? 9 : 99);
		if (j.oficio === 'herrera') { e.segundo = d > 3 && d < 11 && falla < 0.2; e.habilidad = (cerca >= 3 || esJefe(z.clase)) && d < 6 && falla < 0.5; }
		else if (cura) { e.segundo = p.muertos.filter((q) => q.sale <= 0 && Math.hypot(q.x - z.x, q.z - z.z) < 3).length >= 3 && d < 10 && falla < 0.5; e.habilidad = j.vida < j.vidaMax * 0.45 || p.jugadores.some((q) => q !== j && !q.fuera && (q.derribo > 0 || q.vida < q.vidaMax * 0.4) && Math.hypot(q.x - j.x, q.z - j.z) < 4.5); }
		else if (j.oficio === 'pescador') { const cuantos = (r: number) => p.muertos.filter((q) => q.sale <= 0 && Math.hypot(q.x - z.x, q.z - z.z) < r).length; e.segundo = d < 12 && falla < 0.5 && cuantos(3.2) >= 3; e.habilidad = d < 9 && falla < 0.35 && (cuantos(4) >= 5 || cerca >= 5 || (esJefe(z.clase) && cuantos(5) >= 3)); }
		else if (j.oficio === 'bombera') {
			// La Sirena sirve para quitárselos a otro o al farol; la Cortina, donde está el apuro.
			const sobre = (x: number, w: number, r: number) => p.muertos.filter((q) => q.sale <= 0 && q.llama <= 0 && Math.hypot(q.x - x, q.z - w) < r).length, sano = j.vida > j.vidaMax * 0.45;
			e.segundo = sano && Math.hypot(j.x - cx, j.z - cz) < 9 && (sobre(cx, cz, 4.5) >= 3 || p.jugadores.some((q) => q !== j && dePie(q) && q.vida < q.vidaMax * 0.6 && Math.hypot(q.x - j.x, q.z - j.z) < 8 && sobre(q.x, q.z, 3) >= 2));
			e.habilidad = cerca >= 5 || (cerca >= 3 && !sano) || (Math.hypot(j.x - cx, j.z - cz) < 5 && sobre(cx, cz, 5) >= 4);
		} else if (j.oficio === 'cocinero') { const n = p.muertos.filter((q) => q.sale <= 0 && Math.hypot(q.x - z.x, q.z - z.z) < 5).length; e.segundo = d < 12 && falla < 0.5 && n >= 4; e.habilidad = (p.muertos.length > 8 && d < 9) || (esJefe(z.clase) && d < 9); }
		else { e.segundo = cerca >= 2; e.habilidad = p.muertos.length > 5 && d < 11 && falla < 0.3; }
		if (cerca >= 4 && j.cargas > 0 && this.z.n() < 0.03 * m.reflejo) { e.esquivar = true; e.x = ex; e.z = ez; }
	}
}
/** Nombre y cuerpo de los compañeros del juego: cada clase tiene de los dos. */
const VECINOS: Record<Oficio, [string, Genero][]> = { herrera: [['Chela', 'mujer'], ['Fragua', 'hombre'], ['Nita', 'mujer']], electricista: [['Voltio', 'hombre'], ['Chispa', 'mujer'], ['Tito', 'hombre']], curandera: [['Doña Mica', 'mujer'], ['Don Yeyo', 'hombre'], ['Altagracia', 'mujer']], pescador: [['Marea', 'mujer'], ['Don Chelo', 'hombre'], ['Beto', 'hombre']], bombera: [['Capi', 'hombre'], ['Ximena', 'mujer'], ['Sirena', 'mujer']], cocinero: [['Don Sazón', 'hombre'], ['Yuya', 'mujer'], ['Güicho', 'hombre']] };
export const nombreBot = (o: Oficio, i: number) => VECINOS[o][i % 3][0];
export const equipoBot = (o: Oficio, i: number) => equipoSano(o, { ropa: { cuerpo: VECINOS[o][i % 3][1] } });
/** Con quién se llenan los puestos: primero quien aguanta y quien cura, y los demás se turnan según `s`. */
export function completar(hay: Oficio[], n: number, s = 0): Oficio[] {
	const otros: Oficio[] = ['electricista', 'bombera', 'cocinero', 'pescador'], giran = otros.map((_, i) => otros[(i + s) % 4]);
	const r = [...hay]; while (r.length < n) r.push((['herrera', 'curandera', ...giran] as Oficio[]).sort((a, b) => r.filter((o) => o === a).length - r.filter((o) => o === b).length)[0]);
	return r.slice(hay.length);
}
