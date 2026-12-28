// Lo que baja quien abre el juego. Falla si pasa de la meta: 300 KB para empezar a jugar.
import { brotliCompressSync, gzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
const d = readFileSync('dist/index.html'), g = gzipSync(d).length, kb = (n: number) => `${(n / 1024).toFixed(1)} KB`;
console.log(`Primera carga: ${kb(g)} con gzip, ${kb(brotliCompressSync(d).length)} con brotli, ${kb(d.length)} sin comprimir`);
if (g > 300 * 1024) { console.error('Pasa de 300 KB'); process.exit(1); }
