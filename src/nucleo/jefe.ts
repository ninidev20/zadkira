// Los jefes. Don Pala, el que enterró a todos los demás; El Capitán, que se hundió con su ancla; y La
// Tulivieja, la de la leyenda, que anda llorando por el monte.
// Cada ataque se anuncia en el piso antes de caer.
import { DT, MUERTOS } from './datos';
import { chocarObras, cuerpo, girar, presa, sacarMuerto, type Muerto } from './muertos';
import { centro } from './mundo';
import { encender } from './pelea';
import { avisar, cubierto, danarObra, dePie, lastimar, rigor, type Partida } from './partida';

/** Tics de aviso y de recuperación de cada ataque. De Don Pala: 1 palazo, 2 zanja, 3 lápidas, 4 desentierra.
 *  Del Capitán: 1 anclazo, 2 lanza el ancla y te jala, 3 marejada, 4 llama a los ahogados.
 *  De La Tulivieja: 1 zarpazo, 2 salta y te cae encima, 3 llora (pegado a ella no se oye), 4 llama a los del monte.
 *  De El Diablico: 1 vejigazo, 2 pirueta que deja candela por donde pasa, 3 llueve candela, 4 llama a la murga. */
const PLAN = { 1: { avisa: 44, acaba: 78 }, 2: { avisa: 56, acaba: 96 }, 3: { avisa: 40, acaba: 100 }, 4: { avisa: 58, acaba: 96 } } as const;
export const ZANJA = { largo: 13, ancho: 2.1, dano: 34 };
export const ANCLA = { largo: 15, ancho: 1.9, dano: 28 };
/** Olas que salen de él en abanico; furioso, son cinco. */
export const MAREA = { largo: 16, ancho: 1.8, dano: 26, abre: 0.52 };
/** El salto cae donde vas a estar. El llanto pega en un aro: de `hueco` para adentro no hace nada. */
export const SALTO = { r: 3, dano: 32, sube: 0.45 };
export const LLANTO = { r: 11, hueco: 3.3, dano: 28, farol: 26 };
/** La pirueta: cuánto corre y en cuántos tics. */
export const PIRUETA = { largo: 12, ancho: 2.4, tics: 30, dano: 30 };
export const PALAZO = { r: 4, arco: 1.25, dano: 32 };

const olas = (z: Muerto) => (z.furia ? [-2, -1, 0, 1, 2] : [-1, 0, 1]).map((i) => z.giro + i * MAREA.abre);

export function moverJefe(p: Partida, z: Muerto) {
	const m = MUERTOS[z.clase];
	if (z.sale === 1) avisar(p, 'ruge', z.id, 0, z.x, 2, z.z);
	if (cuerpo(p, z)) return;
	if (z.rendido > 0) { if (--z.rendido === 0) { z.aguante = 620; z.descansa = 24; } return; }
	// Rendirse: de tanto golpe cae de rodillas y ahí duele más.
	if (z.aguante <= 0) { z.rendido = 200; z.plan = 0; z.pt = 0; p.avisos = []; avisar(p, 'aturdido', z.id, 0, z.x, 3, z.z); return; }
	if (!z.furia && z.vida < z.vidaMax * 0.5) { z.furia = true; z.plan = 4; z.pt = 0; z.descansa = 0; p.avisos = []; avisar(p, 'ruge', z.id, 1, z.x, 2, z.z); }
	const [j, d] = presa(p, z.x, z.z);
	if (!j) return;
	const dx = j.x - z.x, dz = j.z - z.z, meta = Math.atan2(-dx, -dz), prisa = z.furia ? 1.28 : 1;
	if (z.plan) { atacar(p, z, meta, prisa); return; }
	z.descansa -= prisa;
	if (z.descansa <= 0) {
		const pocos = p.muertos.length < 6 + 2 * p.jugadores.length, a = p.azar.n();
		z.vueltas++;
		if (d < PALAZO.r * 0.85 && a < 0.72) z.plan = 1;
		else if (z.vueltas % 4 === 0 && pocos) z.plan = 4;
		else if (d < 11 && a < 0.6) z.plan = 2;
		else if (d < 17) z.plan = 3;
		if (z.plan) { z.pt = 0; atacar(p, z, meta, prisa); return; }
	}
	const c = d < 4 ? -1 : p.gente.baja(p.mundo, z.x, z.z, p.tapa);
	let wx = dx / (d || 1), wz = dz / (d || 1);
	if (c >= 0) { const [a, b] = centro(c), q = Math.hypot(a - z.x, b - z.z) || 1; wx = (a - z.x) / q; wz = (b - z.z) / q; }
	const v = d < 2.4 ? 0 : m.paso * prisa;
	z.vx += (wx * v - z.vx) * 0.1; z.vz += (wz * v - z.vz) * 0.1;
	z.x += z.vx * DT; z.z += z.vz * DT;
	p.mundo.empujar(z, 0.6, false);
	const o = chocarObras(p, z, m.radio);
	if (o) danarObra(p, o, p.t % 6 === 0 ? 40 : 0.01);
	girar(z, d < 6 ? meta : Math.atan2(-z.vx, -z.vz), 0.07);
}
function atacar(p: Partida, z: Muerto, meta: number, prisa: number) {
	const cap = z.clase === 'capitan', tuli = z.clase === 'tuli', diablo = z.clase === 'diablico', q = PLAN[z.plan as 1], avisa = Math.round(q.avisa / prisa), t = z.pt++;
	z.vx = z.vz = 0;
	if (t < avisa * 0.55) girar(z, meta, 0.09);
	const fx = -Math.sin(z.giro), fz = -Math.cos(z.giro);
	if (t === 0) {
		avisar(p, 'suena', z.id, z.plan, z.x, 2, z.z);
		if (z.plan === 3 && diablo) for (const j of p.jugadores.filter(dePie)) for (let i = 0, n = z.furia ? 6 : 4; i < n; i++) {
			// Un punto tras otro, siempre donde va a estar: hay que seguir caminando.
			const l = 46 + i * 17, s = { x: j.x + j.vx * l * DT * 0.8 + (i ? p.azar.entre(-1.4, 1.4) : 0), z: j.z + j.vz * l * DT * 0.8 + (i ? p.azar.entre(-1.4, 1.4) : 0) }; p.mundo.empujar(s, 0.4, true);
			p.nubes.push({ id: p.sigue++, clase: 9, x: s.x, z: s.z, r: 1.7, t: l, dura: l, de: 0, k: 1 }); p.avisos.push({ clase: 0, x: s.x, z: s.z, giro: 0, r: 1.7, ancho: 0, t: l, dura: l });
		}
		if (z.plan === 3 && !cap && !tuli && !diablo) for (const j of p.jugadores.filter(dePie)) for (let i = 0; i < (z.furia ? 4 : 3); i++) {
			const x = j.x + j.vx * 0.5 * i * 0.6 + p.azar.entre(-1.6, 1.6) * (i ? 1 : 0), w = j.z + j.vz * 0.5 * i * 0.6 + p.azar.entre(-1.6, 1.6) * (i ? 1 : 0), vuela = 60 + i * 12, s = vuela * DT;
			p.vuelos.push({ id: p.sigue++, clase: 1, x: z.x, y: 3, z: z.z, vx: (x - z.x) / s, vy: (-3 + 0.5 * 16 * s * s) / s, vz: (w - z.z) / s, vive: 200, rebota: 0, de: 0, ya: [], dano: 26 });
			p.avisos.push({ clase: 0, x, z: w, giro: 0, r: 1.9, ancho: 0, t: vuela, dura: vuela });
		}
	}
	// El aviso se queda quieto cuando ya no puede corregir: desde ahí se le puede quitar el cuerpo.
	if (t === Math.round(avisa * 0.55) && z.plan === 3 && cap) { const l = avisa - t; for (const g of olas(z)) p.avisos.push({ clase: 2, x: z.x, z: z.z, giro: g, r: MAREA.largo, ancho: MAREA.ancho, t: l, dura: l }); }
	if (t === Math.round(avisa * 0.55) && z.plan < 3 && !(tuli && z.plan === 2)) { const l = avisa - t; if (z.plan === 1) p.avisos.push({ clase: 1, x: z.x, z: z.z, giro: z.giro, r: PALAZO.r, ancho: PALAZO.arco, t: l, dura: l }); else p.avisos.push({ clase: 2, x: z.x, z: z.z, giro: z.giro, r: cap ? ANCLA.largo : diablo ? PIRUETA.largo : ZANJA.largo, ancho: cap ? ANCLA.ancho : diablo ? PIRUETA.ancho : ZANJA.ancho, t: l, dura: l }); }
	if (tuli && z.plan === 3 && t === Math.round(avisa * 0.2)) { const l = avisa - t; p.avisos.push({ clase: 3, x: z.x, z: z.z, giro: 0, r: LLANTO.r, ancho: LLANTO.hueco, t: l, dura: l }); }
	if (tuli && z.plan === 2) {
		const sube = Math.round(avisa * SALTO.sube), n = avisa - sube;
		if (t === sube) { const [j] = presa(p, z.x, z.z), q = { x: z.x, z: z.z }; if (j) { q.x = j.x + j.vx * n * DT * 0.55; q.z = j.z + j.vz * n * DT * 0.55; } p.mundo.empujar(q, 0.7, true); z.ax = q.x; z.az = q.z; p.avisos.push({ clase: 0, x: q.x, z: q.z, giro: 0, r: SALTO.r, ancho: 0, t: n, dura: n }); }
		if (t > sube && t <= avisa) { const k = 1 / (avisa - t + 1); z.x += (z.ax - z.x) * k; z.z += (z.az - z.z) * k; }
	}
	if (diablo && z.plan === 2 && t > avisa && t <= avisa + PIRUETA.tics) {
		const v = PIRUETA.largo / PIRUETA.tics; z.x += fx * v; z.z += fz * v; p.mundo.empujar(z, 0.7, true); if ((t - avisa) % 5 === 1) encender(p, z.x, z.z);
		for (const j of p.jugadores) if (Math.hypot(j.x - z.x, j.z - z.z) < PIRUETA.ancho / 2 + 0.4) lastimar(p, j, PIRUETA.dano, z.x - fx, z.z - fz, 10);
		for (const o of [...p.obras]) if (Math.hypot(o.x - z.x, o.z - z.z) < 1.8) danarObra(p, o, 60);
	}
	if (t === 0 && z.plan === 4) p.avisos.push({ clase: 0, x: z.x, z: z.z, giro: 0, r: 3, ancho: 0, t: avisa, dura: avisa });
	if (t === avisa) {
		if (z.plan === 1) {
			avisar(p, 'cae', z.id, 1, z.x + fx * 2.6, 0, z.z + fz * 2.6, 2.6);
			for (const j of p.jugadores) { const dx = j.x - z.x, dz = j.z - z.z, d = Math.hypot(dx, dz) || 1; if (d < PALAZO.r + 0.2 && (d < 1.1 || (dx * fx + dz * fz) / d > Math.cos(PALAZO.arco))) lastimar(p, j, PALAZO.dano, z.x, z.z, 11); }
			for (const o of [...p.obras]) { const dx = o.x - z.x, dz = o.z - z.z, d = Math.hypot(dx, dz) || 1; if (d < PALAZO.r && (dx * fx + dz * fz) / d > 0.2) danarObra(p, o, 90); }
		} else if (z.plan === 2 && tuli) {
			avisar(p, 'cae', z.id, 1, z.x, 0, z.z, SALTO.r);
			for (const j of p.jugadores) if (Math.hypot(j.x - z.x, j.z - z.z) < SALTO.r + 0.2) lastimar(p, j, SALTO.dano, z.x, z.z, 12);
			for (const o of [...p.obras]) if (Math.hypot(o.x - z.x, o.z - z.z) < SALTO.r) danarObra(p, o, 110);
		} else if (z.plan === 3 && tuli) {
			// Llora: a los de lejos los tumba el grito y a la llama la encoge.
			avisar(p, 'llora', z.id, 0, z.x, 2, z.z, LLANTO.r); const en = (x: number, w: number) => { const d = Math.hypot(x - z.x, w - z.z); return d > LLANTO.hueco && d < LLANTO.r; };
			for (const j of p.jugadores) if (en(j.x, j.z)) lastimar(p, j, LLANTO.dano, z.x, z.z, 9);
			if (en(p.farol.x, p.farol.z)) p.farol.vida -= LLANTO.farol * rigor(p) * cubierto(p);
		} else if (z.plan === 2 && diablo) { avisar(p, 'cae', z.id, 2, z.x, 0, z.z, 1.6);
		} else if (z.plan === 2) {
			// El ancla jala hacia él; la zanja empuja hacia afuera.
			if (cap) { avisar(p, 'cae', z.id, 1, z.x + fx * ANCLA.largo * 0.92, 0, z.z + fz * ANCLA.largo * 0.92, 2); linea(p, z, z.giro, ANCLA.largo, ANCLA.ancho, ANCLA.dano, -15, 110); }
			else { for (let k = 1.5; k < ZANJA.largo; k += 2) avisar(p, 'cae', z.id, 2, z.x + fx * k, 0, z.z + fz * k, 1.3); linea(p, z, z.giro, ZANJA.largo, ZANJA.ancho, ZANJA.dano, 9, 120); }
		} else if (z.plan === 3 && cap) {
			for (const g of olas(z)) { for (let k = 2; k < MAREA.largo; k += 2.6) avisar(p, 'cae', z.id, 2, z.x - Math.sin(g) * k, 0, z.z - Math.cos(g) * k, 1.4); linea(p, z, g, MAREA.largo, MAREA.ancho, MAREA.dano, 12, 70); }
		} else if (z.plan === 4) {
			avisar(p, 'cae', z.id, 1, z.x, 0, z.z, 3);
			for (const j of p.jugadores) if (Math.hypot(j.x - z.x, j.z - z.z) < 3) lastimar(p, j, 22, z.x, z.z, 12);
			for (let i = 0, n = 3 + p.jugadores.length + (z.furia ? 1 : 0); i < n; i++) { const a = (i / n) * 6.28 + p.azar.n(), x = Math.max(-19, Math.min(19, z.x + Math.cos(a) * 4)), w = Math.max(-19, Math.min(19, z.z + Math.sin(a) * 4)), s = { x, z: w }; p.mundo.empujar(s, 0.5, true); sacarMuerto(p, tuli ? (i % 3 === 0 ? 'matojo' : 'apurao') : diablo ? (i === 0 && !p.muertos.some((q) => q.clase === 'tamborero') ? 'tamborero' : i % 3 === 1 ? 'globero' : 'tieso') : z.furia && i % 3 === 0 ? 'apurao' : 'tieso', 0, s.x, s.z); }
		}
	}
	if (t >= Math.round(q.acaba / prisa)) { z.plan = 0; z.pt = 0; z.descansa = z.furia ? 34 : 62; }
}
/** Le pega a todo lo que esté en una franja que sale de él. Con empuje negativo, jala. */
function linea(p: Partida, z: Muerto, g: number, largo: number, ancho: number, dano: number, empuja: number, rompe: number) {
	const fx = -Math.sin(g), fz = -Math.cos(g), en = (x: number, w: number, extra: number) => { const dx = x - z.x, dz = w - z.z, a = dx * fx + dz * fz, l = Math.abs(dx * -fz + dz * fx); return a > -0.5 && a < largo && l < ancho / 2 + extra; }, s = Math.sign(empuja);
	for (const j of p.jugadores) if (en(j.x, j.z, 0.25)) lastimar(p, j, dano, j.x - fx * s, j.z - fz * s, Math.abs(empuja));
	for (const o of [...p.obras]) if (en(o.x, o.z, 0.5)) danarObra(p, o, rompe);
}
