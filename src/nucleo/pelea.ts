// Cómo se pelea: golpes en fila, tiros y frascos, la segunda y la habilidad de cada clase, y lo que dejan
// en el piso. En sombra (el adelanto del navegador en línea) solo se mueve el cuerpo.
import { arma, MAS_POR_NIVEL, type Arma, type ClaveMod, type ClaveRama, type Golpe3, type Tiro, LISTA_ARMAS } from './armas';
import { AMARRADO, CADENA, CANDELA, CARNADA, CLAVADORA, CORRIENTAZO, CORRO, CORTINA, CORTO, CUERPO, DT, GLOBOS, HERRADURA, HIELO, HUMO, esJefe, LAPIDA, MOJADO, MUERTOS, OFICIOS, OLA, RED, REFLECTOR, SAZON, SIRENA, TOLDO, YUNQUE } from './datos';
import type { Muerto } from './muertos';
import { avisar, danarObra, estalla, dePie, lastimar, tiene, type Accion, type Entrada, type Jugador, type Partida } from './partida';
import { morir } from './partida';

export const armaDe = (j: Jugador): Arma => arma(j.equipo.arma);
export const conMod = (j: Jugador, k: ClaveMod) => j.equipo.mods.includes(k);
export const conRama = (j: Jugador, k: ClaveRama) => j.equipo.ramas.includes(k);
/** Cuánto pega: mejoras, nivel del arma, Sazón y lo que dependa de cómo está. */
export const fuerza = (j: Jugador) => (1 + (j.sazon > 0 ? SAZON.fuerza : 0)) * (j.salto > 0 ? 1 + 0.35 * tiene(j, 'impulso') : 1) * (j.vida > j.vidaMax * 0.9 ? 1 + 0.15 * tiene(j, 'lleno') : 1) * (1 + 0.2 * tiene(j, 'filo')) * (1 + MAS_POR_NIVEL * (j.equipo.nivel - 1));
export const cargador = (j: Jugador) => Math.round((armaDe(j).tiro?.cargador ?? 1) * (1 + 0.45 * tiene(j, 'cargador')));
export const recarga = (j: Jugador) => Math.round((armaDe(j).tiro?.recarga ?? CLAVADORA.recarga) * 0.85 ** tiene(j, 'cargador') * (conRama(j, 'e4') ? 0.75 : 1));
export const espera2 = (j: Jugador) => Math.round(OFICIOS[j.oficio].enfria2 * 0.82 ** tiene(j, 'mano'));
export const espera3 = (j: Jugador) => Math.round(OFICIOS[j.oficio].enfria3 * 0.82 ** tiene(j, 'mano'));
export const manoCura = (j: Jugador | null) => (j ? (1 + 0.25 * tiene(j, 'mata')) * (conRama(j, 'c1') ? 1.3 : 1) : 1);
const LANZAR: Golpe3 = { dura: 30, pega: 11, dano: 0, alcance: 0, arco: 0, empuja: 0, aturde: 0, congela: 0 };
/** La fila de golpes de su arma. Un lanzamiento cuenta como una fila de uno. */
export const golpesDe = (j: Jugador): Golpe3[] => { const a = armaDe(j); return a.golpes ?? (a.lanza ? [{ ...LANZAR, dura: a.lanza.dura, pega: a.lanza.suelta }] : []); };

/** El más cercano dentro de un abanico, para que el golpe vaya a alguien y no al aire. */
export function enAbanico(p: Partida, j: { x: number; z: number }, giro: number, alcance: number, arco: number): Muerto | null {
	const fx = -Math.sin(giro), fz = -Math.cos(giro);
	let m: Muerto | null = null, nota = Infinity;
	for (const z of p.muertos) {
		if (z.sale > 20) continue;
		const dx = z.x - j.x, dz = z.z - j.z, d = Math.hypot(dx, dz) || 1e-3, r = MUERTOS[z.clase].radio, c = (dx * fx + dz * fz) / d;
		if (d - r > alcance || (d > r + 0.5 && c < Math.cos(arco))) continue;
		const n = d - r + (1 - c) * 2;
		if (n < nota) { nota = n; m = z; }
	}
	return m;
}

/** Un tic del arma. Devuelve cuánto se puede caminar mientras tanto. */
export function usarArma(p: Partida, j: Jugador, e: Entrada): number { const a = armaDe(j); return a.tiro ? tirar(p, j, e, a.tiro) : golpear3(p, j, e, a); }

function golpear3(p: Partida, j: Jugador, e: Entrada, a: Arma): number {
	const l = golpesDe(j), lanza = a.lanza;
	if (e.atacar) j.pide = 9; else if (j.pide > 0) j.pide--;
	if (j.salto > 0) j.salto--;
	if (j.accion === 0) {
		if (j.cadena > 0) j.cadena--; else j.combo = 0;
		if (j.pide <= 0) return 1;
		j.pide = 0; j.accion = ((j.combo % l.length) + 1) as Accion; j.at = 0;
		// Con el resorte, el golpe que sigue a un quite sale de lejos.
		if (j.salto > 0 && conMod(j, 'resorte')) { j.salto = 0; j.brio = 1; j.accion = l.length as Accion; } else j.brio = 0;
		avisar(p, 'zumba', j.id, j.accion, j.x, 0, j.z);
	}
	if (j.accion > 3) return 1;
	const g = l[j.accion - 1] ?? l[0], ultimo = j.accion === l.length && l.length > 1, pr = 1 + 0.14 * tiene(j, 'ritmo') + 0.15 * tiene(j, 'suelta'), antes = j.at, lejos = j.brio ? 5 : 1.5;
	j.at += pr;
	// Da un paso hacia quien va a golpear: así el golpe llega.
	if (!lanza && j.at < g.pega) {
		const z = enAbanico(p, j, j.giro, g.alcance + lejos, 0.9);
		if (z) { const dx = z.x - j.x, dz = z.z - j.z, d = Math.hypot(dx, dz) || 1, r = MUERTOS[z.clase].radio; j.giro = Math.atan2(-dx, -dz); if (d > r + 1.35) { const v = j.brio ? 19 : 8.5; j.vx = (dx / d) * v; j.vz = (dz / d) * v; } }
	}
	if (antes < g.pega && j.at >= g.pega) {
		if (lanza) soltarFrasco(p, j, lanza.dano * fuerza(j), lanza.radio);
		else {
			const z0 = enAbanico(p, j, j.giro, g.alcance + 0.4, 1.1);
			if (z0) j.giro = Math.atan2(-(z0.x - j.x), -(z0.z - j.z));
			const dano = g.dano * fuerza(j) * (ultimo && conRama(j, 'h1') ? 1.25 : 1) * (j.brio ? 1.5 : 1), n = barrer(p, j, g.alcance, g.arco, dano, ultimo && conMod(j, 'gancho') ? -0.7 * g.empuja : g.empuja, g.aturde + (j.brio ? 20 : 0), g.congela, 1, a.sangra ?? 0, j, g.junta, a.raja);
			if (n) j.congela = Math.min(7, g.congela - 1 + (n > 2 ? 2 : 0));
			if (!p.sombra) {
				const fx = j.x - Math.sin(j.giro) * 1.5, fz = j.z - Math.cos(j.giro) * 1.5;
				if (g.onda) { avisar(p, 'yunque', j.id, 0, fx, 0, fz, g.onda); golpear(p, j, fx, fz, g.onda, 26 * fuerza(j), 6, 26, 2); }
				if (ultimo && tiene(j, 'onda')) { const r = 3.6 + 1.2 * tiene(j, 'onda'); avisar(p, 'yunque', j.id, 0, j.x, 0, j.z, r); golpear(p, j, j.x, j.z, r, 22 * tiene(j, 'onda') * fuerza(j), 8, 20, 2); }
				if (ultimo && conMod(j, 'brasa')) dejar(p, 2, fx, fz, 1.9, 200, j, 1);
				if (ultimo && conMod(j, 'marejada')) soltarOla(p, j, 0.42, 0.7, 0.6);
				if (ultimo && conMod(j, 'filazo')) { p.vuelos.push({ id: p.sigue++, clase: 5, x: fx, y: 1, z: fz, vx: -Math.sin(j.giro) * 15, vy: 0, vz: -Math.cos(j.giro) * 15, vive: 34, rebota: 0, de: j.id, ya: [], dano: dano * 0.7 }); avisar(p, 'eco', j.id, 0, j.x, 0, j.z, j.giro); }
				if (conMod(j, 'aji')) for (const z of p.muertos) if (z.ultimo === j.id && z.dolio === p.t) { z.quema = Math.max(z.quema, 110); z.mal = j.id; }
				if (ultimo && a.sahuma) dejar(p, 1, j.x, j.z, 2.8, a.sahuma, j, 0.45);
				if (conMod(j, 'eco')) p.ecos.push({ t: 14, de: j.id, x: j.x, z: j.z, giro: j.giro, alcance: g.alcance + 0.3, arco: g.arco, dano: dano * 0.5, yunque: 0 });
				if (conRama(j, 'h9') && Math.hypot(j.x - p.farol.x, j.z - p.farol.z) < 3.4 && p.farol.vida > 0 && p.farol.vida < p.farol.max) { p.farol.vida = Math.min(p.farol.max, p.farol.vida + 5); avisar(p, 'aviva', j.id, 5, p.farol.x, 2, p.farol.z); }
				for (const o of p.obras) {
					const dx = o.x - j.x, dz = o.z - j.z, d = Math.hypot(dx, dz);
					if (j.oficio !== 'herrera' || estalla(o.clase) || o.vida >= o.vidaMax || d > 2.6 || (d > 1 && (-Math.sin(j.giro) * dx - Math.cos(j.giro) * dz) / d < 0.3)) continue;
					o.vida = Math.min(o.vidaMax, o.vida + g.dano); avisar(p, 'arregla', o.id, 0, o.x, 0.8, o.z);
				}
			}
		}
	}
	if (j.at >= g.dura) { j.combo = j.accion % l.length; j.cadena = ultimo ? 8 : CADENA; j.accion = 0; j.at = 0; j.brio = 0; }
	return j.at > g.pega + 6 || j.accion === 0 ? Math.max(0.72, a.frena ?? 0) : a.frena ?? (lanza ? 0.72 : 0.42);
}
/** Golpe en abanico. Devuelve a cuántos les dio. */
function barrer(p: Partida, j: { x: number; z: number; giro: number }, alcance: number, arco: number, dano: number, empuja: number, aturde: number, congela: number, tipo: number, sangra = 0, de = j as Jugador, junta = false, raja = false): number {
	const fx = -Math.sin(j.giro), fz = -Math.cos(j.giro);
	let n = 0;
	for (const z of [...p.muertos]) {
		const m = MUERTOS[z.clase], dx = z.x - j.x, dz = z.z - j.z, d = Math.hypot(dx, dz) || 1e-3;
		if (z.sale > 20 || d - m.radio > alcance || (d > m.radio + 0.45 && (dx * fx + dz * fz) / d < Math.cos(Math.min(Math.PI, arco)))) continue;
		n++;
		if (p.sombra) continue;
		// Al jalar se queda corto: que lleguen a tus pies, no detrás de ti.
		const k = empuja < 0 ? Math.min(1, d / 3) : 1, ux = (dx / d) * 0.6 + fx * 0.4, uz = (dz / d) * 0.6 + fz * 0.4;
		if (raja && z.lapida > 0) { z.lapida = 0; z.aturde = Math.max(z.aturde, 40); avisar(p, 'lapida', z.id, 0, z.x, 1, z.z); }
		if (sangra) { z.sangra = Math.max(z.sangra, sangra); z.mal = de.id; }
		herir(p, z, dano * (raja && (z.clase === 'lapidao' || z.clase === 'toldero' || z.clase === 'tamborero' || esJefe(z.clase)) ? 1.35 : 1), de, junta ? { ix: 0, iz: 0, aturde, congela, tipo } : { ix: ux * empuja * k, iz: uz * empuja * k, aturde, congela, tipo });
		if (junta && z.vida > 0) llevar(z, j.x + fx * 2.3, j.z + fz * 2.3, 0.75);
	}
	if (!p.sombra) for (const o of [...p.obras]) if (estalla(o.clase)) { const dx = o.x - j.x, dz = o.z - j.z, d = Math.hypot(dx, dz) || 1e-3; if (d < alcance + 0.4 && (d < 0.9 || (dx * fx + dz * fz) / d > Math.cos(Math.min(Math.PI, arco)))) danarObra(p, o, dano, de); }
	return n;
}
/** Golpe en círculo. */
export function golpear(p: Partida, j: Jugador | null, x: number, z: number, r: number, dano: number, empuja: number, aturde: number, tipo: number) {
	for (const q of [...p.muertos]) {
		const dx = q.x - x, dz = q.z - z, d = Math.hypot(dx, dz) || 1e-3;
		if (d - MUERTOS[q.clase].radio > r) continue;
		herir(p, q, dano * (1 - 0.35 * Math.min(1, d / r)), j, { ix: (dx / d) * empuja, iz: (dz / d) * empuja, aturde, congela: 3, tipo });
	}
	for (const o of [...p.obras]) if (estalla(o.clase) && p.obras.includes(o) && Math.hypot(o.x - x, o.z - z) < r + 0.4) danarObra(p, o, dano, j);
}

/** Lo desliza hacia un punto; `k` es cuánto del camino hace. A los pesados se les mueve menos y a los jefes nada. */
export function llevar(z: Muerto, x: number, w: number, k: number) { if (esJefe(z.clase)) return; const f = 6.5 * k * Math.min(1, 1.6 / MUERTOS[z.clase].peso); z.ix = (x - z.x) * f; z.iz = (w - z.z) * f; }
/** Lo amarra. A un jefe solo le pesa la red. */
export function amarrar(p: Partida, z: Muerto, dura: number, j: Jugador) {
	if (z.vida <= 0 || z.sale > 20) return; const t = Math.round(dura * (conRama(j, 'p1') ? 1.4 : 1));
	if (esJefe(z.clase)) { z.lento = Math.max(z.lento, t); return; }
	z.red = Math.max(z.red, t); z.aturde = Math.max(z.aturde, t); z.ataca = 0;
}
/** Una red que cae: pega poco, los junta en el centro y los deja amarrados. */
function caerRed(p: Partida, j: Jugador, x: number, z: number, r: number, dano: number, dura: number) {
	avisar(p, 'red', j.id, 0, x, 0, z, r); if (p.sombra) return;
	for (const q of [...p.muertos]) { if (q.sale > 20 || Math.hypot(q.x - x, q.z - z) - MUERTOS[q.clase].radio > r) continue; herir(p, q, dano, j, { ix: 0, iz: 0, aturde: 20, congela: 3, tipo: 13 }); llevar(q, x, z, 0.72); amarrar(p, q, dura, j); }
}
/** Suelta una ola hacia el frente. `largo` y `ancho` van sobre los de la habilidad. */
function soltarOla(p: Partida, j: Jugador, largo: number, ancho: number, k: number, vuelve = 0) {
	const m = 1 + 0.3 * tiene(j, 'marea'); avisar(p, 'ola', j.id, 0, j.x, 0, j.z, j.giro); if (p.sombra) return;
	p.vuelos.push({ id: p.sigue++, clase: 4, x: j.x - Math.sin(j.giro) * 0.6, y: OLA.ancho * ancho * m, z: j.z - Math.cos(j.giro) * 0.6, vx: -Math.sin(j.giro) * OLA.v, vy: 0, vz: -Math.cos(j.giro) * OLA.v, vive: Math.round(OLA.vive * largo), rebota: vuelve, de: j.id, ya: [], dano: OLA.dano * m * k * fuerza(j) });
}
/** Un tic de la ola: se lleva a quien toque, una sola vez cada uno le duele. Devuelve si ya se acabó. */
export function correrOla(p: Partida, v: Partida['vuelos'][number]): boolean {
	const j = p.jugadores.find((q) => q.id === v.de) ?? null, l = Math.hypot(v.vx, v.vz) || 1, fx = v.vx / l, fz = v.vz / l, toca = (x: number, z: number, r: number) => { const dx = x - v.x, dz = z - v.z, a = dx * fx + dz * fz; return a > -1.1 - r && a < 0.7 + r && Math.abs(dx * -fz + dz * fx) < v.y + r; };
	for (const z of [...p.muertos]) {
		if (z.sale > 20 || !toca(z.x, z.z, MUERTOS[z.clase].radio)) continue;
		z.moja = OLA.moja; z.quema = 0;
		if (!esJefe(z.clase)) { const k = Math.min(1, 1.5 / MUERTOS[z.clase].peso); z.ix = v.vx * k; z.iz = v.vz * k; }
		if (v.ya.includes(z.id)) continue; v.ya.push(z.id); herir(p, z, v.dano, j, { ix: 0, iz: 0, aturde: OLA.aturde, congela: 0, tipo: 13 });
	}
	if (j && conRama(j, 'p5')) {
		for (const q of p.jugadores) if (!v.ya.includes(q.id) && toca(q.x, q.z, 0.5)) { v.ya.push(q.id); curar(p, q, 25, j); }
		if (!v.ya.includes(0) && p.farol.vida > 0 && p.farol.vida < p.farol.max && toca(p.farol.x, p.farol.z, 1)) { v.ya.push(0); p.farol.vida = Math.min(p.farol.max, p.farol.vida + 35); avisar(p, 'aviva', j.id, 35, p.farol.x, 2, p.farol.z); }
	}
	const pared = p.mundo.rayo(v.x, 0.9, v.z, fx, 0, fz, 0.5).caja;
	if (v.vive > 0 && !pared) return false;
	if (v.rebota-- > 0) { v.vx = -v.vx; v.vz = -v.vz; v.vive = OLA.vive; v.ya = []; avisar(p, 'ola', v.de, 1, v.x, 0, v.z, Math.atan2(-v.vx, -v.vz)); return false; }
	return true;
}
function tirar(p: Partida, j: Jugador, e: Entrada, t: Tiro): number {
	j.abre = Math.max(0, j.abre - 0.0011);
	if (j.recarga <= 0 && ((e.recargar && j.balas < cargador(j)) || j.balas <= 0)) { j.recarga = recarga(j); avisar(p, 'recarga', j.id); }
	if (!e.atacar || j.accion > 3) return 1;
	if (j.recarga > 0) { if (j.enfria <= 0) { j.enfria = 18; avisar(p, 'vacio', j.id); } return 0.9; }
	if (j.enfria > 0) return 0.62;
	j.enfria = Math.max(2, Math.round(t.cada / (1 + 0.14 * tiene(j, 'ritmo')))); j.balas--; j.cuenta++;
	const tres = conMod(j, 'abanico'), n = tres ? (t.salen > 1 ? t.salen + 4 : 3) : t.salen, dano = t.dano * (tres && t.salen === 1 ? 0.52 : 1), a = p.azar;
	let cabezas = 0;
	for (let i = 0; i < n; i++) {
		const roto = t.salen > 1 ? t.tope * (tres ? 1.5 : 1) : j.abre + (t.abre ? 0 : t.tope), lado = tres && t.salen === 1 ? (i - 1) * 0.085 : 0;
		if (unTiro(p, j, t, dano, j.giro + lado + (a.n() - 0.5) * 2 * roto, j.alza + (a.n() - 0.5) * 2 * roto, i)) cabezas++;
	}
	j.abre = Math.min(t.tope, j.abre + t.abre);
	if (cabezas && conRama(j, 'e5')) j.balas++;
	if (j.balas <= 0) { j.recarga = recarga(j); avisar(p, 'recarga', j.id); }
	return 0.62;
}
/** A qué distancia pasa un tiro por un barril; infinito si no lo toca. */
function enBarril(o: { x: number; z: number }, j: Jugador, dx: number, dy: number, dz: number) { const h = Math.hypot(dx, dz) || 1, ox = o.x - j.x, oz = o.z - j.z, t = (ox * dx + oz * dz) / (h * h), y = CUERPO.hombro + dy * t; return t > 0 && y > -0.1 && y < 1.15 && Math.abs(ox * dz - oz * dx) / h < 0.44 ? Math.max(0, t - 0.4) : Infinity; }
/** Una bala, clavo, grapa o dardo. Devuelve si dio en una cabeza. */
function unTiro(p: Partida, j: Jugador, t: Tiro, dano: number, g: number, b: number, i: number): boolean {
	const dx = -Math.sin(g) * Math.cos(b), dy = Math.sin(b), dz = -Math.cos(g) * Math.cos(b), presion = conMod(j, 'presion'), empuja = t.empuja * (presion ? 2 : 1), pared = p.mundo.rayo(j.x, CUERPO.hombro, j.z, dx, dy, dz, t.alcance * (presion ? 1.35 : 1)).d, barril = p.obras.filter((o) => estalla(o.clase)).map((o) => ({ o, d: enBarril(o, j, dx, dy, dz) })).filter((q) => q.d < pared).sort((a, b) => a.d - b.d)[0], tope = barril?.d ?? pared, l = tocados(p, j.x, CUERPO.hombro, j.z, dx, dy, dz, tope);
	let fin = tope, quedan = 1 + t.pasa + tiene(j, 'pasa'), acabo = false; const ya: Muerto[] = [];
	const ultimo = j.balas <= 0 && conRama(j, 'e6') && i === 0;
	for (const q of l) {
		if (quedan-- <= 0) break;
		fin = q.d;
		if (p.sombra) continue;
		const sangraba = q.z.sangra > 0;
		const alto = MUERTOS[q.z.clase].alto, cabeza = q.y > alto * 0.76, paro = parado(q.z, dx, dz), cae = t.salen > 1 ? Math.max(0.35, 1 - Math.max(0, q.d - 5) / 11) : 1;
		if (cabeza) acabo = true;
		// El arpón arranca la lápida de un tirón.
		if (paro && t.jala) { q.z.lapida = 0; q.z.aturde = 40; avisar(p, 'lapida', q.z.id, 0, q.z.x, 1, q.z.z); llevar(q.z, j.x + dx * 2, j.z + dz * 2, 0.5); break; }
		if (!paro) {
			if (t.moja) { q.z.moja = Math.max(q.z.moja, t.moja); q.z.quema = 0; q.z.lento = Math.max(q.z.lento, 10); }
			if (t.frio) enfriar(p, q.z);
			if (t.sangra) { q.z.sangra = Math.max(q.z.sangra, t.sangra); q.z.mal = j.id; }
			if (t.veneno) { q.z.veneno = Math.max(q.z.veneno, t.veneno); q.z.mal = j.id; }
			if (conMod(j, 'cepo') && q.y < alto * 0.45 && !esJefe(q.z.clase)) { q.z.aturde = Math.max(q.z.aturde, 34); q.z.lento = Math.max(q.z.lento, 80); }
			if (conMod(j, 'carga') && ++q.z.clavos >= (t.salen > 1 ? 12 : t.cada > 30 ? 2 : 6)) { q.z.clavos = 0; avisar(p, 'revienta', j.id, 2, q.z.x, 1, q.z.z, 2.4); golpear(p, j, q.z.x, q.z.z, 2.4, 42 * fuerza(j), 6, 22, 2); }
		}
		ya.push(q.z);
		herir(p, q.z, dano * cae * fuerza(j) * (sangraba && conMod(j, 'deshuesa') ? 1.45 : 1) * (cabeza ? t.cabeza + 0.4 * tiene(j, 'ojo') : 1), j, { ix: dx * empuja, iz: dz * empuja, aturde: t.dano > 40 ? 20 : 3, congela: 1, tipo: cabeza ? 4 : 3, y: q.y, dx, dz });
		if (t.jala && q.z.vida > 0) { traer(p, j, q.z); if (conMod(j, 'cabo')) { const s = p.muertos.filter((o) => o !== q.z && !l.some((w) => w.z === o) && o.sale <= 0 && Math.hypot(o.x - q.z.x, o.z - q.z.z) < 3).sort((a, b) => Math.hypot(a.x - q.z.x, a.z - q.z.z) - Math.hypot(b.x - q.z.x, b.z - q.z.z))[0]; if (s) { avisar(p, 'brinca', j.id, 0, q.z.x, 1.2, q.z.z, s.x, s.z); herir(p, s, dano * 0.6 * fuerza(j), j, { ix: 0, iz: 0, aturde: 12, congela: 1, tipo: 3 }); if (s.vida > 0) traer(p, j, s); } } }
		if (tiene(j, 'chispa') && i === 0 && j.cuenta % (t.cada > 30 ? 2 : 6) === 0) saltar(p, j, q.z, tiene(j, 'chispa'), 18, 14);
		if (paro) break;
		if (quedan > 0) fin = tope;
	}
	if (!p.sombra && ya.length && conMod(j, 'rebote')) { const z = ya[ya.length - 1]; let d = 6, s: Muerto | null = null; for (const o of p.muertos) { const k = Math.hypot(o.x - z.x, o.z - z.z); if (k < d && !ya.includes(o) && o.sale <= 0) { d = k; s = o; } } if (s) { avisar(p, 'brinca', j.id, 0, z.x, 1.2, z.z, s.x, s.z); if (t.veneno) { s.veneno = Math.max(s.veneno, t.veneno); s.mal = j.id; } herir(p, s, dano * 0.6 * fuerza(j), j, { ix: 0, iz: 0, aturde: 3, congela: 1, tipo: 3 }); } }
	if (barril && fin === tope && !p.sombra) danarObra(p, barril.o, dano * fuerza(j), j);
	avisar(p, 'clavo', j.id, l.length && fin < tope ? 1 : 0, j.x + dx * fin, CUERPO.hombro + dy * fin, j.z + dz * fin, i);
	if (ultimo && !p.sombra) { avisar(p, 'revienta', j.id, 2, j.x + dx * fin, 0.8, j.z + dz * fin, 2.6); golpear(p, j, j.x + dx * fin, j.z + dz * fin, 2.6, 60 * fuerza(j), 8, 30, 2); }
	return acabo;
}
/** Lo trae hasta quedar a un paso de quien jala. */
function traer(p: Partida, j: Jugador, z: Muerto) { const dx = z.x - j.x, dz = z.z - j.z, d = Math.hypot(dx, dz) || 1; if (d > 2) llevar(z, j.x + (dx / d) * 1.9, j.z + (dz / d) * 1.9, 0.95); if (!esJefe(z.clase)) { z.aturde = Math.max(z.aturde, 34); z.ataca = 0; } }
/** Muertos que toca un rayo, del más cercano al más lejano. */
export function tocados(p: Partida, x: number, y: number, z: number, dx: number, dy: number, dz: number, max: number, extra = 0.06): { z: Muerto; d: number; y: number }[] {
	const l: { z: Muerto; d: number; y: number }[] = [], h = dx * dx + dz * dz;
	for (const q of p.muertos) {
		const m = MUERTOS[q.clase];
		if (q.sale > 30) continue;
		const ox = q.x - x, oz = q.z - z, r = m.radio + extra, t = (ox * dx + oz * dz) / h, c = ox * ox + oz * oz - t * t * h;
		if (t < 0 || c > r * r) continue;
		const d = Math.max(0, t - Math.sqrt((r * r - c) / h)), en = y + dy * d - (q.globos > 0 ? GLOBOS.alto : 0), tapan = q.globos > 0 ? 1.5 : 0;
		if (d > max || en < -0.05 || en > m.alto + 0.08 + tapan) continue;
		l.push({ z: q, d, y: en });
	}
	return l.sort((a, b) => a.d - b.d);
}
/** Si la lápida para lo que viene en esa dirección. */
const parado = (z: Muerto, dx: number, dz: number) => z.lapida > 0 && z.aturde <= 0 && -dx * -Math.sin(z.giro) + -dz * -Math.cos(z.giro) > 0.25;

// ── Frascos ───────────────────────────────────────────────────────────────────────────────────────
export const FRASCO = { v: 20, sube: 2.4, cae: 11 };
function soltarFrasco(p: Partida, j: Jugador, dano: number, radio: number) {
	avisar(p, 'frasco', j.id, 0, j.x, 1.4, j.z); if (p.sombra) return;
	const c = Math.cos(j.alza), v = FRASCO.v;
	p.vuelos.push({ id: p.sigue++, clase: armaDe(j).lanza?.red ? 3 : 2, x: j.x - Math.sin(j.giro) * 0.5, y: 1.45, z: j.z - Math.cos(j.giro) * 0.5, vx: -Math.sin(j.giro) * c * v, vy: Math.sin(j.alza) * v + FRASCO.sube, vz: -Math.cos(j.giro) * c * v, vive: 110, rebota: conMod(j, 'brinco') ? 1 : 0, de: j.id, ya: [], dano, radio: radio * (1 + 0.2 * tiene(j, 'frasco')), chico: false });
}
/** Un tic de un frasco por el aire. Devuelve si ya reventó. */
export function volarFrasco(p: Partida, v: Partida['vuelos'][number]): boolean {
	v.vy -= FRASCO.cae * DT;
	const j = p.jugadores.find((q) => q.id === v.de) ?? null, l = Math.hypot(v.vx, v.vz) || 1, z = p.muertos.find((q) => q.sale <= 20 && !v.ya.includes(q.id) && v.y < MUERTOS[q.clase].alto + 0.2 && Math.hypot(q.x - v.x, q.z - v.z) < MUERTOS[q.clase].radio + (v.clase === 3 ? 1.2 : 0.35));
	if (!z && v.y > 0.12 && v.vive > 0 && !p.mundo.rayo(v.x, v.y, v.z, v.vx / l, 0, v.vz / l, 0.4).caja) return false;
	const r = v.radio ?? 2, a = j ? armaDe(j).lanza : undefined;
	if (v.clase === 3 && j) {
		// Cae en medio de los que tenga debajo, no donde rozó al primero.
		const l = p.muertos.filter((q) => q.sale <= 20 && Math.hypot(q.x - v.x, q.z - v.z) < r); if (l.length) { v.x = l.reduce((s, q) => s + q.x, 0) / l.length; v.z = l.reduce((s, q) => s + q.z, 0) / l.length; }
		const plomo = conMod(j, 'plomos'); caerRed(p, j, v.x, v.z, r, v.dano * (plomo ? 1.3 : 1), (a?.red ?? 60) * (v.chico ? 0.6 : 1));
		if (plomo) { avisar(p, 'yunque', j.id, 0, v.x, 0, v.z, r); golpear(p, j, v.x, v.z, r, 16 * fuerza(j), 0, 80, 2); }
		if (conMod(j, 'anzuelos')) for (const q of p.muertos) if (q.red > 0 && Math.hypot(q.x - v.x, q.z - v.z) < r + 0.4) { q.sangra = Math.max(q.sangra, 180); q.mal = j.id; }
	} else { avisar(p, 'revienta', v.de, a?.quema ? 5 : 0, v.x, Math.max(0.2, v.y), v.z, r); golpear(p, j, v.x, v.z, r, v.dano, 3.5, 16, 11); }
	if (j && a?.cura) for (const q of p.jugadores) if (Math.hypot(q.x - v.x, q.z - v.z) < r * 1.7 + 0.4) curar(p, q, a.cura * (v.chico ? 0.4 : 1) * (q === j ? 0.6 : 1), j);
	if (j && a?.quema) dejar(p, 2, v.x, v.z, r * 0.85, v.chico ? 50 : a.quema, j, 0.8);
	if (j && conMod(j, 'miel') && !v.chico) dejar(p, 3, v.x, v.z, r * 0.9, 210, j, 1);
	if (j && conMod(j, 'brasero') && !v.chico) dejar(p, 2, v.x, v.z, r * 0.75, 130, j, 0.8);
	if (j && conMod(j, 'racimo') && !v.chico) for (let i = 0; i < 3; i++) { const g = p.azar.entre(0, 6.28); p.vuelos.push({ ...v, id: p.sigue++, y: Math.max(0.6, v.y), vx: Math.sin(g) * 4.5, vy: 4.5, vz: Math.cos(g) * 4.5, vive: 60, rebota: 0, ya: z ? [z.id] : [], dano: v.dano * 0.4, radio: r * 0.65, chico: true }); }
	if (v.rebota-- > 0) { let d = 8, s: Muerto | null = null; for (const o of p.muertos) { const k = Math.hypot(o.x - v.x, o.z - v.z); if (k > r * 0.7 && k < d && o.sale <= 0) { d = k; s = o; } } if (s) { const t = Math.max(0.35, d / 12); v.vx = (s.x - v.x) / t; v.vz = (s.z - v.z) / t; v.y = Math.max(0.5, v.y); v.vy = (FRASCO.cae * t) / 2 + (0.9 - v.y) / t; v.vive = 90; v.dano *= 0.8; if (z) v.ya.push(z.id); return false; } }
	return true;
}
export function curar(p: Partida, j: Jugador, n: number, de: Jugador | null, callado = false) {
	if (!dePie(j) || j.vida >= j.vidaMax) return;
	n = Math.min(j.vidaMax - j.vida, n * manoCura(de)); j.vida += n; if (de) de.hecho += n;
	if (!callado) avisar(p, 'cura', j.id, Math.max(1, Math.round(n)), j.x, 1.2, j.z);
}

// ── La segunda y la habilidad ─────────────────────────────────────────────────────────────────────
export function empezar2(p: Partida, j: Jugador) { j.accion = 4; j.at = 0; j.e2 = espera2(j); if (j.oficio === 'electricista') avisar(p, 'corriente', j.id, 0, j.x, 0, j.z, j.giro); else avisar(p, 'zumba', j.id, 4, j.x, 0, j.z); }
export function segundo(p: Partida, j: Jugador): number {
	j.at++;
	if (j.oficio === 'electricista') {
		if (j.at === CORRIENTAZO.pega) { const n = barrer(p, j, CORRIENTAZO.alcance, CORRIENTAZO.arco, CORRIENTAZO.dano * fuerza(j), CORRIENTAZO.empuja, CORRIENTAZO.aturde, CORRIENTAZO.congela, 5); if (n) j.congela = 3; if (!p.sombra && conRama(j, 'e2')) dejar(p, 4, j.x - Math.sin(j.giro) * 2, j.z - Math.cos(j.giro) * 2, 2.2, 170, j, 1); }
		if (j.at >= CORRIENTAZO.dura) { j.accion = 0; j.at = 0; }
		return 0.6;
	}
	if (j.at === 8 && !p.sombra) {
		if (j.oficio === 'herrera') {
			const z = enAbanico(p, j, j.giro, 14, 0.35), g = z ? Math.atan2(-(z.x - j.x), -(z.z - j.z)) : j.giro;
			p.vuelos.push({ id: p.sigue++, clase: 0, x: j.x, y: 1.15, z: j.z, vx: -Math.sin(g) * HERRADURA.v, vy: 0, vz: -Math.cos(g) * HERRADURA.v, vive: HERRADURA.vive, rebota: HERRADURA.rebotes + 2 * tiene(j, 'rebote'), de: j.id, ya: [], dano: HERRADURA.dano * fuerza(j) });
			avisar(p, 'herradura', j.id, 0, j.x, 0, j.z);
		} else if (j.oficio === 'bombera') sirena(p, j);
		else if (j.oficio === 'cocinero') { const [x, w] = monton(p, j, CARNADA.alcance, 0.5, 5); servir(p, j, x, w, 1); }
		else if (j.oficio === 'pescador') {
			// La red cae donde hay más: se prueba con cada uno que esté enfrente.
			const [x, w] = monton(p, j, RED.alcance, 0.5, RED.radio * (1 + 0.2 * tiene(j, 'malla')));
			caerRed(p, j, x, w, RED.radio * (1 + 0.2 * tiene(j, 'malla')), RED.dano * fuerza(j), RED.dura);
		} else {
			// El humo cae donde está el montón más cercano hacia donde mira.
			const z = enAbanico(p, j, j.giro, HUMO.alcance, 0.5), d = z ? Math.hypot(z.x - j.x, z.z - j.z) : 5, x = z ? z.x : j.x - Math.sin(j.giro) * d, w = z ? z.z : j.z - Math.cos(j.giro) * d, k = 1 + 0.25 * tiene(j, 'humo');
			dejar(p, 0, x, w, HUMO.radio * k, Math.round(HUMO.dura * k * (conRama(j, 'c4') ? 1.5 : 1)), j, 1);
		}
	}
	if (j.at >= 20) { j.accion = 0; j.at = 0; }
	return 0.7;
}
/** El punto donde caben más muertos, de los que tiene enfrente; si no hay nadie, unos pasos adelante. */
function monton(p: Partida, j: Jugador, alcance: number, arco: number, r: number): [number, number] {
	const fx = -Math.sin(j.giro), fz = -Math.cos(j.giro); let mejor = 0, x = j.x + fx * 5, w = j.z + fz * 5;
	for (const z of p.muertos) { if (z.sale > 20) continue; const dx = z.x - j.x, dz = z.z - j.z, d = Math.hypot(dx, dz) || 1e-3; if (d > alcance || (d > 1.5 && (dx * fx + dz * fz) / d < Math.cos(arco))) continue; let n = 0.02 * (alcance - d); for (const q of p.muertos) if (q.sale <= 20 && Math.hypot(q.x - z.x, q.z - z.z) < r) n += q.red > 0 ? 0.3 : 1; if (n > mejor) { mejor = n; x = z.x; w = z.z; } }
	return [x, w];
}
export function empezar3(p: Partida, j: Jugador) {
	j.accion = 5; j.at = 0; j.e3 = espera3(j);
	if (j.oficio === 'herrera') { const z = enAbanico(p, j, j.giro, 7, 0.6); const d = z ? Math.max(1, Math.hypot(z.x - j.x, z.z - j.z) - 0.9) : YUNQUE.largo, l = Math.min(YUNQUE.largo + 1.2, d); if (z) j.giro = Math.atan2(-(z.x - j.x), -(z.z - j.z)); j.ex = -Math.sin(j.giro) * l; j.ez = -Math.cos(j.giro) * l; j.limpio = Math.max(j.limpio, YUNQUE.vuela + 6); }
	avisar(p, 'zumba', j.id, 5, j.x, 0, j.z);
}
export function habilidad(p: Partida, j: Jugador) {
	j.at++;
	if (j.oficio === 'herrera') {
		if (j.at <= YUNQUE.vuela) { j.vx = (j.ex / YUNQUE.vuela) / DT; j.vz = (j.ez / YUNQUE.vuela) / DT; }
		else { j.vx = j.vz = 0; }
		if (j.at === YUNQUE.vuela) {
			const k = 1 + 0.3 * tiene(j, 'yunque');
			avisar(p, 'yunque', j.id, 1, j.x, 0, j.z, YUNQUE.radio * k);
			j.congela = YUNQUE.congela;
			if (!p.sombra) { golpear(p, j, j.x, j.z, YUNQUE.radio * k, YUNQUE.dano * k * fuerza(j), YUNQUE.empuja, YUNQUE.aturde, 2); if (conRama(j, 'h3')) p.ecos.push({ t: 55, de: j.id, x: j.x, z: j.z, giro: 0, alcance: 0, arco: 0, dano: YUNQUE.dano * k * 0.7 * fuerza(j), yunque: YUNQUE.radio * k }); }
		}
		if (j.at >= YUNQUE.vuela + 14) { j.accion = 0; j.at = 0; }
		return;
	}
	if (j.at === 9 && !p.sombra) {
		if (j.oficio === 'electricista') {
			const z = enAbanico(p, j, j.giro, CORTO.alcance, 0.45);
			if (z) saltar(p, j, z, CORTO.saltos + 3 * tiene(j, 'cadena') + (conRama(j, 'e1') ? 3 : 0), CORTO.dano, CORTO.aturde);
			else avisar(p, 'rayo', j.id, 0, j.x, 1.2, j.z, j.x - Math.sin(j.giro) * 5, j.z - Math.cos(j.giro) * 5);
			for (const o of p.obras) if ((o.clase === 'torreta' || o.clase === 'bobina') && Math.hypot(o.x - j.x, o.z - j.z) < 12) { o.carga = CORTO.carga; avisar(p, 'rayo', j.id, 1, j.x, 1.2, j.z, o.x, o.z); }
		} else if (j.oficio === 'bombera') { const k = 1 + 0.5 * tiene(j, 'chorro'); dejar(p, 6, j.x, j.z, CORTINA.radio * (conRama(j, 'b4') ? 1.25 : 1), Math.round(CORTINA.dura * (conRama(j, 'b6') ? 1.5 : 1)), j, k); }
		else if (j.oficio === 'cocinero') sazonar(p, j);
		else if (j.oficio === 'pescador') soltarOla(p, j, conRama(j, 'p4') ? 1.4 : 1, 1, 1, conRama(j, 'p6') ? 1 : 0);
		else {
			const r = CORRO.radio * (1 + 0.25 * tiene(j, 'corro')); dejar(p, 5, j.x, j.z, r, CORRO.dura, j, 1);
			for (const q of p.jugadores) if (Math.hypot(q.x - j.x, q.z - j.z) < r) curar(p, q, 18, j);
		}
	}
	if (j.at >= 24) { j.accion = 0; j.at = 0; }
}
/** Todos los que la oigan dejan lo suyo y van por ella; a los jefes no les importa. */
function sirena(p: Partida, j: Jugador) {
	const k = 1 + 0.25 * tiene(j, 'sirena'), r = SIRENA.radio * k, t = Math.round(SIRENA.dura * k); j.escudo = t; avisar(p, 'sirena', j.id, 0, j.x, 1.4, j.z, r);
	for (const z of p.muertos) if (!esJefe(z.clase) && z.sale <= 20 && Math.hypot(z.x - j.x, z.z - j.z) < r) { z.tras = j.id; z.llama = t; z.oculto = false; z.quieto = 0; if (z.contra !== 0) z.ataca = 0; }
}
function servir(p: Partida, j: Jugador, x: number, z: number, k: number) { const q = { x, z }; p.mundo.empujar(q, 0.4, true); dejar(p, 7, q.x, q.z, CARNADA.radio * (k < 1 ? 0.75 : 1), Math.round(CARNADA.dura * (k < 1 ? 0.6 : 1)), j, k); }
function sazonar(p: Partida, j: Jugador) {
	const t = Math.round(SAZON.dura * (conRama(j, 'k1') ? 1.4 : 1)); avisar(p, 'sazon', j.id, 0, j.x, 0, j.z, SAZON.radio);
	for (const q of p.jugadores) if (dePie(q) && Math.hypot(q.x - j.x, q.z - j.z) < SAZON.radio) { q.sazon = Math.max(q.sazon, t); curar(p, q, SAZON.cura, j); if (conRama(j, 'k2')) { q.balas = Math.max(q.balas, cargador(q)); q.recarga = 0; q.cargas = Math.max(q.cargas, 2 + tiene(q, 'saque')); } }
}
/** Un polvo helado más. Al juntar bastantes se queda tieso; a un jefe solo lo pone lento. */
export function enfriar(p: Partida, z: Muerto) {
	z.lento = Math.max(z.lento, 40); if (z.hielo > 0 || ++z.frio < HIELO.junta * (esJefe(z.clase) ? 4 : 1)) return;
	z.frio = 0; avisar(p, 'hielo', z.id, 0, z.x, 1, z.z); if (esJefe(z.clase)) { z.lento = 200; return; } z.hielo = HIELO.dura; z.aturde = Math.max(z.aturde, HIELO.dura); z.ataca = 0;
}
/** Un tic del filazo: corta a cada quien una vez. */
export function correrFilo(p: Partida, v: Partida['vuelos'][number]): boolean {
	const j = p.jugadores.find((q) => q.id === v.de) ?? null; for (const z of [...p.muertos]) if (z.sale <= 20 && !v.ya.includes(z.id) && Math.hypot(z.x - v.x, z.z - v.z) < MUERTOS[z.clase].radio + 0.8) { v.ya.push(z.id); herir(p, z, v.dano, j, { ix: v.vx * 0.25, iz: v.vz * 0.25, aturde: 16, congela: 2, tipo: 1 }); }
	return v.vive <= 0 || !!p.mundo.rayo(v.x, 1, v.z, Math.sign(v.vx) * (Math.abs(v.vx) > Math.abs(v.vz) ? 1 : 0), 0, Math.sign(v.vz) * (Math.abs(v.vz) >= Math.abs(v.vx) ? 1 : 0), 0.5).caja;
}
/** Si alguna Cortina cubre el farol, cuánto del daño le pasa. */
export const cubierto = (p: Partida) => (p.nubes.some((n) => n.clase === 6 && Math.hypot(n.x - p.farol.x, n.z - p.farol.z) < n.r + 0.6) ? CORTINA.deja : 1);
/** Corriente que brinca de uno a otro. */
export function saltar(p: Partida, j: Jugador, z: Muerto, saltos: number, dano: number, aturde: number, x = j.x, w = j.z) {
	let q: Muerto | undefined = z;
	const ya: Muerto[] = [];
	while (q && saltos-- > 0) {
		ya.push(q); avisar(p, 'rayo', j.id, 0, x, 1.2, w, q.x, q.z);
		x = q.x; w = q.z;
		herir(p, q, dano * fuerza(j), j, { ix: 0, iz: 0, aturde, congela: 4, tipo: 5 });
		let d: number = CORTO.salto; q = undefined;
		for (const o of p.muertos) { const l = Math.hypot(o.x - x, o.z - w); if (l < d && !ya.includes(o) && o.sale <= 0) { d = l; q = o; } }
	}
}

// ── Lo que queda en el piso ───────────────────────────────────────────────────────────────────────
/** 0 humo que duerme, 1 humo que cura, 2 fuego, 3 miel, 4 piso con corriente, 5 el Corro, 6 la Cortina, 7 una Carnada, 8 candela de El Diablico, 9 candela por salir. */
export type ClaseNube = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export interface Nube { id: number; clase: ClaseNube; x: number; z: number; r: number; t: number; dura: number; de: number; k: number }
export function dejar(p: Partida, clase: ClaseNube, x: number, z: number, r: number, dura: number, j: Jugador, k: number) {
	const igual = p.nubes.filter((n) => n.clase === clase && n.de === j.id); if (igual.length >= 5) p.nubes = p.nubes.filter((n) => n !== igual[0]);
	p.nubes.push({ id: p.sigue++, clase, x, z, r, t: dura, dura, de: j.id, k }); avisar(p, 'nube', j.id, clase, x, 0, z, r);
}
/** Candela en el piso: a los muertos no les hace nada. La Cortina la apaga. */
export function encender(p: Partida, x: number, z: number) { if (p.nubes.filter((n) => n.clase === 8).length > 26) return; p.nubes.push({ id: p.sigue++, clase: 8, x, z, r: CANDELA.r, t: CANDELA.dura, dura: CANDELA.dura, de: 0, k: 1 }); }
export function nubes(p: Partida) {
	for (const n of p.nubes) {
		n.t--; const j = p.jugadores.find((q) => q.id === n.de) ?? null;
		if (n.clase === 6 && j && conRama(j, 'b6') && dePie(j)) { n.x = j.x; n.z = j.z; }
		if (n.clase === 7 && n.t === 0) { const r = n.r, k = n.k * (1 + 0.4 * (j ? tiene(j, 'hueso') : 0)); avisar(p, 'revienta', n.de, 4, n.x, 0.5, n.z, r); golpear(p, j, n.x, n.z, r, CARNADA.dano * k * (j ? fuerza(j) : 1), 7, 30, 11); if (j && n.k >= 1 && conRama(j, 'k6')) servir(p, j, n.x, n.z, 0.5); }
		if (n.clase === 9) { if (n.t === 0) { avisar(p, 'cae', 0, 3, n.x, 0, n.z, n.r); for (const q of p.jugadores) if (Math.hypot(q.x - n.x, q.z - n.z) < n.r + 0.2) lastimar(p, q, 24, n.x, n.z, 7); for (const o of [...p.obras]) if (Math.hypot(o.x - n.x, o.z - n.z) < n.r) danarObra(p, o, 60); encender(p, n.x, n.z); } continue; }
		if (n.clase === 8) { if (n.t % 10 === 0) for (const q of p.jugadores) if (q.esquive <= 0 && Math.hypot(q.x - n.x, q.z - n.z) < n.r) lastimar(p, q, CANDELA.dano, n.x, n.z); if (p.nubes.some((o) => o.clase === 6 && Math.hypot(o.x - n.x, o.z - n.z) < o.r)) n.t = Math.min(n.t, 1); continue; }
		if ((n.dura - n.t) % 12 !== 1) continue;
		const seg = (n.dura - n.t) % 36 === 1;
		if (n.clase === 1 || n.clase === 5) { for (const q of p.jugadores) if (Math.hypot(q.x - n.x, q.z - n.z) < n.r + 0.3) { q.firme = n.clase === 5 && j && conRama(j, 'c3') ? 14 : q.firme; curar(p, q, (n.clase === 5 ? 3.4 : 3) * n.k, j, !seg); } if (n.clase === 1) continue; }
		if (n.clase === 7) {
			const lejos = CARNADA.llama * (n.k < 1 ? 0.7 : 1) * (j && conRama(j, 'k4') ? 1.35 : 1);
			for (const z of p.muertos) { const d = Math.hypot(z.x - n.x, z.z - n.z); if (esJefe(z.clase) || z.sale > 0 || d > lejos || (z.llama > 0 && z.tras > 0)) continue; z.tras = -n.id; z.llama = 14; z.ataca = 0; z.quieto = 0; if (d < 2 && j && conRama(j, 'k5')) { z.veneno = Math.max(z.veneno, 80); z.mal = n.de; } }
			continue;
		}
		if (n.clase === 6 && j && conRama(j, 'b5')) for (const q of p.jugadores) if (Math.hypot(q.x - n.x, q.z - n.z) < n.r) curar(p, q, 2, j, !seg);
		for (const z of [...p.muertos]) {
			if (z.sale > 0 || Math.hypot(z.x - n.x, z.z - n.z) > n.r + MUERTOS[z.clase].radio) continue;
			const jefe = esJefe(z.clase);
			if (n.clase === 0) { if (jefe) z.lento = 20; else { z.aturde = Math.max(z.aturde, 22); z.dormido = 24; z.ataca = 0; } }
			else if (n.clase === 6) { const dx = z.x - n.x, dz = z.z - n.z, d = Math.hypot(dx, dz) || 1; z.moja = Math.max(z.moja, 200); z.quema = 0; if (!jefe) z.ataca = z.contra === 1 ? 0 : z.ataca; herir(p, z, CORTINA.dano * n.k * (j ? fuerza(j) : 1), j, { ix: (dx / d) * CORTINA.empuja * n.k, iz: (dz / d) * CORTINA.empuja * n.k, aturde: 6, congela: 0, tipo: 13 }); }
			else if (n.clase === 2) { z.quema = Math.max(z.quema, 90); z.mal = n.de; }
			else if (n.clase === 3 || n.clase === 5) z.lento = Math.max(z.lento, 16);
			else if (seg) herir(p, z, 9 * n.k * (j ? fuerza(j) : 1), j, { ix: 0, iz: 0, aturde: 12, congela: 2, tipo: 5 });
		}
	}
	p.nubes = p.nubes.filter((n) => n.t > 0);
}
/** Lo que sigue doliendo después del golpe: fuego, veneno y sangre. Y los golpes que se repiten solos. */
export function males(p: Partida) {
	for (const z of [...p.muertos]) {
		if (z.dormido > 0) z.dormido--; if (z.red > 0) z.red--; if (z.moja > 0) z.moja--;
		if (!z.quema && !z.veneno && !z.sangra) continue;
		const cada = (p.t + z.id) % 20 === 0, j = p.jugadores.find((q) => q.id === z.mal) ?? null, k = j ? fuerza(j) : 1; let n = 0, tipo = 10;
		if (z.quema > 0) { z.quema--; if (cada) { n += 6; tipo = 9; } } if (z.veneno > 0) { z.veneno--; if (cada) n += 7; } if (z.sangra > 0) { z.sangra--; if (cada) { n += 4; if (tipo === 10 && !z.veneno) tipo = 12; } }
		if (n) herir(p, z, n * k, j, { ix: 0, iz: 0, aturde: 0, congela: 0, tipo });
	}
	for (const c of [...p.ecos]) {
		if (--c.t > 0) continue; p.ecos = p.ecos.filter((q) => q !== c);
		const j = p.jugadores.find((q) => q.id === c.de); if (!j) continue;
		if (c.yunque) { avisar(p, 'yunque', j.id, 1, c.x, 0, c.z, c.yunque); golpear(p, j, c.x, c.z, c.yunque, c.dano, 9, 50, 2); } else { avisar(p, 'eco', j.id, 0, c.x, 0, c.z, c.giro); barrer(p, c, c.alcance, c.arco, c.dano, 3, 10, 2, 1, 0, j); }
	}
}

/** Si algún Toldero de pie lo está cubriendo. Aturdido o amarrado no cubre a nadie, y a sí mismo tampoco. */
export const bajoToldo = (p: Partida, z: Muerto) => z.clase !== 'toldero' && !esJefe(z.clase) && p.muertos.some((q) => q.clase === 'toldero' && q.sale <= 0 && q.aturde <= 0 && Math.hypot(q.x - z.x, q.z - z.z) < TOLDO.radio);
/** Lo que cada quien le pega de más a este en particular, por sus ramas y mejoras. */
function conQuien(p: Partida, j: Jugador, z: Muerto): number {
	return (conRama(j, 'b7') && z.llama > 0 && z.tras === j.id ? 1.2 : 1) * (conRama(j, 'b8') && (z.clase === 'lapidao' || z.clase === 'toldero' || esJefe(z.clase)) ? 1.3 : 1) * (conRama(j, 'b9') && p.farol.vida < p.farol.max * 0.5 ? 1.35 : 1) * (conRama(j, 'k7') && z.sangra > 0 ? 1.2 : 1)
		* (z.vida < z.vidaMax * 0.3 ? 1 + 0.3 * tiene(j, 'remata') : 1) * (Math.hypot(j.x - p.farol.x, j.z - p.farol.z) < 6 ? 1 + 0.15 * tiene(j, 'vela') : 1);
}
/** `tipo`: 1 golpe, 2 onda, 3 clavo, 4 clavo en la cabeza, 5 corriente, 6 herradura, 7 torreta, 8 abrojo o púa, 9 fuego, 10 veneno, 11 frasco, 12 sangre, 13 red u ola. */
export interface Golpe { ix: number; iz: number; aturde: number; congela: number; tipo: number; y?: number; dx?: number; dz?: number }
export function herir(p: Partida, z: Muerto, dano: number, j: Jugador | null, g: Golpe) {
	if (z.vida <= 0) return;
	const m = MUERTOS[z.clase], y = g.y ?? m.alto * 0.62;
	if (g.dx !== undefined && parado(z, g.dx, g.dz!)) {
		z.lapida -= dano * LAPIDA.clavo; avisar(p, 'clan', z.id, 0, z.x - g.dx * 0.6, y, z.z - g.dz! * 0.6);
		if (z.lapida <= 0) { z.lapida = 0; z.aturde = 50; avisar(p, 'lapida', z.id, 0, z.x, 1, z.z); }
		return;
	}
	// Un tiro le revienta un globo; un estallido, todos. Sin globos cae al piso y queda viendo estrellas.
	if (z.globos > 0) { if (g.tipo === 11 || g.tipo === 5) z.globos = 0; else if ((g.tipo === 3 || g.tipo === 4 || g.tipo === 7) && z.dolio !== p.t) z.globos--; else if (g.tipo <= 2) dano *= 0.75; if (g.tipo > 2 && g.tipo !== 9 && g.tipo !== 10 && g.tipo !== 12) avisar(p, 'globo', z.id, z.globos, z.x, 2.9, z.z); if (z.globos === 0) { z.aturde = Math.max(z.aturde, GLOBOS.cae); z.ataca = 0; } }
	if (z.lapida > 0 && (g.tipo <= 2 || g.tipo === 6 || g.tipo === 11)) { z.lapida -= dano * LAPIDA.mazo; if (z.lapida <= 0) { z.lapida = 0; z.aturde = 50; avisar(p, 'lapida', z.id, 0, z.x, 1, z.z); } dano *= 0.6; }
	if (esJefe(z.clase) && z.rendido > 0) dano *= 1.4;
	if (z.dormido > 0 && p.jugadores.some((q) => conRama(q, 'c5'))) dano *= 1.4;
	if (z.red > 0) dano *= (p.jugadores.some((q) => conRama(q, 'p2')) ? AMARRADO + 0.25 : AMARRADO) * (j ? 1 + 0.18 * tiene(j, 'nudo') : 1);
	if (z.moja > 0 && g.tipo === 5) dano *= MOJADO;
	if (z.alumbra > 0) dano *= REFLECTOR.duele;
	if (z.hielo > 0) dano *= HIELO.duele;
	if (z.llama > 0 && z.tras < 0 && p.jugadores.some((q) => conRama(q, 'k9'))) dano *= 1.5;
	if (j) dano *= conQuien(p, j, z);
	if (bajoToldo(p, z)) dano *= TOLDO.deja;
	if (j && conRama(j, 'p9') && p.muertos.filter((q) => q.red > 0).length >= 3) dano *= 1.35;
	z.vida -= dano; z.ultimo = j?.id ?? 0; z.dolio = p.t;
	if (j) j.hecho += dano;
	const k = 1 / m.peso;
	z.ix += g.ix * k; z.iz += g.iz * k;
	if (g.tipo < 9 || g.tipo === 11 || g.tipo === 13) {
		if (!esJefe(z.clase)) { z.aturde = Math.max(z.aturde, Math.round(g.aturde * Math.min(1, 1.35 * k))); if (g.aturde * k > 9) { z.ataca = 0; z.enfria = Math.max(z.enfria, 16); } } else if (z.rendido <= 0) { z.aguante -= dano + (g.tipo <= 2 ? 14 : 0); }
		z.congela = Math.max(z.congela, esJefe(z.clase) ? Math.min(2, g.congela) : g.congela);
	}
	avisar(p, 'pega', z.id, Math.max(1, Math.round(dano)), z.x, y, z.z, g.tipo, j ? LISTA_ARMAS.indexOf(j.equipo.arma) : -1);
	if (z.vida > 0) return;
	if (j && conRama(j, 'e3') && j.e3 > 0) j.e3 = Math.max(0, j.e3 - 60);
	if (z.red > 0) for (const q of p.jugadores) if (q.e2 > 0 && conRama(q, 'p3')) q.e2 = Math.max(0, q.e2 - 60);
	if (j && conRama(j, 'c6') && (z.dormido > 0 || z.veneno > 0) && !p.nubes.some((n) => n.clase === 0 && Math.hypot(n.x - z.x, n.z - z.z) < 2)) dejar(p, 0, z.x, z.z, 1.9, 60, j, 1);
	morir(p, z, j, g.tipo);
}

