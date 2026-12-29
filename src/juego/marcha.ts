// Lo que se ve de la Procesión: el vecino con el farol, los altares, el camino de pétalos y hacia dónde queda.
import { enArma, huesosNuevos, posarPersona } from '../motor/animar';
import { PALETA_VECINO, VELAS } from '../motor/figuras';
import { giroXYZ, hacia, topar } from '../motor/mates';
import { HUESOS, type Camara, type Figura, type Luz, type Malla, type Quads } from '../motor/pintor';
import { DIBUJO } from '../motor/pixeles';
import type { Partida } from '../nucleo/partida';
import { camino, enProcesion, enSuSitio, falta, FOGON, MARCHA, metaDe, muebleDe, pasoDe, rutaDe, type Paso } from '../nucleo/procesion';
import { COLOR, plano, sprite, type Efectos } from './efectos';

export interface Mallas { vecino: Malla; farolito: Malla; altar: Malla }
/** Lo que la interfaz cuenta de la marcha. */
export interface HudMarcha { paso: Paso; falta: number; prende: number; llevas: boolean; puedes: boolean; alza: number; hacia: { ang: number; que: 'farol' | 'altar' } | null }
interface Vista { cam: Camara; t: number; piso: Quads; chispas: Quads; efectos: Efectos; blanca: Float32Array }
const PETALOS = [COLOR.naranja, COLOR.violeta, COLOR.oro, [1, 0.42, 0.55], COLOR.cian] as const;

export class Marcha {
	/** Dónde está la llama. */
	llama = [0, 2.42, 0]; chica = false;
	private v = { x: 0, z: 0, giro: 0, fase: 0, corre: 0 }; private b = huesosNuevos(); private arma = new Float32Array(6); private de = ''; private pasos: { x: number; z: number }[] = []; private sube = 0;
	private altares: Float32Array[] = [];
	limpiar() { this.de = ''; this.arma.fill(0); this.sube = 0; this.llama = [0, 2.42, 0]; this.chica = false; }
	/** Alguien lo alzó. */
	alzar() { this.sube = 1; }
	alto() { return 1 + this.sube; }

	/** `quien`: los huesos de quien lo carga, si no es el vecino. */
	dibujar(p: Partida, l: Figura[], m: Mallas, w: Vista, dt: number, quien: Float32Array | null) {
		if (!enProcesion(p)) { this.llama = [0, 2.42, 0]; this.chica = false; return; }
		const f = p.farol, v = this.v, sitio = enSuSitio(p), q = pasoDe(p), clave = `${p.mundo.datos.id}${p.semilla}:${p.oleada}`, primera = !this.de;
		if (clave !== this.de) { this.de = clave; this.pasos = p.oleada > 8 ? [] : camino(p, metaDe(p, p.oleada - 1)); }
		this.sube = hacia(this.sube, 0, 2.6, dt);
		// El vecino: con el farol va donde va; sin él, sigue a quien se lo llevó.
		const meta = metaDe(p); let tx = f.x, tz = f.z; if (f.lleva || sitio) { const c = Math.cos(w.cam.giro), s = Math.sin(w.cam.giro); if (sitio) { tx = -1.9; tz = 2.2; } else { tx = f.x - c * 1.9 - s * 0.5; tz = f.z + s * 1.9 - c * 0.5; } const h = { x: tx, z: tz }; p.mundo.empujar(h, 0.4, true); tx = h.x; tz = h.z; }
		if (primera || Math.hypot(tx - v.x, tz - v.z) > 8) { v.x = tx; v.z = tz; v.giro = Math.atan2(-(meta.x - tx), -(meta.z - tz)); }
		const x = v.x, z = v.z; { const k = f.lleva || sitio ? 3.2 : 11; v.x = hacia(v.x, tx, k, dt); v.z = hacia(v.z, tz, k, dt); } const vx = (v.x - x) / dt, vz = (v.z - z) / dt, r = Math.hypot(vx, vz);
		const mira = r > 0.35 ? Math.atan2(-vx, -vz) : Math.atan2(-(meta.x - v.x), -(meta.z - v.z)), dg = Math.atan2(Math.sin(mira - v.giro), Math.cos(mira - v.giro)); v.giro += dg * (1 - Math.exp(-6 * dt)); v.corre = hacia(v.corre, topar(r / 3.2, 0, 1), 9, dt); v.fase += r * dt * 2.1;
		const suyo = !f.lleva && !sitio, miedo = q === 'miedo';
		posarPersona({ oficio: 'curandera', lleva: 'mazo', x: v.x, y: 0, z: v.z, giro: v.giro + (miedo ? Math.sin(w.t * 3) * 0.5 : 0), alza: 0, t: w.t, fase: v.fase, corre: v.corre, dx: 0, dz: -1, accion: 0, at: 0, pega: 0, dura: 0, esquive: 0, ex: 0, ez: 0, tumbado: 0, tiro: 0, recarga: 0, duele: miedo ? 0.35 + 0.12 * Math.sin(w.t * 31) : 0, arma: this.arma, dt, carga: suyo ? this.alto() : undefined, vitrina: !suyo && r < 0.3 }, this.b);
		l.push({ malla: m.vecino, huesos: this.b, paleta: PALETA_VECINO, x: v.x, z: v.z }); plano(w.piso, v.x, 0.02, v.z, 0.62, 0.62, 0, DIBUJO.sombra, [0, 0, 0.02], 0.55, 0);
		const lleva = suyo ? this.b : quien; if (lleva && !sitio) { const c = enArma(lleva, -0.84); l.push({ malla: m.farolito, huesos: lleva, paleta: w.blanca, x: c[0], z: c[2] }); this.llama = c; this.chica = true; plano(w.piso, f.x, 0.026, f.z, 1.1, 1.1, w.t * 0.6, DIBUJO.aro, COLOR.violeta, 0.55, 1); }
		if (sitio) { this.llama = [0, 2.42, 0]; this.chica = false; }
		// Altares: los de atrás quedan prendidos; el que sigue llama.
		const ruta = rutaDe(p.mundo.datos, p.semilla);
		ruta.forEach((n, i) => {
			const a = p.mundo.datos.altares[n], c = muebleDe(p.mundo.datos, n), ya = i < p.oleada - 1, este = i === p.oleada - 1, k = ya ? 1 : este ? topar(f.prende / MARCHA.prende, 0, 1) : 0, g = c.g;
			let b = this.altares[i]; if (!b) b = this.altares[i] = new Float32Array(HUESOS * 16); const r = giroXYZ(c.x, 0, c.z, 0, g, 0); for (let h = 0; h < HUESOS; h++) b.set(r, h * 16);
			l.push({ malla: m.altar, huesos: b, paleta: w.blanca, x: c.x, z: c.z });
			const en = (x: number, y: number, z: number) => [r[0] * x + r[8] * z + c.x, y, r[2] * x + r[10] * z + c.z];
			VELAS.forEach(([x, y, z], h) => { if (k < (h + 1) / 5) return; const s = 0.085 * (1 + Math.sin(w.t * 11 + h * 2 + i) * 0.12), [vx, vy, vz] = en(x, y + s * 1.2, z); sprite(w.chispas, vx, vy, vz, s, DIBUJO.llama, w.cam, [1, 0.72, 0.3], 1, 0.9, s * 1.6); });
			if (k >= 1) { const s = 0.24 * (1 + Math.sin(w.t * 9 + i) * 0.08), [vx, vy, vz] = en(0, 1.3 + s, 0); sprite(w.chispas, vx, vy, vz, s, DIBUJO.llama, w.cam, [0.62, 0.26, 1], 0.95, 0.9, s * 1.5); sprite(w.chispas, vx, vy, vz, 1.5, DIBUJO.bola, w.cam, [0.6, 0.25, 1], 0.22, 1); }
			if (este && !k) { const s = 0.36 + Math.sin(w.t * 3) * 0.04; sprite(w.chispas, c.x, 3.1 + Math.sin(w.t * 2.4) * 0.16, c.z, s, DIBUJO.llama, w.cam, COLOR.oro, 0.95, 0.9, s * 1.5); sprite(w.chispas, c.x, 3.1, c.z, 1.6, DIBUJO.bola, w.cam, COLOR.oro, 0.3, 1); }
			if (este && !sitio) plano(w.piso, a.x, 0.03, a.z, MARCHA.cerca * 1.25, MARCHA.cerca * 1.25, w.t * 0.5, DIBUJO.aro, k ? COLOR.violeta : COLOR.oro, 0.5 + 0.25 * Math.sin(w.t * 4), 1);
		});
		if (p.oleada === 8 && !sitio) plano(w.piso, meta.x, 0.03, meta.z, MARCHA.cerca * 1.25, MARCHA.cerca * 1.25, w.t * 0.5, DIBUJO.aro, COLOR.oro, 0.5 + 0.25 * Math.sin(w.t * 4), 1);
		if (!sitio) this.petalos(p, w);
	}
	/** Pétalos y aserrín de colores por donde va a pasar, como en Corpus. */
	private petalos(p: Partida, w: Vista) {
		const l = this.pasos; let n = 0, d = 1e9; l.forEach((q, i) => { const k = Math.hypot(q.x - p.farol.x, q.z - p.farol.z); if (k < d) { d = k; n = i; } });
		for (let i = n + 1; i < l.length; i++) {
			const a = l[i], b = l[i - 1], u = Math.hypot(a.x - b.x, a.z - b.z) || 1, lx = -(a.z - b.z) / u, lz = (a.x - b.x) / u, viva = 0.62 + 0.38 * Math.max(0, Math.sin(w.t * 3.2 - i * 0.45));
			for (const s of [-1, 0, 1]) { const h = Math.sin(i * 12.9 + s * 78.2) * 0.5, x = a.x + lx * (s * 0.42 + h * 0.12), z = a.z + lz * (s * 0.42 + h * 0.12); plano(w.piso, x, 0.035, z, 0.25, 0.25, h * 9 + s, DIBUJO.petalo, PETALOS[(i + s + 5) % PETALOS.length], viva, 0.5); }
		}
	}
	luces(p: Partida, t: number): Luz[] {
		if (!enProcesion(p)) return []; const r: Luz[] = []; rutaDe(p.mundo.datos, p.semilla).forEach((n, i) => { const c = muebleDe(p.mundo.datos, n), este = i === p.oleada - 1; if (i < p.oleada - 1) r.push({ x: c.x, y: 1.6, z: c.z, r: 0.8, g: 0.42, b: 1.05, radio: 6 }); else if (este) { const k = 0.8 + 0.2 * Math.sin(t * 4); r.push({ x: c.x, y: 2.6, z: c.z, r: 1.1 * k, g: 0.7 * k, b: 0.25 * k, radio: 7 }); } }); return r;
	}
	hud(p: Partida, yo: { id: number; x: number; z: number; derribo: number; fuera: boolean }, ang: (x: number, z: number) => number): HudMarcha | null {
		if (!enProcesion(p)) return null;
		const f = p.farol, paso = pasoDe(p), d = Math.hypot(f.x - yo.x, f.z - yo.z), llevas = f.lleva === yo.id, m = metaDe(p); let h: HudMarcha['hacia'] = null;
		if (paso !== 'sitio') { if (d > 7) h = { ang: ang(f.x, f.z), que: 'farol' }; else if (paso !== 'prende') { let n = 0, c = 1e9; this.pasos.forEach((q, i) => { const k = Math.hypot(q.x - f.x, q.z - f.z); if (k < c) { c = k; n = i; } }); const q = this.pasos[Math.min(this.pasos.length - 1, n + 12)] ?? m; h = { ang: ang(q.x, q.z), que: 'altar' }; } }
		return { paso, falta: Math.max(1, Math.round(falta(p))), prende: topar(f.prende / MARCHA.prende, 0, 1), llevas, puedes: !f.lleva && p.fase === 'pelea' && paso !== 'sitio' && d < MARCHA.toma && yo.derribo <= 0 && !yo.fuera, alza: f.alza / FOGON.cada, hacia: h };
	}
}
