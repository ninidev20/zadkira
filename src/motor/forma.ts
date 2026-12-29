// Moldea piezas 3D con código: cajas de canto redondo, tornos y esferas. Cada vértice lleva color, o el
// número de un color de la paleta del personaje, y el hueso que lo mueve.
import { giroXYZ, por, type M4 } from './mates';

/** Colores de 1 a 7: los pone la paleta de quien la lleva. */
export type Color = number | { p: number; k?: number };
export const P = (p: number, k = 1): Color => ({ p, k });

export class Forma {
	/** x y z, nx ny nz, r g b, paleta, hueso, brillo. */
	v: number[] = [];
	i: number[] = [];
	private m: M4[] = [];
	hueso = 0;
	brillo = 0;

	en(x: number, y: number, z: number, rx: number, ry: number, rz: number, f: () => void) {
		const a = giroXYZ(x, y, z, rx, ry, rz), b = this.m[this.m.length - 1];
		this.m.push(b ? por(b, a) : a);
		f();
		this.m.pop();
	}
	con(hueso: number, f: () => void) { const a = this.hueso; this.hueso = hueso; f(); this.hueso = a; }
	luce(b: number, f: () => void) { const a = this.brillo; this.brillo = b; f(); this.brillo = a; }

	vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, c: Color): number {
		const m = this.m[this.m.length - 1];
		if (m) {
			[x, y, z, nx, ny, nz] = [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14], m[0] * nx + m[4] * ny + m[8] * nz, m[1] * nx + m[5] * ny + m[9] * nz, m[2] * nx + m[6] * ny + m[10] * nz];
		}
		const l = Math.hypot(nx, ny, nz) || 1;
		if (typeof c === 'number') this.v.push(x, y, z, nx / l, ny / l, nz / l, ((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255, 0, this.hueso, this.brillo);
		else this.v.push(x, y, z, nx / l, ny / l, nz / l, c.k ?? 1, c.k ?? 1, c.k ?? 1, c.p, this.hueso, this.brillo);
		return this.v.length / 12 - 1;
	}

	/** Caja de cantos vivos: la cuarta parte de triángulos, para barrotes, listones y banderas. */
	tabla(x: number, y: number, z: number, w: number, h: number, d: number, c: Color, afina = 1) {
		for (const [n, u, v] of [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]]]) {
			const i = this.v.length / 12;
			for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const px = n[0] + u[0] * a + v[0] * b, py = n[1] + u[1] * a + v[1] * b, pz = n[2] + u[2] * a + v[2] * b; this.vert(x + (px * w * (py > 0 ? afina : 1)) / 2, y + (py * h) / 2, z + (pz * d) / 2, n[0], n[1], n[2], c); }
			this.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
		}
	}
	/** Bombillo de lejos: seis vértices. */
	foco(x: number, y: number, z: number, r: number, c: Color) {
		const i = this.v.length / 12; for (const [a, b, d] of [[1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1], [0, 1, 0], [0, -1, 0]]) this.vert(x + a * r, y + b * r * 1.15, z + d * r, a, b, d, c);
		for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; this.i.push(i + n, i + k, i + 4, i + k, i + n, i + 5); }
	}
	/** Alambre a lo largo de Z, de tres caras: seis vértices. */
	hilo(z0: number, z1: number, r: number, c: Color) {
		const i = this.v.length / 12; for (const z of [z0, z1]) for (let k = 0; k < 3; k++) { const a = k * 2.0944 + 0.5; this.vert(Math.cos(a) * r, Math.sin(a) * r, z, Math.cos(a), Math.sin(a), 0, c); }
		for (let k = 0; k < 3; k++) { const n = (k + 1) % 3; this.i.push(i + k, i + n, i + n + 3, i + k, i + n + 3, i + k + 3); }
	}
	/** Hoja plana de dos caras, con la punta más angosta: ocho vértices. */
	hoja(x: number, y: number, z: number, w: number, d: number, c: Color, punta = 0.35) {
		for (const s of [1, -1]) { const i = this.v.length / 12; for (const [a, b] of [[-1, -1], [-1, 1], [1, 1], [1, -1]]) this.vert(x + (a * w) / 2, y, z + (b * d * (a > 0 ? punta : 1)) / 2, 0, s, 0, c); this.i.push(i, i + 1, i + 2, i, i + 2, i + 3); }
	}
	/** Caja con cantos redondeados. `afina` encoge la tapa de arriba en x y z; `corre` la desplaza en z. */
	caja(x: number, y: number, z: number, w: number, h: number, d: number, c: Color, bisel = 0.02, afina: [number, number] = [1, 1], corre = 0) {
		const b = Math.min(bisel, w * 0.49, h * 0.49, d * 0.49), id: number[][][] = [];
		// Ocho esquinas con tres vértices cada una, uno por cara.
		for (let k = 0; k < 8; k++) {
			const sx = k & 1 ? 1 : -1, sy = k & 2 ? 1 : -1, sz = k & 4 ? 1 : -1, t = sy > 0 ? 1 : 0;
			const px = sx * (w / 2) * (t ? afina[0] : 1), pz = sz * (d / 2) * (t ? afina[1] : 1) + (t ? corre : 0), py = sy * (h / 2);
			id.push([
				[this.vert(x + px, y + py - sy * b, z + pz - sz * b, sx, 0, 0, c)],
				[this.vert(x + px - sx * b, y + py, z + pz - sz * b, 0, sy, 0, c)],
				[this.vert(x + px - sx * b, y + py - sy * b, z + pz, 0, 0, sz, c)]
			]);
		}
		const e = (k: number, a: number) => id[k][a][0];
		const q = (a: number, b: number, c: number, d: number) => this.i.push(a, b, c, a, c, d);
		// Caras.
		q(e(1, 0), e(3, 0), e(7, 0), e(5, 0)); q(e(0, 0), e(4, 0), e(6, 0), e(2, 0));
		q(e(2, 1), e(6, 1), e(7, 1), e(3, 1)); q(e(0, 1), e(1, 1), e(5, 1), e(4, 1));
		q(e(4, 2), e(5, 2), e(7, 2), e(6, 2)); q(e(0, 2), e(2, 2), e(3, 2), e(1, 2));
		// Cantos.
		for (const [a, b2, u, v] of [[0, 1, 1, 2], [2, 3, 2, 1], [4, 5, 2, 1], [6, 7, 1, 2], [0, 2, 2, 0], [1, 3, 0, 2], [4, 6, 0, 2], [5, 7, 2, 0], [0, 4, 0, 1], [1, 5, 1, 0], [2, 6, 1, 0], [3, 7, 0, 1]]) q(e(a, u), e(b2, u), e(b2, v), e(a, v));
		for (let k = 0; k < 8; k++) { const par = ((k & 1) + ((k >> 1) & 1) + (k >> 2)) & 1; this.i.push(...(par ? [e(k, 0), e(k, 1), e(k, 2)] : [e(k, 0), e(k, 2), e(k, 1)])); }
	}

	/** Gira un perfil [radio, altura] alrededor del eje Y. `liso` une las normales entre tramos. */
	torno(perfil: [number, number][], c: Color | Color[], lados = 12, liso = false, ax = 1, az = 1) {
		for (let s = 0; s < perfil.length - 1; s++) {
			const [r0, y0] = perfil[s], [r1, y1] = perfil[s + 1], col = Array.isArray(c) ? c[Math.min(s, c.length - 1)] : c;
			const nr = (a: number) => { if (!liso) return [y1 - y0, r0 - r1]; const p = perfil[Math.max(0, a - 1)], q = perfil[Math.min(perfil.length - 1, a + 1)]; return [q[1] - p[1], p[0] - q[0]]; };
			const n0 = nr(s), n1 = nr(s + 1), base = this.v.length / 12;
			for (let k = 0; k <= lados; k++) {
				const f = (k / lados) * Math.PI * 2, x = Math.cos(f), z = Math.sin(f);
				this.vert(x * r0 * ax, y0, z * r0 * az, x * n0[0] / ax, n0[1], z * n0[0] / az, col);
				this.vert(x * r1 * ax, y1, z * r1 * az, x * n1[0] / ax, n1[1], z * n1[0] / az, col);
			}
			for (let k = 0; k < lados; k++) { const a = base + k * 2; this.i.push(a, a + 1, a + 3, a, a + 3, a + 2); }
		}
	}
	/** Cilindro a lo largo de Z, de z0 a z1, con cantos matados. */
	tubo(x: number, y: number, z0: number, z1: number, r: number, c: Color, lados = 12, r1 = r, hueco = 0, tapa: Color = c) {
		const b = Math.min(0.006, r * 0.2), l = z1 - z0;
		this.en(x, y, z0, Math.PI / 2, 0, 0, () => {
			const p: [number, number][] = [[hueco, 0], [r - b, 0], [r, b], [r1, l - b], [r1 - b, l], [hueco, l]];
			if (hueco) p.push([hueco, l - Math.min(l, 0.08)], [0, l - Math.min(l, 0.08)]);
			this.torno(p, hueco ? [c, c, c, c, c, tapa, tapa] : [c, c, c, c, c], lados);
		});
	}
	bola(x: number, y: number, z: number, r: number, c: Color, ay = 1, az = 1, lados = 12, desde = -1, hasta = 1) {
		const n = Math.max(3, Math.round(lados * 0.6)), p: [number, number][] = [];
		for (let k = 0; k <= n; k++) { const f = Math.asin(desde) + ((Math.asin(hasta) - Math.asin(desde)) * k) / n; p.push([Math.cos(f) * r, Math.sin(f) * r * ay]); }
		this.en(x, y, z, 0, 0, 0, () => this.torno(p, c, lados, true, 1, az));
	}
}
