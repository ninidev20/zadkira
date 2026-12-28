// Fotos del juego compilado. Las letras no salen (son de la página), pero sí todo lo 3D.
// Con SENA=nubarron juega una campanada de Desvelo con esa seña.
// Uso: bun run fotos <ancho> <alto> <oficio> <segundos> [oleada] [arma] [tactil]
import { mkdirSync } from 'node:fs';
import { abrir } from './mesa';
const [w = '960', h = '540', o = 'herrera', seg = '18', ol = '1', arma = '', t = ''] = process.argv.slice(2), m = await abrir(+w, +h, !!t), j = m.j, D = process.env.FOTOS ?? '/tmp/fotos', n = `${arma || o}-${w}x${h}-${ol}`;
mkdirSync(D, { recursive: true }); j.ajustes.oficio = o; if (process.env.MAPA) j.mapa(process.env.MAPA); j.ajustes.calidad = 'alta'; if (arma) { j.ajustes.prueba = true; j.mio.lleva[o] = arma; j.vestir(); } await m.pasar(1.6); await m.foto(`${D}/${n}-menu.png`);
j.ajustes.companeros = 1; j.jugar(4); await m.pasar(0.5); const yo = j.yo;
j.p.oleada = +ol; yo.clavos = 400;
if (process.env.SENA) { const { desvelar } = await import('../src/nucleo/modos'); j.p.reglas = { modo: 'desvelo', dureza: 'normal' }; while (desvelar(j.p.mundo.datos, j.p.semilla, +ol, ['pala', 'capitan']).sena !== process.env.SENA) j.p.semilla++; j.p.arma = undefined; } m.tecla('Digit1'); await m.pasar(0.15); m.tecla('Digit1', false); await m.pasar(1); await m.foto(`${D}/${n}-obra.png`); j.obrar(1);
j.p.reloj = 2; m.clic(0); let k = 0;
await m.pasar(+seg, (s) => { yo.vida = yo.vidaMax; let q: any, b = 99; for (const z of j.p.muertos) { const d = Math.hypot(z.x - yo.x, z.z - yo.z); if (z.sale <= 0 && d < b) { b = d; q = z; } } if (q) { const g = Math.atan2(-(q.x - yo.x), -(q.z - yo.z)), a = Math.atan2(Math.sin(g - j.controles.giro), Math.cos(g - j.controles.giro)); j.controles.giro += a * 0.15; j.controles.alza += (-0.12 - j.controles.alza) * 0.1; if (b > (o === 'herrera' ? 2 : 9)) m.tecla('KeyW'); else m.tecla('KeyW', false); if (b < 5 && s % 3 < 0.02) { m.tecla('KeyQ'); m.tecla('KeyQ', false); } } if (s > +seg - 4.2 && Math.floor((s - +seg + 4.2) / 0.7) > k) { k++; void m.foto(`${D}/${n}-pelea${k}.png`); } });
console.log(n, 'bajas', yo.bajas, 'fase', j.p.fase, 'errores', m.errores.length, m.gl.getError()); process.exit(0);
