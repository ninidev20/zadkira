// Mezcla la música y los sonidos sin parlantes, para medirlos: qué tan fuerte queda cada tema, si satura y si
// se distinguen las voces. Con un segundo argumento guarda un WAV. Uso: bun herramientas/oir.ts [tema] [archivo.wav]
import { notasDe, segundosPaso, TEMAS, type ClaveTema } from '../src/juego/musica';
import { fabricar, SONIDOS } from '../src/juego/sonido';
const FS = 32000, cache = new Map<string, Float32Array>(), onda = (n: string) => cache.get(n) ?? (cache.set(n, fabricar(n)), cache.get(n)!);
export function mezclar(k: ClaveTema, fuerza: number, compases = 8): Float32Array {
	const t = TEMAS[k], s = segundosPaso(t), r = new Float32Array(Math.ceil((compases * t.pasos * s + 0.2) * FS));
	for (let p = 0; p < compases * t.pasos; p++) for (const n of notasDe(t, p, fuerza)) { const d = onda(n.ins), i0 = Math.round(p * s * FS); for (let i = 0; i * n.tono < d.length - 1 && i0 + i < r.length; i++) { const x = i * n.tono, a = Math.floor(x); r[i0 + i] += (d[a] + (d[a + 1] - d[a]) * (x - a)) * n.vol; } }
	return r;
}
export const pico = (d: Float32Array) => d.reduce((a, b) => Math.max(a, Math.abs(b)), 0);
export const medio = (d: Float32Array) => Math.sqrt(d.reduce((a, b) => a + b * b, 0) / d.length);
/** Dónde está el peso del sonido, en hercios. */
export function centro(d: Float32Array): number { let c = 0; for (let i = 1; i < d.length; i++) c += (d[i] - d[i - 1]) ** 2; return (Math.sqrt(c / d.length) / (medio(d) || 1)) * FS / (Math.PI * 2); }
if (import.meta.main) {
	const [k, f] = process.argv.slice(2);
	if (f) { const d = mezclar(k as ClaveTema, 1, 16), p = pico(d), b = Buffer.alloc(44 + d.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + d.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(FS, 24); b.writeUInt32LE(FS * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(d.length * 2, 40); d.forEach((x, i) => b.writeInt16LE(Math.round((x / p) * 30000), 44 + i * 2)); await Bun.write(f, b); }
	for (const t of Object.keys(TEMAS) as ClaveTema[]) console.log(t.padEnd(8), [0.1, 0.35, 0.6, 1].map((q) => { const d = mezclar(t, q); return `${q}: medio ${medio(d).toFixed(3)} pico ${pico(d).toFixed(2)}`; }).join('  '));
	let ms = 0; for (const n of SONIDOS) { const a = performance.now(); fabricar(n); const q = performance.now() - a; ms += q; if (q > 60) console.log(n, 'tarda', q.toFixed(0), 'ms'); } console.log(SONIDOS.length, 'sonidos en', ms.toFixed(0), 'ms');
	for (const n of ['gemido', 'jadeo', 'susurro', 'arrastra', 'rasca', 'burbuja', 'arde', 'latido', 'grillos', 'viento', 'mar', 'mazazo', 'clavo']) { const d = onda(n); console.log(n.padEnd(9), 'medio', medio(d).toFixed(3), 'centro', centro(d).toFixed(0), 'Hz'); }
}
