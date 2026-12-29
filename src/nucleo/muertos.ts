// Los que salen del cementerio: a quién buscan, por dónde caminan y cómo pegan.
import { ABROJOS, DT, ESCONDE, GLOBOS, TAMBOR, esJefe, REFLECTOR, LAPIDA, MUERTOS, SOPLO, vidaDe, type ClaseMuerto } from './datos';
import { moverJefe } from './jefe';
import { celda, centro, sacar } from './mundo';
import { DUREZAS, jefeDe } from './modos';
import { chocarAltares, enProcesion, enSuSitio, radioFarol } from './procesion';
import { avisar, chica, cubierto, danarObra, plana, dePie, herir, lastimar, oleadaDe, rigor, type Jugador, type Obra, type Partida } from './partida';

export interface Muerto {
	id: number; clase: ClaseMuerto; x: number; z: number; vx: number; vz: number; ix: number; iz: number; giro: number;
	vida: number; vidaMax: number; lapida: number;
	/** Tics que le falta para acabar de salir de la tierra. */
	sale: number;
	/** Tics para que caiga su golpe, y a quién va: 0 gente, 1 el farol, 2 una obra. */
	ataca: number; contra: 0 | 1 | 2; obra: number;
	enfria: number; aturde: number; lento: number; congela: number;
	/** Rapidez propia: ninguno camina igual. */
	aire: number;
	brinca: number; atasco: number; ax: number; az: number;
	ultimo: number; dolio: number;
	/** Tics que le quedan ardiendo, envenenado, sangrando y dormido; de quién vienen, y clavos cargados que lleva encima. */
	quema: number; veneno: number; sangra: number; dormido: number; mal: number; clavos: number; /** Tics amarrado en una red, y mojado: la corriente le duele más. */ red: number; moja: number; /** Tics que le queda la luz de un Reflector encima. */ alumbra: number; /** Del Matojo: si ahora mismo es una mata, y cuánto lleva así. */ oculto: boolean; quieto: number; /** Del Globero: los que le quedan. Con uno basta para flotar. */ globos: number; /** Polvo helado que lleva encima, y tics que le quedan congelado. */ frio: number; hielo: number; /** A quién sigue por la fuerza y por cuántos tics: el id de alguien, o el de una Carnada en negativo. */ tras: number; llama: number; /** Tics para poder volver a resbalarse. */ patina: number;
	/** De Don Pala: qué está haciendo, cuánto lleva, cuánto aguanta antes de rendirse y si está furioso. */
	plan: 0 | 1 | 2 | 3 | 4; pt: number; aguante: number; rendido: number; furia: boolean; descansa: number; vueltas: number;
}

export function sacarMuerto(p: Partida, clase: ClaseMuerto, puerta: number, x?: number, z?: number): Muerto {
	const g = p.mundo.datos.puertas[puerta], a = p.azar, lado = a.entre(-2, 2), q = DUREZAS[p.reglas.dureza], corren = oleadaDe(p).sena === 'carrera', v = Math.round(vidaDe(clase, p.oleada, p.jugadores.length) * q.vida * (corren ? 0.75 : 1) * (esJefe(clase) && p.reglas.modo === 'desvelo' ? jefeDe(p.oleada) : 1));
	const m: Muerto = {
		id: p.sigue++, clase, x: x ?? g.x + (g.dz ? lado : a.entre(-1, 1)), z: z ?? g.z + (g.dx ? lado : a.entre(-1, 1)), vx: 0, vz: 0, ix: 0, iz: 0, giro: x === undefined ? Math.atan2(-g.dx, -g.dz) : a.entre(0, 6), vida: v, vidaMax: v, lapida: clase === 'lapidao' ? LAPIDA.vida : 0,
		sale: esJefe(clase) ? 110 : 42, ataca: 0, contra: 0, obra: 0, enfria: 20, aturde: 0, lento: 0, congela: 0, aire: a.entre(0.86, 1.16) * (1 + 0.022 * Math.min(14, p.oleada - 1)) * q.paso * (corren ? 1.25 : 1), brinca: a.entero(60), atasco: 0, ax: 0, az: 0, ultimo: 0, dolio: -99, quema: 0, veneno: 0, sangra: 0, dormido: 0, mal: 0, clavos: 0, red: 0, moja: 0, alumbra: 0, oculto: false, quieto: 0, globos: clase === 'globero' ? GLOBOS.trae : 0, frio: 0, hielo: 0, tras: 0, llama: 0, patina: 0, plan: 0, pt: 0, aguante: 520, rendido: 0, furia: false, descansa: 90, vueltas: 0
	};
	p.muertos.push(m);
	avisar(p, 'sale', m.id, 0, m.x, 0, m.z);
	return m;
}
/** El vivo más cercano que siga de pie. */
export function presa(p: Partida, x: number, z: number): [Jugador | null, number] {
	let m: Jugador | null = null, d = Infinity;
	for (const j of p.jugadores) if (dePie(j)) { const l = Math.hypot(j.x - x, j.z - z); if (l < d) { d = l; m = j; } }
	return [m, d];
}
export function girar(z: Muerto, meta: number, tope: number) { const d = Math.atan2(Math.sin(meta - z.giro), Math.cos(meta - z.giro)); z.giro += Math.max(-tope, Math.min(tope, d * 0.22)); }

/** Lo que hacen todos antes de pensar: salir de la tierra, deslizarse por un golpe y quedarse aturdidos. Devuelve si ya no puede hacer nada. */
export function cuerpo(p: Partida, z: Muerto): boolean {
	const m = MUERTOS[z.clase];
	if (z.sale > 0) { z.sale--; return true; }
	if (z.congela > 0) { z.congela--; return true; }
	if (z.alumbra > 0) z.alumbra--; if (z.hielo > 0) z.hielo--; if (z.llama > 0 && --z.llama === 0) z.tras = 0; if (z.frio > 0 && p.t % 20 === 0) z.frio--;
	if (z.enfria > 0) z.enfria--; if (z.lento > 0) z.lento--; if (z.patina > 0) z.patina--;
	const k = Math.exp(-6.5 * DT);
	z.x += z.ix * DT; z.z += z.iz * DT; z.ix *= k; z.iz *= k;
	if (z.aturde > 0) { z.aturde--; z.vx *= 0.8; z.vz *= 0.8; p.mundo.empujar(z, m.radio, false); chocarObras(p, z, m.radio); return true; }
	return false;
}
export function chocarObras(p: Partida, z: Muerto, r: number): Obra | null {
	let t: Obra | null = null; if (z.globos > 0) return t;
	for (const o of p.obras) {
		if (plana(o.clase) || Math.abs(o.x - z.x) > 2.5 || Math.abs(o.z - z.z) > 2.5) continue;
		const w = chica(o.clase) ? 0.45 : o.g ? 0.35 : 1, d = chica(o.clase) ? 0.45 : o.g ? 1 : 0.35;
		if (sacar(z, r, { x0: o.x - w, x1: o.x + w, z0: o.z - d, z1: o.z + d })) t = o;
	}
	return t;
}

/** Si hay un tambor sonando cerca: lo mismo que ve quien juega. */
export const aRitmo = (p: Partida, z: Muerto) => z.clase !== 'tamborero' && !esJefe(z.clase) && p.muertos.some((q) => q.clase === 'tamborero' && q.sale <= 0 && q.aturde <= 0 && q.dormido <= 0 && Math.hypot(q.x - z.x, q.z - z.z) < TAMBOR.radio);
/** Si alguien lo tiene de frente y a la vista. */
const loMiran = (p: Partida, z: Muerto) => p.jugadores.some((j) => { if (!dePie(j)) return false; const dx = z.x - j.x, dz = z.z - j.z, d = Math.hypot(dx, dz); return d > ESCONDE.cerca && d < ESCONDE.lejos && (dx * -Math.sin(j.giro) + dz * -Math.cos(j.giro)) / d > ESCONDE.arco && p.mundo.ve(j.x, j.z, z.x, z.z, 1.6); });
export function moverMuerto(p: Partida, z: Muerto) {
	const m = MUERTOS[z.clase];
	if (esJefe(z.clase)) { moverJefe(p, z); return; }
	if (cuerpo(p, z)) { z.oculto = false; return; }
	if (z.clase === 'matojo') {
		// Se cansa de hacerse la mata: si lo miran mucho rato, se viene igual. Un golpe o un Reflector lo delatan.
		z.oculto = z.quieto < ESCONDE.aguanta && z.ataca <= 0 && z.alumbra <= 0 && z.llama <= 0 && p.t - z.dolio > 80 && loMiran(p, z);
		if (z.oculto) { z.quieto++; z.vx = z.vz = 0; return; } if (z.quieto > 0 && p.t % 3 === 0 && z.quieto < ESCONDE.aguanta) z.quieto--;
	}
	const ritmo = aRitmo(p, z); if (ritmo && p.t % 3 === 0 && z.enfria > 0) z.enfria--;
	// Mientras alza los brazos se sigue viniendo encima: hay que quitarse, no basta con caminar para atrás.
	if (z.ataca > 0) { const k = z.contra === 0 && z.ataca > 4 ? m.paso * z.aire * 0.95 : 0; z.vx += (-Math.sin(z.giro) * k - z.vx) * 0.16; z.vz += (-Math.cos(z.giro) * k - z.vz) * 0.16; if (k) { const [q, l] = presa(p, z.x, z.z); if (q && l > 0.9) girar(z, Math.atan2(-(q.x - z.x), -(q.z - z.z)), 0.05); else { z.vx *= 0.6; z.vz *= 0.6; } } z.x += z.vx * DT; z.z += z.vz * DT; p.mundo.empujar(z, m.radio, false); if (--z.ataca === 0) pegar(p, z); return; }

	// Con una Carnada cerca se olvida de todo: va, se queda comiendo y no le pega a nadie.
	if (z.llama > 0 && z.tras < 0) {
		const n = p.nubes.find((q) => q.id === -z.tras); if (!n) { z.llama = 0; z.tras = 0; } else {
			const dx = n.x - z.x, dz = n.z - z.z, l = Math.hypot(dx, dz) || 1, v = l < 0.75 + (z.id % 4) * 0.22 ? 0 : m.paso * z.aire * (z.lento > 0 ? ABROJOS.lento : 1);
			z.vx += ((dx / l) * v - z.vx) * 0.14; z.vz += ((dz / l) * v - z.vz) * 0.14; z.x += z.vx * DT; z.z += z.vz * DT; p.mundo.empujar(z, m.radio, false); chocarAltares(p, z, m.radio); const o = chocarObras(p, z, m.radio); if (o && p.t % 40 === 0) danarObra(p, o, m.rompe * 0.5); girar(z, Math.atan2(-dx, -dz), 0.16); return;
		}
	}
	// Un Muñeco los llama igual que una Sirena, pero lo que hacen al llegar es golpearlo.
	const muneco = z.llama > 0 && z.tras > 0 ? p.obras.find((q) => q.id === z.tras) : undefined;
	if (muneco) {
		const dx = muneco.x - z.x, dz = muneco.z - z.z, l = Math.hypot(dx, dz) || 1, v = m.paso * z.aire * (z.lento > 0 ? ABROJOS.lento : 1); z.vx += ((dx / l) * v - z.vx) * 0.14; z.vz += ((dz / l) * v - z.vz) * 0.14; z.x += z.vx * DT; z.z += z.vz * DT; p.mundo.empujar(z, m.radio, false); chocarAltares(p, z, m.radio); girar(z, Math.atan2(-dx, -dz), 0.16);
		const o = chocarObras(p, z, m.radio); if ((o || l < m.alcance + 0.5) && z.enfria <= 0) { z.contra = 2; z.obra = (o ?? muneco).id; z.ataca = m.avisa; avisar(p, 'zarpa', z.id, 0, z.x, 1, z.z); } return;
	}
	const sigue = z.llama > 0 ? p.jugadores.find((q) => q.id === z.tras && dePie(q)) : undefined, f = p.farol, [j, d] = sigue ? [sigue, Math.hypot(sigue.x - z.x, sigue.z - z.z)] as const : presa(p, z.x, z.z), df = Math.hypot(f.x - z.x, f.z - z.z) - radioFarol(p), torre = enSuSitio(p) ? 1.02 : 0, marcha = enProcesion(p);
	// El Soplón solo piensa en el farol. Uno de cada cuatro también, mientras nadie se le ponga enfrente.
	const farol = sigue ? false : z.globos > 0 ? !(j && d < 1.6) : z.clase === 'soplon' ? !(j && d < 1.5) : !j || (marcha ? z.id % 3 !== 0 && d > 1.8 : z.id % 4 === 0 && d > 5) || (d > 20 && df < d);
	if (z.clase === 'soplon' && df < SOPLO.lejos && p.mundo.ve(z.x, z.z, f.x + Math.sign(z.x) * torre * (Math.abs(z.x) > Math.abs(z.z) ? 1 : 0), f.z + Math.sign(z.z) * torre * (Math.abs(z.z) >= Math.abs(z.x) ? 1 : 0), 1.4) && farol) {
		girar(z, Math.atan2(-(f.x - z.x), -(f.z - z.z)), 0.1); z.vx = z.vz = 0; z.brinca++;
		if (z.brinca % SOPLO.cada === 0) { p.farol.vida -= SOPLO.dano * rigor(p) * cubierto(p); avisar(p, 'sopla', z.id, 0, z.x, 1.4, z.z, f.x, f.z); }
		return;
	}
	// El Tamborero no se arrima: se queda donde se oiga y donde tenga a quién apurar.
	if (z.clase === 'tamborero' && !sigue && j && d < TAMBOR.lejos && d > 2.4 && p.muertos.length > 3 && p.mundo.ve(z.x, z.z, j.x, j.z)) { z.vx *= 0.8; z.vz *= 0.8; z.x += z.vx * DT; z.z += z.vz * DT; p.mundo.empujar(z, m.radio, false); girar(z, Math.atan2(-(j.x - z.x), -(j.z - z.z)), 0.1); return; }
	const tx = farol ? f.x : j!.x, tz = farol ? f.z : j!.z, dx = tx - z.x, dz = tz - z.z, l = Math.hypot(dx, dz) || 1, cerca = farol ? df : d;
	if (cerca < (farol ? m.radio + 0.35 : m.alcance + 0.45) && z.enfria <= 0) { z.contra = farol ? 1 : 0; z.ataca = m.avisa; z.giro = Math.atan2(-dx, -dz); avisar(p, 'zarpa', z.id, 0, z.x, 1, z.z); return; }

	let wx = 0, wz = 0;
	const recto = (!farol || z.globos > 0) && (z.globos > 0 || d < (sigue ? 13 : 10)) && derecho(p, z.x, z.z, tx, tz, z.globos > 0);
	if (recto) { wx = dx / l; wz = dz / l; if (d < m.alcance * 0.6) wx = wz = 0; }
	else {
		const c = farol ? p.luz : p.gente, n = c.baja(p.mundo, z.x, z.z, p.tapa);
		if (n >= 0) { const [a, b] = centro(n), q = Math.hypot(a - z.x, b - z.z) || 1; wx = (a - z.x) / q; wz = (b - z.z) / q; } else { wx = dx / l; wz = dz / l; }
	}
	// El Apurao brinca encima cuando te tiene a tiro.
	if ((z.clase === 'apurao' || z.clase === 'matojo') && recto && d > 2.2 && d < 5.2 && --z.brinca <= 0) { z.brinca = 150 + p.azar.entero(90); z.ix += (dx / l) * 9.5; z.iz += (dz / l) * 9.5; avisar(p, 'zarpa', z.id, 1, z.x, 1, z.z); }
	const v = m.paso * z.aire * (z.lento > 0 ? ABROJOS.lento : 1) * (z.lapida > 0 ? 0.9 : 1) * (z.alumbra > 0 ? REFLECTOR.paso : 1) * (ritmo ? TAMBOR.paso : 1);
	z.vx += (wx * v - z.vx) * 0.14; z.vz += (wz * v - z.vz) * 0.14;
	z.x += z.vx * DT; z.z += z.vz * DT;
	p.mundo.empujar(z, m.radio, false);
	chocarAltares(p, z, m.radio);
	const o = chocarObras(p, z, m.radio);
	if (o && z.enfria <= 0 && wx * (o.x - z.x) + wz * (o.z - z.z) > 0.1) { z.contra = 2; z.obra = o.id; z.ataca = m.avisa; avisar(p, 'zarpa', z.id, 0, z.x, 1, z.z); }
	girar(z, cerca < 3 && recto ? Math.atan2(-dx, -dz) : Math.atan2(-z.vx, -z.vz), 0.16);
	// Atascado en una esquina: se le corre un poco el paso.
	if (p.t % 60 === z.id % 60) { if (Math.hypot(z.x - z.ax, z.z - z.az) < 0.25 && cerca > 2 && !o) { z.atasco++; const [a, b] = centro(celda(z.x, z.z)); z.x += (a - z.x) * 0.5 + p.azar.entre(-0.2, 0.2); z.z += (b - z.z) * 0.5 + p.azar.entre(-0.2, 0.2); } z.ax = z.x; z.az = z.z; }
}
/** Si puede ir en línea recta: sin paredes y sin obras en medio. */
function derecho(p: Partida, x: number, z: number, a: number, b: number, vuela = false) {
	const l = Math.hypot(a - x, b - z) || 1, dx = (a - x) / l, dz = (b - z) / l;
	for (let k = 0.5; k < l; k += 0.5) for (const s of [-0.35, 0.35]) { const c = celda(x + dx * k - dz * s, z + dz * k + dx * s); if (p.mundo.tapada[c] || (p.tapa[c] && !vuela)) return false; }
	return true;
}
function pegar(p: Partida, z: Muerto) {
	const m = MUERTOS[z.clase], marcha = enProcesion(p);
	z.enfria = m.descansa;
	if (z.contra === 1) { if (Math.hypot(p.farol.x - z.x, p.farol.z - z.z) > radioFarol(p) + m.radio + 0.9) return; p.farol.vida -= m.rompe * (marcha ? 0.62 : 0.36) * rigor(p) * cubierto(p); avisar(p, 'farol', z.id, Math.round(m.rompe * 0.36), z.x, 1, z.z); return; }
	if (z.contra === 2) { const o = p.obras.find((q) => q.id === z.obra); if (o && Math.hypot(o.x - z.x, o.z - z.z) < 2.4) { danarObra(p, o, m.rompe); if (o.pua) herir(p, z, 12 * o.pua, p.jugadores.find((j) => j.id === o.de) ?? null, { ix: 0, iz: 0, aturde: 0, congela: 2, tipo: 8 }); } return; }
	const fx = -Math.sin(z.giro), fz = -Math.cos(z.giro);
	for (const j of p.jugadores) {
		const dx = j.x - z.x, dz = j.z - z.z, d = Math.hypot(dx, dz) || 1e-3;
		if (d < m.alcance + 0.38 && (d < 0.7 || (dx * fx + dz * fz) / d > 0.3)) lastimar(p, j, m.dano, z.x, z.z, 2.5 * m.peso);
	}
}
/** Que no caminen unos dentro de otros, ni dentro de la gente. */
export function separar(p: Partida) {
	const l = p.muertos;
	for (let i = 0; i < l.length; i++) {
		const a = l[i], ra = MUERTOS[a.clase].radio;
		if (a.sale > 0) continue;
		for (let k = i + 1; k < l.length; k++) {
			const b = l[k], r = ra + MUERTOS[b.clase].radio;
			if (b.sale > 0) continue;
			let dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz);
			if (d >= r) continue;
			if (d < 1e-4) { dx = Math.sin(a.id * 2.4); dz = Math.cos(a.id * 2.4); d = 1; }
			const f = ((r - d) / d) * 0.28, pa = MUERTOS[b.clase].peso / (MUERTOS[a.clase].peso + MUERTOS[b.clase].peso);
			a.x += dx * f * pa * 2; a.z += dz * f * pa * 2; b.x -= dx * f * (1 - pa) * 2; b.z -= dz * f * (1 - pa) * 2;
		}
		for (const j of p.jugadores) {
			if (!dePie(j) || j.esquive > 0 || j.accion === 5) continue;
			const dx = a.x - j.x, dz = a.z - j.z, d = Math.hypot(dx, dz) || 1e-3, r = ra + 0.32;
			if (d < r) { const f = ((r - d) / d) * 0.5; a.x += dx * f; a.z += dz * f; }
		}
	}
}
