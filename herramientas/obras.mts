// Fotos de lo que construye cada clase, puesto en la plaza, y del plano al poner y al recoger. Salen en /tmp/fotos.
import { mkdirSync } from 'node:fs';
import { abrir } from './mesa';
import { LISTA_OFICIOS, OBRAS_DE } from '../src/nucleo/datos';
import { sacarMuerto } from '../src/nucleo/muertos';
import { chica, cuadrar, poner } from '../src/nucleo/obras';
const D = '/tmp/fotos', m = await abrir(Number(process.env.W ?? 640), Number(process.env.H ?? 360)), j = m.j; mkdirSync(D, { recursive: true }); Object.assign(j.ajustes, { calidad: 'alta', companeros: 0, guiada: true, modo: 'noche', dureza: 'normal' });
for (const o of LISTA_OFICIOS) {
	if (process.argv[2] && process.argv[2] !== o) continue;
	j.ajustes.oficio = o; j.mapa('plaza'); j.jugar(3); await m.pasar(0.3); const p = j.p, y = j.yo; p.obras = []; y.x = 0.4; y.z = 12.6; y.clavos = 999; j.controles.giro = 0; j.controles.alza = -0.22;
	OBRAS_DE[o].forEach((c, i) => { const [x, z] = cuadrar(c, (i - 1.5) * 2.6 + 0.4, 8.4 - (chica(c) ? 0.4 : 0), 0); p.fase = 'prepara'; y.x = x; y.z = z + 2; if (!poner(p, y, c, x, z, 0)) console.log('no cupo', c); }); y.x = 0.4; y.z = 12.6;
	p.fase = 'pelea'; p.cola = [{ clase: 'tieso', puerta: 0 }]; p.sale = 1e9; for (const x of [-3.5, 0.5, 4]) { const z = sacarMuerto(p, 'tieso', 0, x, 5); z.sale = 0; z.vida = z.vidaMax = 5000; }
	await m.pasar(0.9); await m.foto(`${D}/obra-${o}.png`);
	j.obrar(5); await m.pasar(0.1); await m.foto(`${D}/recoge-${o}.png`);
}
process.exit(0);
