// Fotos de lo que hace el Pescador: la Red que cae, los amarrados, la Ola y la atarraya. Salen en /tmp/fotos.
import { mkdirSync } from 'node:fs';
import { abrir } from './mesa';
import { sacarMuerto } from '../src/nucleo/muertos';
const m = await abrir(720, 420), j = m.j, D = '/tmp/fotos'; mkdirSync(D, { recursive: true }); j.ajustes.prueba = true; j.ajustes.calidad = 'alta'; j.ajustes.companeros = 0; j.ajustes.oficio = 'pescador'; await m.pasar(1.2); await m.foto(`${D}/pes-menu.png`);
const arma = async (k: string) => { j.mio.lleva.pescador = k; j.jugar(3); await m.pasar(0.3); const p = j.p, y = j.yo; p.fase = 'pelea'; p.cola = [{ clase: 'tieso', puerta: 0 }]; p.sale = 1e9; y.x = 3; y.z = 14; j.controles.giro = 0; j.controles.alza = -0.16; for (const [x, z, c] of [[1.4, 8, 'tieso'], [3.2, 7.4, 'apurao'], [4.8, 8.2, 'tieso'], [2.4, 6.6, 'lapidao'], [4, 6.4, 'soplon']] as const) { const q = sacarMuerto(p, c, 0, x, z); q.sale = 0; q.vida = q.vidaMax = 900; q.giro = Math.PI; } await m.pasar(0.25); };
await arma('arpon'); m.clic(0); await m.pasar(0.08); await m.foto(`${D}/pes-arpon.png`); m.clic(0, false); await m.pasar(0.5);
m.clic(2); await m.pasar(0.2); await m.foto(`${D}/pes-red.png`); m.clic(2, false); await m.pasar(0.45); await m.foto(`${D}/pes-amarra.png`); await m.pasar(0.8);
m.tecla('KeyQ'); await m.pasar(0.3); m.tecla('KeyQ', false); await m.foto(`${D}/pes-ola.png`); await m.pasar(0.3); await m.foto(`${D}/pes-ola2.png`);
await arma('atarraya'); m.clic(0); await m.pasar(0.4); m.clic(0, false); await m.foto(`${D}/pes-vuela.png`); await m.pasar(0.2); await m.foto(`${D}/pes-cae.png`);
console.log('errores', m.errores.length, m.errores.slice(0, 2)); process.exit(0);
