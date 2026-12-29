// Fotos de la Bombera y el Cocinero: el menú, sus poderes y las dos obras. Salen en /tmp/fotos. Uso: bun run pareja <bombera|cocinero>
import { mkdirSync } from 'node:fs';
import { abrir } from './mesa';
import { sacarMuerto } from '../src/nucleo/muertos';
import type { ClaseMuerto } from '../src/nucleo/datos';
const cual = process.argv[2] ?? 'bombera', m = await abrir(900, 506), j = m.j, D = '/tmp/fotos'; mkdirSync(D, { recursive: true });
const o = cual as 'bombera' | 'cocinero', foto = (n: string) => m.foto(`${D}/${o}-${n}.png`);
j.ajustes.prueba = true; j.ajustes.calidad = 'alta'; j.ajustes.companeros = 0; j.ajustes.guia = false; j.ajustes.oficio = o; await m.pasar(1.4); await foto('menu');
const sale = (arma: string) => { j.mio.lleva[o] = arma; j.jugar(3); };
const pelea = (l: [number, number, ClaseMuerto][]) => { const p = j.p; p.fase = 'pelea'; p.cola = [{ clase: 'tieso', puerta: 0 }]; p.sale = 1e9; p.muertos = []; j.yo.x = 4; j.yo.z = 11; j.yo.vida = 999; j.controles.giro = 0; j.controles.alza = -0.12; return l.map(([x, z, c]) => { const q = sacarMuerto(p, c, 0, 4 + x, 11 + z); q.sale = 0; q.vida = q.vidaMax = 900; return q; }); };
const G: [number, number, ClaseMuerto][] = [[-2.4, -4.5, 'tieso'], [1.8, -5, 'apurao'], [0.2, -6, 'tieso'], [3.4, -6.5, 'lapidao'], [-3.6, -7, 'soplon']];
const armas = o === 'bombera' ? ['manguera', 'extintor'] : ['cuchillos', 'paila'];
for (const a of armas) { sale(a); await m.pasar(0.3); pelea(G); m.clic(0); await m.pasar(a === 'paila' ? 0.45 : a === 'extintor' ? 1.3 : 0.4); await foto(a); if (a === 'paila') { await m.pasar(0.7); await foto('aceite'); } m.clic(0, false); await m.pasar(0.3); }
sale(o === 'bombera' ? 'hacha' : 'sarten'); await m.pasar(0.3); pelea(G); await m.pasar(0.1); await foto('quieta'); m.clic(2); await m.pasar(0.34); m.clic(2, false); await foto('segundo'); await m.pasar(o === 'bombera' ? 0.7 : 1.2); await foto('segundo2');
pelea(G); j.p.nubes = []; m.tecla('KeyQ'); await m.pasar(0.3); m.tecla('KeyQ', false); await m.pasar(o === 'bombera' ? 0.7 : 0.05); await foto('habilidad');
pelea([]); j.yo.clavos = 999; for (const [i, x] of [[5, 0.5], [6, -0.4]]) { j.controles.giro = x; await m.pasar(0.1); j.obrar(i); await m.pasar(0.2); await foto('plano' + i); m.clic(0); await m.pasar(0.15); m.clic(0, false); j.obrar(0); await m.pasar(0.3); } j.controles.giro = 0.05; j.controles.alza = -0.25; await m.pasar(0.8); await foto('obras');
console.log('errores', m.errores.length, m.errores.slice(0, 3)); process.exit(0);
