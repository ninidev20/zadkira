// Por dónde caminan los muertos: un campo de distancias para toda la horda. Cada quien baja la cuesta,
// y así veinte cuestan casi lo mismo que uno.
import { celda, centro, N, type Mundo } from './mundo';

const VECINOS: [number, number, number][] = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.42], [1, -1, 1.42], [-1, 1, 1.42], [-1, -1, 1.42]];
/** Lo que «cuesta» romper una barricada: si rodear es más corto, la rodean. */
export const ROMPER = 11;

export class Campo {
	readonly d = new Float32Array(N * N);
	private cola: number[] = [];
	private enCola = new Uint8Array(N * N);
	/** Calcula la distancia desde cada celda hasta la meta más cercana. */
	llenar(m: Mundo, metas: { x: number; z: number; r?: number }[], obra: Uint8Array) {
		const d = this.d, q = this.cola;
		d.fill(1e6); q.length = 0; this.enCola.fill(0);
		for (const g of metas) {
			const r = Math.ceil(g.r ?? 0);
			for (let i = -r; i <= r; i++) for (let k = -r; k <= r; k++) { const c = celda(g.x + i, g.z + k); if (d[c]) { d[c] = 0; q.push(c); this.enCola[c] = 1; } }
		}
		// Cola simple con arrepentimiento: el mapa es chico y casi todo cuesta igual.
		for (let i = 0; i < q.length; i++) {
			const c = q[i], x = c % N, z = (c / N) | 0, base = d[c];
			this.enCola[c] = 0;
			for (const [a, b, l] of VECINOS) {
				const u = x + a, w = z + b;
				if (u < 0 || w < 0 || u >= N || w >= N) continue;
				const n = w * N + u;
				if (m.tapada[n] || (a && b && (m.tapada[z * N + u] || m.tapada[w * N + x] || obra[z * N + u] || obra[w * N + x]))) continue;
				const v = base + l + (obra[n] ? ROMPER : 0);
				if (v < d[n] - 1e-3) { d[n] = v; if (!this.enCola[n]) { this.enCola[n] = 1; q.push(n); } }
			}
		}
	}
	lejos(x: number, z: number) { return this.d[celda(x, z)]; }
	/** Hacia dónde sigue. Devuelve la celda, o -1 si no hay por dónde. */
	baja(m: Mundo, x: number, z: number, obra: Uint8Array): number {
		const c = celda(x, z), i = c % N, k = (c / N) | 0;
		let mejor = -1, v = this.d[c] >= 1e6 ? 2e6 : this.d[c];
		for (const [a, b] of VECINOS) {
			const u = i + a, w = k + b;
			if (u < 0 || w < 0 || u >= N || w >= N) continue;
			const n = w * N + u;
			if (this.d[n] >= v || (m.tapada[n])) continue;
			if (a && b && (m.tapada[k * N + u] || m.tapada[w * N + i] || obra[k * N + u] || obra[w * N + i])) continue;
			v = this.d[n]; mejor = n;
		}
		return mejor;
	}
}
export { celda, centro };
