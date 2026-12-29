// Fotos de lo que se enseña de cerca: la ropa de frente y de espaldas, los muertos del cuaderno y el final. Salen en /tmp/fotos.
import { mkdirSync } from 'node:fs';
import { abrir } from './mesa';
import { GENEROS, LISTA_MUERTOS, LISTA_OFICIOS } from '../src/nucleo/datos';
import { LISTA_ESPALDAS, LISTA_TRAJES } from '../src/nucleo/ropa';
const m = await abrir(300, 340), j = m.j, D = '/tmp/fotos', que = process.argv[2] ?? 'todo'; mkdirSync(D, { recursive: true }); j.ajustes.calidad = 'alta'; await m.pasar(0.2); j.enmarcar(0, 0, 1, 1);
// Las doce figuras sin ropa de logros: `cuerpos [clase]`.
if (que === 'cuerpos') { for (const o of LISTA_OFICIOS) if (!process.argv[3] || process.argv[3] === o) for (const g of GENEROS) for (const atras of [false, true]) { j.ajustes.oficio = o; j.mostrar('ropa', { atras }); for (const q of j.p.jugadores) if (q.oficio === o) q.equipo = { ...q.equipo, ropa: { traje: '', espalda: '', cuerpo: g } }; await m.pasar(0.7, undefined, 20); await m.foto(`${D}/cuerpo-${o}-${g}-${atras ? 'b' : 'a'}.png`); } process.exit(0); }
if (que !== 'muertos') for (let i = 0; i < 11; i++) for (const atras of [false, true]) {
	const o = LISTA_OFICIOS[i % 6]; j.ajustes.oficio = o; j.mostrar('ropa', { atras }); for (const q of j.p.jugadores) if (q.oficio === o) q.equipo = { ...q.equipo, ropa: { traje: LISTA_TRAJES[i], espalda: LISTA_ESPALDAS[i % 6] } };
	await m.pasar(0.7, undefined, 20); await m.foto(`${D}/ropa-${String(i).padStart(2, '0')}-${atras ? 'b' : 'a'}.png`);
}
if (que !== 'ropa') { for (const [i, c] of LISTA_MUERTOS.entries()) { j.mostrar(c, { sombra: i === 6 }); await m.pasar(0.7, undefined, 20); await m.foto(`${D}/muerto-${String(i).padStart(2, '0')}.png`); } j.mostrar('final'); await m.pasar(6, undefined, 20); await m.foto(`${D}/muerto-99.png`); }
process.exit(0);
