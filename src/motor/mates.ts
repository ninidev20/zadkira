// Matrices de 4 × 4 por columnas, como las pide WebGL.
export type M4 = Float32Array | number[];
export const uno = (): Float32Array => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

export function por(a: M4, b: M4, r: Float32Array = new Float32Array(16)): Float32Array {
	const t = r === a || r === b ? new Float32Array(16) : r;
	for (let c = 0; c < 4; c++) for (let f = 0; f < 4; f++) t[c * 4 + f] = a[f] * b[c * 4] + a[4 + f] * b[c * 4 + 1] + a[8 + f] * b[c * 4 + 2] + a[12 + f] * b[c * 4 + 3];
	if (t !== r) r.set(t);
	return r;
}
/** Mueve y gira: primero Z, luego X y al final Y (como una cabeza: giro, alza, ladeo). */
export function giroXYZ(x: number, y: number, z: number, rx: number, ry: number, rz: number, r: Float32Array = new Float32Array(16)): Float32Array {
	const a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rz), f = Math.sin(rz);
	r[0] = c * e + d * b * f; r[1] = a * f; r[2] = -d * e + c * b * f; r[3] = 0;
	r[4] = -c * f + d * b * e; r[5] = a * e; r[6] = d * f + c * b * e; r[7] = 0;
	r[8] = d * a; r[9] = -b; r[10] = c * a; r[11] = 0;
	r[12] = x; r[13] = y; r[14] = z; r[15] = 1;
	return r;
}
export function escala(m: Float32Array, k: number, ky = k, kz = k): Float32Array {
	for (let i = 0; i < 3; i++) { m[i] *= k; m[4 + i] *= ky; m[8 + i] *= kz; }
	return m;
}
export function lente(fovY: number, aspecto: number, cerca: number, lejos: number, r: Float32Array = new Float32Array(16)): Float32Array {
	const f = 1 / Math.tan(fovY / 2);
	r.fill(0);
	r[0] = f / aspecto; r[5] = f; r[10] = (lejos + cerca) / (cerca - lejos); r[11] = -1; r[14] = (2 * lejos * cerca) / (cerca - lejos);
	return r;
}
/** Vista de una cámara en (x, y, z) con giro, alza y ladeo. */
export function vista(x: number, y: number, z: number, giro: number, alza: number, ladeo: number): Float32Array {
	return inversa(giroXYZ(x, y, z, alza, giro, ladeo));
}
/** Inversa de una matriz que solo gira y mueve. */
export function inversa(m: M4): Float32Array {
	const [a, b, c, , d, e, f, , g, h, i, , x, y, z] = m;
	return new Float32Array([a, d, g, 0, b, e, h, 0, c, f, i, 0, -(a * x + b * y + c * z), -(d * x + e * y + f * z), -(g * x + h * y + i * z), 1]);
}
/** Matriz cuyo eje -Y va de `a` hacia `b` y cuyo Z mira lo más posible hacia `frente`: así cuelgan brazos y piernas. */
export function hueso(ax: number, ay: number, az: number, bx: number, by: number, bz: number, fx: number, fy: number, fz: number, r: Float32Array = new Float32Array(16)): Float32Array {
	let yx = ax - bx, yy = ay - by, yz = az - bz;
	let l = Math.hypot(yx, yy, yz) || 1;
	yx /= l; yy /= l; yz /= l;
	let xx = yy * fz - yz * fy, xy = yz * fx - yx * fz, xz = yx * fy - yy * fx;
	l = Math.hypot(xx, xy, xz);
	if (l < 1e-4) { xx = 1; xy = 0; xz = 0; l = 1; }
	xx /= l; xy /= l; xz /= l;
	r.set([xx, xy, xz, 0, yx, yy, yz, 0, xy * yz - xz * yy, xz * yx - xx * yz, xx * yy - xy * yx, 0, ax, ay, az, 1]);
	return r;
}
/** Codo o rodilla: dónde queda la unión de dos huesos de largo l1 y l2 entre a y b, doblando hacia `d`. Devuelve también el alcance real. */
export function doblez(a: number[], b: number[], l1: number, l2: number, d: number[]): [number[], number[]] {
	let x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2];
	let l = Math.hypot(x, y, z) || 1e-6;
	x /= l; y /= l; z /= l;
	l = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(l1 + l2 - 0.002, l));
	const c = (l1 * l1 + l * l - l2 * l2) / (2 * l1 * l), s = Math.sqrt(Math.max(0, 1 - c * c));
	const k = d[0] * x + d[1] * y + d[2] * z;
	let ux = d[0] - x * k, uy = d[1] - y * k, uz = d[2] - z * k;
	const m = Math.hypot(ux, uy, uz) || 1;
	ux /= m; uy /= m; uz /= m;
	return [[a[0] + (x * c + ux * s) * l1, a[1] + (y * c + uy * s) * l1, a[2] + (z * c + uz * s) * l1], [a[0] + x * l, a[1] + y * l, a[2] + z * l]];
}
export const mezclar = (a: number, b: number, t: number) => a + (b - a) * t;
/** Se acerca a la meta igual de suave a cualquier velocidad de cuadros. */
export const hacia = (a: number, b: number, ritmo: number, dt: number) => b + (a - b) * Math.exp(-ritmo * dt);
export const topar = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
/** Diferencia más corta entre dos ángulos. */
export const giroCorto = (a: number) => { a = (a + Math.PI) % (Math.PI * 2); return (a < 0 ? a + Math.PI * 2 : a) - Math.PI; };
