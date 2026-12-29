// Lo que se construye: quién puede poner qué, cuánto cuesta, cuántas caben, cómo se recogen y lo que hace cada una.
import { conRama, curar, dejar, enfriar, fuerza, golpear, herir, llevar, amarrar, saltar } from './pelea';
import { ABROJOS, ACEITE, GARFIO, BARRIL, BOBINA, CATRE, ESPUMA, esJefe, HIDRANTE, JABON, MARTINETE, MUERTOS, MUNECO, OBRAS, PANAL, PUCHERO, REFLECTOR, REJA, REPARTE, INCENSARIO, TANQUE, TODAS_OBRAS, TORRETA, TRAMPA, type ClaseObra } from './datos';
import type { Muerto } from './muertos';
import { celda } from './mundo';
import { avisar, dePie, lastimar, tiene, type Jugador, type Obra, type Partida } from './partida';

/** Lo que le cuesta una obra a este oficio. */
export const precio = (j: Jugador, c: ClaseObra) => Math.round(OBRAS[c].precio * (c === 'barricada' && j.oficio === 'herrera' ? 0.5 : 1));
/** Las que puede tener puestas esta persona. */
export const topeObra = (p: Partida, j: Jugador, c: ClaseObra) => Math.ceil(OBRAS[c].tope * (REPARTE[p.jugadores.length] ?? 0.5)) + (c === 'torreta' && conRama(j, 'e8') ? 1 : 0);
export const cuantasTiene = (p: Partida, j: Jugador, c: ClaseObra) => p.obras.reduce((n, o) => n + (o.clase === c && o.de === j.id ? 1 : 0), 0);
/** Las que van en el piso y no estorban. */
export const plana = (c: ClaseObra) => c === 'abrojos' || c === 'trampa' || c === 'jabon' || c === 'espuma' || c === 'aceite';
/** Las que tapan el paso a lo largo. */
export const larga = (c: ClaseObra) => c === 'barricada' || c === 'reja';
/** Las que ocupan un solo cuadro. */
export const chica = (c: ClaseObra) => !plana(c) && !larga(c);
/** Las que explotan al romperse. */
export const estalla = (c: ClaseObra) => c === 'barril' || c === 'tanque';
/** La acomoda en la cuadrícula. */
export function cuadrar(c: ClaseObra, x: number, z: number, g: number): [number, number] {
	const medio = (v: number) => Math.floor(v) + 0.5, entero = (v: number) => Math.round(v);
	return chica(c) ? [medio(x), medio(z)] : plana(c) ? [entero(x), entero(z)] : g ? [medio(x), entero(z)] : [entero(x), medio(z)];
}
export function celdasDe(c: ClaseObra, x: number, z: number, g: number): number[] {
	return chica(c) ? [celda(x, z)] : plana(c) ? [celda(x - 0.5, z - 0.5), celda(x + 0.5, z - 0.5), celda(x - 0.5, z + 0.5), celda(x + 0.5, z + 0.5)] : g ? [celda(x, z - 0.5), celda(x, z + 0.5)] : [celda(x - 0.5, z), celda(x + 0.5, z)];
}
/** Por qué no se puede poner, o vacío si sí. */
export function noPone(p: Partida, j: Jugador, c: ClaseObra, x: number, z: number, g: number): string {
	const L = p.mundo.datos.lado - 0.4, tope = topeObra(p, j, c);
	if (cuantasTiene(p, j, c) >= tope) return `Ya pusiste ${tope}. Recoge una para moverla`;
	if (j.clavos < precio(j, c)) return `Te faltan ${precio(j, c) - j.clavos} clavos`;
	if (Math.abs(x) > L || Math.abs(z) > L || Math.hypot(x - j.x, z - j.z) > 5.5) return 'Ahí no';
	const l = celdasDe(c, x, z, g);
	if (l.some((q) => p.mundo.tapada[q]) || p.obras.some((o) => celdasDe(o.clase, o.x, o.z, o.g).some((q) => l.includes(q)))) return 'Ahí no cabe';
	if (!plana(c) && p.muertos.some((q) => Math.abs(q.x - x) < 1.3 && Math.abs(q.z - z) < 1.3)) return 'Hay alguien ahí';
	return '';
}
export function poner(p: Partida, j: Jugador, c: ClaseObra, x: number, z: number, g: number): boolean {
	g = g ? 1 : 0; [x, z] = cuadrar(c, x, z, g);
	if (noPone(p, j, c, x, z, g)) { avisar(p, 'nope', j.id); return false; }
	j.clavos -= precio(j, c);
	const v = Math.round(OBRAS[c].vida * (1 + 0.4 * tiene(j, 'carpinteria')) * (larga(c) && j.oficio === 'herrera' ? 1.25 : 1) * (larga(c) && conRama(j, 'h7') ? 1.5 : 1));
	p.obras.push({ id: p.sigue++, clase: c, x, z, g, vida: v, vidaMax: v, de: j.id, enfria: 20, giro: j.giro, carga: 0, pua: (larga(c) ? tiene(j, 'pua') + (conRama(j, 'h8') ? 1 : 0) : 0) + (c === 'reja' ? REJA.pua : 0), rapida: 1 + 0.35 * tiene(j, 'aceite') });
	p.sucio = true;
	avisar(p, 'pone', p.sigue - 1, TODAS_OBRAS.indexOf(c), x, 0, z);
	return true;
}
/** Lo que se recogería apuntando ahí, lo que devuelve y, si no se puede, por qué. */
export function miraObra(p: Partida, j: Jugador, x: number, z: number): { o: Obra | null; da: number; no: string } {
	let o: Obra | null = null, d = 1.3; for (const q of p.obras) { const l = Math.hypot(q.x - x, q.z - z) - (plana(q.clase) ? 0.3 : 0); if (q.clase !== 'barril' && l < d) { d = l; o = q; } }
	if (!o) return { o, da: 0, no: 'Apunta a algo que hayas puesto' };
	const de = p.jugadores.find((q) => q.id === o!.de); if (de && de !== j && !de.bot) return { o, da: 0, no: 'Eso es de otra persona' };
	if (Math.hypot(o.x - j.x, o.z - j.z) > 5.8) return { o, da: 0, no: 'Está muy lejos' };
	return { o, da: Math.floor(precio(j, o.clase) * (o.vida / o.vidaMax) * (p.fase === 'prepara' ? 1 : 0.75)), no: '' };
}
/** La quita y devuelve los clavos según lo sana que esté: entera antes de la campana, tres cuartos en plena pelea. */
export function recoger(p: Partida, j: Jugador, x: number, z: number): boolean {
	const { o, da, no } = miraObra(p, j, x, z); if (!o || no) { avisar(p, 'nope', j.id); return false; }
	p.obras = p.obras.filter((q) => q !== o); p.sucio = true; j.clavos += da; avisar(p, 'recoge', j.id, da, o.x, 0, o.z); return true;
}
export function taparObras(p: Partida) { p.tapa.fill(0); for (const o of p.obras) if (!plana(o.clase)) for (const c of celdasDe(o.clase, o.x, o.z, o.g)) p.tapa[c] = 1; }
function rota(p: Partida, o: Obra) { p.obras = p.obras.filter((q) => q !== o); p.sucio = true; avisar(p, 'rota', o.id, TODAS_OBRAS.indexOf(o.clase), o.x, 0, o.z); }
function gastar(p: Partida, o: Obra, n: number) { o.vida -= n; if (o.vida <= 0) rota(p, o); }
export function danarObra(p: Partida, o: Obra, dano: number, j: Jugador | null = null) {
	o.vida -= dano; avisar(p, 'golpeobra', o.id, 0, o.x, 0.7, o.z);
	if (o.vida > 0 || !p.obras.includes(o)) return;
	rota(p, o); if (!estalla(o.clase)) return;
	// Se lleva a los que tenga cerca, prende el piso y enciende a los otros que explotan.
	const de = j ?? p.jugadores.find((q) => q.id === o.de) ?? p.jugadores[0], { radio: r, dano: duele } = o.clase === 'tanque' ? TANQUE : BARRIL; avisar(p, 'revienta', de?.id ?? 0, 3, o.x, 0.6, o.z, r);
	for (const z of p.muertos) if (Math.hypot(z.x - o.x, z.z - o.z) < r) { z.quema = Math.max(z.quema, BARRIL.quema); z.mal = de?.id ?? 0; }
	if (de) dejar(p, 2, o.x, o.z, 2, 200, de, 0.8);
	golpear(p, o.clase === 'tanque' ? de ?? null : j, o.x, o.z, r, duele, 12, 40, 2);
	for (const q of p.jugadores) if (Math.hypot(q.x - o.x, q.z - o.z) < 2.4) lastimar(p, q, BARRIL.duele, o.x, o.z, 8);
}

/** Los que tiene encima una de las del piso. Los que flotan no la pisan. */
const encima = (p: Partida, o: Obra, r = 1.15) => p.muertos.filter((z) => z.sale <= 0 && z.globos <= 0 && Math.abs(z.x - o.x) < r && Math.abs(z.z - o.z) < r);
/** El más cercano a la vista, o el más lejano si `lejos`. */
function blanco(p: Partida, o: Obra, alcance: number, ve = true, lejos = false): Muerto | null {
	let m: Muerto | null = null, d = lejos ? 0 : alcance;
	for (const z of p.muertos) { const l = Math.hypot(z.x - o.x, z.z - o.z); if (l < alcance && (lejos ? l > d : l < d) && z.sale <= 20 && (!ve || p.mundo.ve(o.x, o.z, z.x, z.z, 1.1))) { d = l; m = z; } }
	return m;
}
function mirar(o: Obra, m: Muerto, tope: number) { const meta = Math.atan2(-(m.x - o.x), -(m.z - o.z)), dg = Math.atan2(Math.sin(meta - o.giro), Math.cos(meta - o.giro)); o.giro += Math.max(-tope, Math.min(tope, dg)); return Math.abs(dg); }
/** El turno de cada una. `de` es quien la puso, si sigue en la partida. */
const TRABAJA: Partial<Record<ClaseObra, (p: Partida, o: Obra, de: Jugador | null) => void>> = {
	abrojos(p, o, j) {
		if (o.enfria > 0) { for (const z of encima(p, o)) z.lento = 6; return; } const l = encima(p, o);
		for (const z of l) { z.lento = 30; herir(p, z, ABROJOS.dano * (j ? fuerza(j) : 1), j, { ix: 0, iz: 0, aturde: 0, congela: 0, tipo: 8, y: 0.3 }); }
		if (l.length) { o.enfria = ABROJOS.cada / o.rapida; gastar(p, o, l.length); }
	},
	puchero(p, o, de) {
		if ((p.t + o.id) % PUCHERO.cada) return; let n = 0;
		for (const q of p.jugadores) if (dePie(q) && q.vida < q.vidaMax && Math.hypot(q.x - o.x, q.z - o.z) < PUCHERO.radio) { n++; curar(p, q, PUCHERO.cura * o.rapida, de, (p.t + o.id) % 60 !== 0); }
		if (n) gastar(p, o, n * PUCHERO.gasta);
	},
	trampa(p, o, j) {
		const de = j ?? p.jugadores[0]; if (o.enfria > 0 || !de) return;
		const l = p.muertos.filter((z) => z.sale <= 0 && z.red <= 0 && Math.hypot(z.x - o.x, z.z - o.z) < TRAMPA.radio); if (!l.some((z) => Math.abs(z.x - o.x) < 0.95 && Math.abs(z.z - o.z) < 0.95)) return;
		avisar(p, 'red', de.id, 0, o.x, 0, o.z, TRAMPA.radio); for (const z of l) { llevar(z, o.x, o.z, 0.6); amarrar(p, z, TRAMPA.amarra, de); }
		o.enfria = TRAMPA.vuelve / o.rapida; gastar(p, o, 10);
	},
	reflector(p, o) {
		if ((p.t + o.id) % 6) return; const fx = -Math.sin(o.giro), fz = -Math.cos(o.giro);
		for (const z of p.muertos) { const dx = z.x - o.x, dz = z.z - o.z, d = Math.hypot(dx, dz) || 1; if (d < REFLECTOR.largo && (d < 1.4 || (dx * fx + dz * fz) / d > Math.cos(REFLECTOR.arco)) && p.mundo.rayo(o.x, 1.5, o.z, dx / d, 0, dz / d, d).caja === null) z.alumbra = 12; }
	},
	torreta(p, o, j) {
		const m = blanco(p, o, TORRETA.alcance * (j && conRama(j, 'e7') ? 1.3 : 1)); if (!m) { o.giro += 0.004; return; }
		if (mirar(o, m, TORRETA.gira) > 0.2 || o.enfria > 0) return;
		o.tiros = (o.tiros ?? 0) + 1; o.enfria = Math.round(TORRETA.cada / o.rapida / (o.carga > 0 ? 2.2 : 1));
		const l = Math.hypot(m.x - o.x, m.z - o.z) || 1, dx = (m.x - o.x) / l, dz = (m.z - o.z) / l;
		herir(p, m, TORRETA.dano * (j ? 1 + 0.1 * tiene(j, 'filo') : 1), j, { ix: dx * 0.8, iz: dz * 0.8, aturde: 2, congela: 0, tipo: 7, dx, dz });
		avisar(p, 'torreta', o.id, o.carga > 0 ? 1 : 0, m.x, MUERTOS[m.clase].alto * 0.6, m.z);
		if (j && conRama(j, 'e9') && o.tiros % 12 === 0) saltar(p, j, m, 4, 20, 20, o.x, o.z);
	},
	bobina(p, o, j) {
		if (o.enfria > 0 || !j) return; const m = blanco(p, o, BOBINA.alcance); if (!m) return;
		o.enfria = Math.round(BOBINA.cada / o.rapida / (o.carga > 0 ? 2.2 : 1)); saltar(p, j, m, BOBINA.saltos, BOBINA.dano, BOBINA.aturde, o.x, o.z);
	},
	martinete(p, o, j) {
		if (o.enfria > 0 || !p.muertos.some((z) => z.sale <= 0 && Math.hypot(z.x - o.x, z.z - o.z) < MARTINETE.alcance)) return;
		o.enfria = Math.round(MARTINETE.cada / o.rapida); avisar(p, 'martinete', o.id, 0, o.x, 0, o.z, MARTINETE.radio); golpear(p, j, o.x, o.z, MARTINETE.radio, MARTINETE.dano * (j ? fuerza(j) : 1), MARTINETE.empuja, MARTINETE.aturde, 2);
	},
	incensario(p, o, j) { if (o.enfria > 0 || !j || !blanco(p, o, INCENSARIO.alcance, false)) return; o.enfria = Math.round(INCENSARIO.cada / o.rapida); dejar(p, 0, o.x, o.z, INCENSARIO.radio, INCENSARIO.dura, j, 1); },
	catre(p, o, de) {
		if ((p.t + o.id) % CATRE.cada) return; let n = 0;
		for (const q of p.jugadores) if (dePie(q) && q.vida < q.vidaMax && Math.hypot(q.x - o.x, q.z - o.z) < CATRE.radio) { n++; curar(p, q, CATRE.cura * o.rapida, de, (p.t + o.id) % 90 !== 0); }
		if (n) gastar(p, o, n * 0.3);
	},
	panal(p, o, j) {
		if (o.enfria > 0) return; const m = blanco(p, o, PANAL.alcance, false); if (!m) return;
		o.enfria = Math.round(PANAL.cada / o.rapida); m.veneno = Math.max(m.veneno, PANAL.veneno); m.mal = o.de; avisar(p, 'pica', o.id, 0, m.x, MUERTOS[m.clase].alto * 0.7, m.z); herir(p, m, PANAL.dano * (j ? fuerza(j) : 1), j, { ix: 0, iz: 0, aturde: 5, congela: 0, tipo: 10 });
	},
	garfio(p, o, j) {
		if (o.enfria > 0 || !j) return; const m = blanco(p, o, GARFIO.alcance, true, true); if (!m) return; if (mirar(o, m, 0.16) > 0.2) return;
		o.enfria = Math.round(GARFIO.cada / o.rapida); avisar(p, 'gancho', o.id, 0, m.x, MUERTOS[m.clase].alto * 0.6, m.z); herir(p, m, GARFIO.dano * fuerza(j), j, { ix: 0, iz: 0, aturde: 10, congela: 2, tipo: 13 }); if (m.vida > 0) { llevar(m, o.x, o.z, 0.9); amarrar(p, m, GARFIO.amarra, j); }
	},
	jabon(p, o) {
		for (const z of encima(p, o, 1)) {
			if (esJefe(z.clase) || z.patina > 0 || z.red > 0) continue; const v = Math.hypot(z.vx, z.vz); if (v < 0.4) continue;
			z.patina = JABON.vuelve; z.aturde = Math.max(z.aturde, JABON.aturde); z.ataca = 0; z.ix += (z.vx / v) * JABON.empuja; z.iz += (z.vz / v) * JABON.empuja; avisar(p, 'patina', z.id, 0, z.x, 0, z.z); gastar(p, o, 1); if (o.vida <= 0) return;
		}
	},
	hidrante(p, o, j) {
		const m = blanco(p, o, HIDRANTE.alcance); if (m) mirar(o, m, 0.07);
		if (o.carga <= 0) { if (m && o.enfria <= 0) { o.carga = HIDRANTE.abre; o.enfria = HIDRANTE.abre + Math.round((HIDRANTE.cada - HIDRANTE.abre) / o.rapida); } return; }
		if (o.carga % 6) return; const fx = -Math.sin(o.giro), fz = -Math.cos(o.giro);
		for (const z of [...p.muertos]) { const dx = z.x - o.x, dz = z.z - o.z, d = Math.hypot(dx, dz) || 1; if (z.sale > 0 || d > HIDRANTE.alcance || (d > 1.2 && (dx * fx + dz * fz) / d < Math.cos(HIDRANTE.arco))) continue; z.moja = Math.max(z.moja, 240); z.quema = 0; herir(p, z, HIDRANTE.dano * (j ? fuerza(j) : 1), j, { ix: fx * HIDRANTE.empuja * 0.5, iz: fz * HIDRANTE.empuja * 0.5, aturde: 7, congela: 0, tipo: 13 }); }
	},
	muneco(p, o) { if ((p.t + o.id) % 8) return; for (const z of p.muertos) if (z.sale <= 0 && !esJefe(z.clase) && z.globos <= 0 && (z.llama <= 0 || z.tras === o.id) && Math.hypot(z.x - o.x, z.z - o.z) < MUNECO.llama && p.mundo.ve(o.x, o.z, z.x, z.z, 1.1)) { z.tras = o.id; z.llama = 16; z.quieto = 0; } },
	espuma(p, o) { const l = encima(p, o); for (const z of l) z.lento = Math.max(z.lento, 14); if ((p.t + o.id) % ESPUMA.cada || !l.length) return; for (const z of l) for (let i = 0; i < ESPUMA.frio; i++) enfriar(p, z); gastar(p, o, l.length * ESPUMA.gasta); },
	aceite(p, o) { if (o.enfria > 0) return; const l = encima(p, o); if (!l.length) return; for (const z of l) { z.quema = Math.max(z.quema, ACEITE.quema); z.mal = o.de; } o.enfria = ACEITE.cada; gastar(p, o, l.length * 0.6); }
};
export function obras(p: Partida) {
	for (const o of [...p.obras]) { if (o.carga > 0) o.carga--; if (o.enfria > 0) o.enfria--; TRABAJA[o.clase]?.(p, o, p.jugadores.find((q) => q.id === o.de) ?? null); }
}
