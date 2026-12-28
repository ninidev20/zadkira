// Junta los cuadros de la plaza por textura: un solo viaje a la tarjeta y una orden de dibujo por cada una.
import type { NombreTextura } from './pixeles';

type V3 = readonly [number, number, number];
/** 28 bytes por vértice: x y z, u v, normal, y color con lo que alumbra. */
export const ANCHO = 28;
export class Tablero {
	private grupos = new Map<NombreTextura, number[]>();
	/** Cuatro esquinas en orden, con sus u v. */
	cuadro(t: NombreTextura, p: V3[], uv: [number, number][], c = 0xffffff, sombra: [number, number] = [1, 1]) {
		let l = this.grupos.get(t); if (!l) this.grupos.set(t, (l = []));
		const a = p[0], b = p[1], d = p[3], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
		const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], m = Math.hypot(n[0], n[1], n[2]) || 1;
		p.forEach((q, i) => { const k = sombra[i < 2 ? 0 : 1]; l!.push(q[0], q[1], q[2], uv[i][0], uv[i][1], n[0] / m, n[1] / m, n[2] / m, ((c >> 16) & 255) * k, ((c >> 8) & 255) * k, (c & 255) * k); });
	}
	/** Pared parada que va de `a` a `b` (vista con `a` a la izquierda). `r` es el pedazo de textura, o cuántos metros mide un dibujo. */
	pared(t: NombreTextura, ax: number, az: number, bx: number, bz: number, y0: number, y1: number, r: [number, number, number, number] | number, c = 0xffffff, pie = 0.72) {
		const l = Math.hypot(bx - ax, bz - az), [u0, v0, u1, v1] = typeof r === 'number' ? [0, y0 / r, l / r, y1 / r] : r;
		this.cuadro(t, [[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], c, [y0 < 0.2 ? pie : 1, 1]);
	}
	/** Piso o tapa horizontal, con el dibujo pegado al mundo. */
	piso(t: NombreTextura, x0: number, z0: number, x1: number, z1: number, y: number, r: number, c = 0xffffff) { this.cuadro(t, [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], [[x0 / r, -z1 / r], [x1 / r, -z1 / r], [x1 / r, -z0 / r], [x0 / r, -z0 / r]], c); }
	/** Caja entera con la misma textura. */
	caja(t: NombreTextura, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, r: number, c = 0xffffff, tapa: NombreTextura = t) {
		this.pared(t, x0, z1, x1, z1, y0, y1, r, c); this.pared(t, x1, z0, x0, z0, y0, y1, r, c); this.pared(t, x1, z1, x1, z0, y0, y1, r, c); this.pared(t, x0, z0, x0, z1, y0, y1, r, c);
		this.piso(tapa, x0, z0, x1, z1, y1, r, c);
	}
	armar(): { d: ArrayBuffer; i: Uint16Array; tramos: { tex: NombreTextura; de: number; n: number }[] } {
		let n = 0; for (const l of this.grupos.values()) n += l.length / 11;
		const d = new ArrayBuffer(n * ANCHO), f = new Float32Array(d), b = new Int8Array(d), u = new Uint8Array(d), i = new Uint16Array((n / 4) * 6), tramos: { tex: NombreTextura; de: number; n: number }[] = [];
		let k = 0, q = 0;
		for (const [tex, l] of this.grupos) {
			const de = q;
			for (let a = 0; a < l.length; a += 11, k++) { f.set(l.slice(a, a + 5), k * 7); for (let c = 0; c < 3; c++) { b[k * ANCHO + 20 + c] = Math.round(l[a + 5 + c] * 127); u[k * ANCHO + 24 + c] = Math.min(255, Math.round(l[a + 8 + c])); } u[k * ANCHO + 27] = 255; if (k % 4 === 3) { const o = k - 3; i.set([o, o + 1, o + 2, o, o + 2, o + 3], q); q += 6; } }
			tramos.push({ tex, de, n: q - de });
		}
		return { d, i, tramos };
	}
}
