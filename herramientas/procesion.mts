// Fotos de la Procesión en el juego compilado, y sus pantallas para papel. Uso: tsx herramientas/procesion.mts <ancho> <alto> [mapa] [oleada] [tactil]
import { mkdirSync } from 'node:fs';
import { abrir } from './mesa';
const [w = '960', h = '540', mapa = 'plaza', ol = '2', t = ''] = process.argv.slice(2), m = await abrir(+w, +h, !!t), j = m.j, D = '/tmp/fotos'; mkdirSync(D, { recursive: true });
Object.assign(j.ajustes, { oficio: 'electricista', modo: 'procesion', dureza: 'tranquila', companeros: 1, guiada: true, calidad: 'alta' }); j.elegir({ mapa }); await m.pasar(0.4); j.jugar(5);
const n = `marcha-${mapa}-${w}x${h}-${ol}`, p = j.p, yo = j.yo; if (+ol > 1) { p.oleada = +ol; p.arma = undefined; const { colocar } = await import('../src/nucleo/procesion'); colocar(p); yo.x = p.farol.x * 0.8; yo.z = p.farol.z * 0.8; p.jugadores[1].x = yo.x + 1; p.jugadores[1].z = yo.z; p.mundo.empujar(yo, 0.4, true); }
const mira = (a: { x: number; z: number }, alza = -0.12) => { j.controles.giro = Math.atan2(-(a.x - yo.x), -(a.z - yo.z)); j.controles.alza = alza; };
const { metaDe } = await import('../src/nucleo/procesion');
await m.pasar(1, () => mira(metaDe(p))); mira({ x: p.farol.x, z: p.farol.z }); await m.pasar(0.3); await m.foto(`${D}/${n}-sale.png`);
p.reloj = 2; await m.pasar(9, () => { yo.vida = yo.vidaMax; const dx = p.farol.x - yo.x, dz = p.farol.z - yo.z, d = Math.hypot(dx, dz); if (d > 3.4) { yo.x += dx * 0.02; yo.z += dz * 0.02; } mira({ x: p.farol.x * 0.6 + metaDe(p).x * 0.4, z: p.farol.z * 0.6 + metaDe(p).z * 0.4 }); }); await m.foto(`${D}/${n}-anda.png`);
yo.x = p.farol.x + 0.8; yo.z = p.farol.z; await m.pasar(0.1); j.cargar(); await m.pasar(1.2, () => { yo.vida = yo.vidaMax; mira(metaDe(p)); }); console.log('lleva', p.farol.lleva === yo.id, m.texto().replace(/\s+/g, ' ').slice(0, 260)); await m.foto(`${D}/${n}-lleva.png`); m.clic(0); await m.pasar(0.12); await m.foto(`${D}/${n}-alza.png`); m.clic(0, false);
yo.x = metaDe(p).x; yo.z = metaDe(p).z; await m.pasar(0.1); p.muertos = []; j.cargar(); await m.pasar(6, () => { p.muertos = []; yo.x = metaDe(p).x * 0.8; yo.z = metaDe(p).z * 0.8 + 0.5; mira(metaDe(p), -0.05); }); await m.foto(`${D}/${n}-altar.png`);
console.log(n, p.fase, p.oleada, 'errores', m.errores.length, m.errores.slice(0, 2), m.gl.getError()); process.exit(0);
