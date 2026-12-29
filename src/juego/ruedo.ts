// Los juegos mecánicos en movimiento: la rueda grande, las sillas que se abren al volar, el Tagadá, los globos
// del Globero y las luces de cada cosa. Las reglas están en `nucleo/juegos.ts`; aquí solo se ven.
import { globo, FIESTA, rueda, RUEDA, sillas, SILLAS, tagada } from '../motor/feria';
import { escala, giroXYZ, hacia, por } from '../motor/mates';
import { HUESOS, type Camara, type Figura, type Luz, type Malla, type Quads } from '../motor/pintor';
import type { Forma } from '../motor/forma';
import { DIBUJO } from '../motor/pixeles';
import { BOCA_TIRO, juegoCerca, JUEGOS, PRENDER, type JuegoFeria } from '../nucleo/juegos';
import { TICS } from '../nucleo/datos';
import type { Partida } from '../nucleo/partida';
import { COLOR, plano, sprite, type Efectos } from './efectos';

type RGB = [number, number, number];
export const COLORES: RGB[] = FIESTA.map((c) => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255]);
/** Lo que la interfaz cuenta del juego que tienes al lado. */
export interface HudJuego { nombre: string; que: string; precio: number; /** Segundos para poder prenderlo otra vez. */ falta: number; /** Cuánto le falta, de 0 a 1. */ k: number; va: boolean; alcanza: boolean }
interface Vista { cam: Camara; t: number; piso: Quads; chispas: Quads; efectos: Efectos; blanca: Float32Array; cuadro: number }

export class Ruedo {
	private rueda!: Malla; private sillas!: Malla; private tagada!: Malla; private globos: Malla[] = [];
	private giro = 0; private vuela = new Map<JuegoFeria['k'], { a: number; v: number }>(); private b: Float32Array[] = []; private n = 0;
	armar(malla: (f: Forma) => Malla) { this.rueda = malla(rueda()); this.sillas = malla(sillas()); this.tagada = malla(tagada()); this.globos = FIESTA.map((c) => malla(globo(c))); }
	private huesos(): Float32Array { return (this.b[this.n] ??= new Float32Array(HUESOS * 16), this.b[this.n++]); }
	private uno(r: Float32Array) { const b = this.huesos(); for (let i = 0; i < HUESOS; i++) b.set(r, i * 16); return b; }

	dibujar(p: Partida, l: Figura[], w: Vista, dt: number) {
		this.n = 0; if (p.mundo.datos.id !== 'feria') return;
		// La rueda no para nunca. Las canastas cuelgan y se mecen.
		this.giro += dt * 0.13; { const b = this.huesos(), m = giroXYZ(RUEDA.x, RUEDA.y, RUEDA.z, 0, 0, this.giro); b.set(m, 0); for (let i = 0; i < 12; i++) { const a = this.giro + (i / 12) * 6.283; b.set(giroXYZ(RUEDA.x + Math.cos(a) * RUEDA.r, RUEDA.y + Math.sin(a) * RUEDA.r, RUEDA.z, 0, 0, Math.sin(w.t * 1.1 + i) * 0.06), (i + 1) * 16); } l.push({ malla: this.rueda, huesos: b, paleta: w.blanca, x: RUEDA.x, z: RUEDA.z, r: 90, sinSombra: true }); }
		for (const q of p.juegos) {
			const va = q.t > 0, listo = !va && q.enfria <= 0, s = this.vuela.get(q.k) ?? { a: 0, v: 0 }; this.vuela.set(q.k, s); s.v = hacia(s.v, va ? 1 : 0, va ? 2.6 : 1.3, dt); s.a += s.v * dt * (q.k === 'sillas' ? 3 : 3.4);
			const alto = q.k === 'sillas' ? 6.9 : q.k === 'tiro' ? 4.9 : 2.6, z0 = q.k === 'tiro' ? q.z + 0.4 : q.z;
			if (q.k === 'sillas') {
				const b = this.huesos(), k = s.v, m = giroXYZ(q.x, SILLAS.alto - 0.1 + k * 0.5, q.z, Math.sin(s.a * 0.5) * 0.07 * k, s.a, 0); b.set(m, 0);
				for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283, h = 0.05 * Math.sin(w.t * 1.3 + i * 2) * (1 - k), h2 = k * (0.82 + 0.05 * Math.sin(s.a * 2 + i)); b.set(por(m, por(giroXYZ(Math.sin(a) * SILLAS.brazo, 0.1, Math.cos(a) * SILLAS.brazo, 0, a, 0), giroXYZ(0, 0, 0, -h2 + h, 0, h - k * 0.18))), (i + 1) * 16); }
				l.push({ malla: this.sillas, huesos: b, paleta: w.blanca, x: q.x, z: q.z, r: 8 });
			} else if (q.k === 'tagada') {
				l.push({ malla: this.tagada, huesos: this.uno(giroXYZ(q.x, 0, q.z, 0, s.a, 0)), paleta: w.blanca, x: q.x, z: q.z, r: 5, sinSombra: true });
				if (s.v > 0.1) for (let i = 0; i < 3; i++) { const a = -s.a * 1.3 + i * 2.094; plano(w.piso, q.x + Math.cos(a) * 2, 0.07, q.z + Math.sin(a) * 2, 1.7, 1.7, 0, DIBUJO.bola, COLORES[i * 2], 0.42 * s.v, 1); }
			}
			if (s.v > 0.05) { const r = JUEGOS[q.k].radio, n = 14; if (q.k !== 'tiro') for (let i = 0; i < n; i++) { const a = s.a * 0.7 + (i / n) * 6.283; plano(w.piso, q.x + Math.cos(a) * r, 0.075, q.z + Math.sin(a) * r, 0.3, 0.3, a, DIBUJO.bola, COLORES[i % 6], 0.95 * s.v, 1); } if (w.cuadro % 5 === 0) { const a = Math.random() * 6.28; w.efectos.chispa(q.x + Math.cos(a) * (q.k === 'tiro' ? 2.4 : r * 0.7), q.k === 'tiro' ? 3.4 : 0.3 + Math.random() * 2.4, z0 + (q.k === 'tiro' ? 1.2 : Math.sin(a) * r * 0.7), 0, 0.9, 0, COLORES[Math.floor(Math.random() * 6)], { dib: DIBUJO.estrella, a: 0.17, b: 0.04, suma: 0.9, cae: 0, vive: 0.8 }); } }
			// Se puede prender: un boleto dorado que sube y baja encima.
			if (listo && (p.fase === 'pelea' || p.fase === 'prepara')) { sprite(w.chispas, q.x, alto + Math.sin(w.t * 2.4 + q.x) * 0.14, z0, 0.3, DIBUJO.estrella, w.cam, COLOR.oro, 0.95, 0.8); sprite(w.chispas, q.x, alto, z0, 1.1, DIBUJO.bola, w.cam, COLOR.oro, 0.26, 1); }
		}
	}
	/** Los que le quedan a un Globero, en racimo sobre su cabeza. `y` es dónde tiene la mano. */
	racimo(l: Figura[], w: Vista, id: number, cuantos: number, x: number, y: number, z: number, giro: number, golpe: number) {
		for (let i = 0; i < cuantos; i++) { const a = giro + (i - 1) * 2.1 + 0.4, v = 0.2 + 0.05 * Math.sin(w.t * 1.9 + id + i * 2); l.push({ malla: this.globos[(id + i) % 6], huesos: this.uno(por(giroXYZ(x, y, z, 0, a, 0), por(giroXYZ(0, 0, 0, v, 0, 0.06 * Math.sin(w.t * 2.7 + i + id)), escala(giroXYZ(0, 1.02 + (i % 2) * 0.16, 0, 0, 0, 0), 1.05)))), paleta: w.blanca, x, z, r: 3, golpe }); }
	}
	luces(p: Partida, t: number): Luz[] {
		if (p.mundo.datos.id !== 'feria') return [];
		return p.juegos.map((q) => { const k = (this.vuela.get(q.k)?.v ?? 0) * 1.5 + 0.35, c = COLORES[(Math.floor(t * (q.t > 0 ? 3 : 0.5)) + (q.k === 'sillas' ? 0 : q.k === 'tagada' ? 2 : 4)) % 6]; return { x: q.x, y: q.k === 'tagada' ? 1.6 : 2.4, z: q.z + (q.k === 'tiro' ? BOCA_TIRO.z + 0.6 : 0), r: c[0] * 3 * k, g: c[1] * 3 * k, b: c[2] * 3 * k, radio: 9 }; });
	}
	hud(p: Partida, yo: { x: number; z: number; clavos: number; derribo: number; fuera: boolean }): HudJuego | null {
		if (!p.juegos.length || yo.derribo > 0 || yo.fuera || (p.fase !== 'pelea' && p.fase !== 'prepara')) return null; const q = juegoCerca(p, yo); if (!q) return null; const f = q.t + q.enfria;
		return { nombre: JUEGOS[q.k].nombre, que: JUEGOS[q.k].que, precio: PRENDER.precio, falta: Math.ceil(f / TICS), k: q.t > 0 ? 1 - q.t / PRENDER.dura : q.enfria / PRENDER.vuelve, va: q.t > 0, alcanza: yo.clavos >= PRENDER.precio };
	}
}
