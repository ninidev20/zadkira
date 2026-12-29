// Vistas sueltas de un mapa: MAPA y una lista de cámaras x,y,z,giro,alza. Uso: bun run vista puerto 0,2,9,0,-0.1 ...
import { mkdirSync } from 'node:fs';
import { abrir } from './mesa';
const [mapa, ...cams] = process.argv.slice(2), m = await abrir(+(process.env.W ?? 800), +(process.env.H ?? 450)), j = m.j, D = '/tmp/vista'; mkdirSync(D, { recursive: true });
j.ajustes.calidad = 'alta'; j.ajustes.companeros = 0; j.mapa(mapa); j.jugar(3); await m.pasar(0.3); j.yo.x = 1; j.yo.z = 5;
for (const [i, c] of cams.entries()) { const [x, y, z, giro, alza] = c.split(',').map(Number); j.camara = () => Object.assign(j.cam, { x, y, z, giro, alza, ladeo: 0, fov: 1.05 }); await m.pasar(0.2); await m.foto(`${D}/${mapa}-${i}.png`); }
if (process.env.JEFE) { j.p.oleada = 8; j.p.reloj = 2; j.camara = () => { const z = j.p.muertos.find((q: any) => q.vidaMax > 2000); if (z) { const g = z.giro; Object.assign(j.cam, { x: z.x - Math.sin(g + 0.5) * 6, y: 2.4, z: z.z - Math.cos(g + 0.5) * 6, giro: g + 0.5 + Math.PI, alza: -0.08, ladeo: 0, fov: 0.95 }); } }; for (let i = 0; i < +process.env.JEFE; i++) { await m.pasar(i ? 0.6 : 3.2, () => { j.yo.vida = 150; j.p.farol.vida = 700; }); await m.foto(`${D}/${mapa}-jefe${i}.png`); } }
console.log('errores', m.errores.length, m.errores.slice(0, 2)); process.exit(0);
