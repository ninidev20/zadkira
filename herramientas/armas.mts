// Hoja de contactos: cada arma de frente, en reposo, pegando y con sus dos poderes.
// Uso: bun run armas <arma> [arma...]
import { mkdirSync } from 'node:fs';
import { abrir } from './mesa';
import { ARMAS, type ClaveArma } from '../src/nucleo/armas';
const m = await abrir(300, 340), j = m.j, D = '/tmp/armas'; mkdirSync(D, { recursive: true });
j.ajustes.prueba = true; j.ajustes.calidad = 'alta'; j.ajustes.companeros = 0;
for (const k of process.argv.slice(2) as ClaveArma[]) {
	const o = ARMAS[k].oficio; j.ajustes.oficio = o; j.mio.lleva[o] = k; j.jugar(3); await m.pasar(0.3); const y = j.yo; y.x = 4; y.z = 8;
	j.camara = () => { Object.assign(j.cam, { x: y.x - 1.5, y: 1.5, z: y.z - 2.5, giro: Math.PI + 0.54, alza: -0.12, ladeo: 0, fov: 0.95 }); j.controles.giro = 0; };
	await m.pasar(0.4); await m.foto(`${D}/${k}-0.png`);
	const g = ARMAS[k] as any, pega = g.golpes ? g.golpes.map((x: any) => x.pega / 60) : [0.05, 0.05, 0.05], dura = g.golpes ? g.golpes.map((x: any) => x.dura / 60) : g.lanza ? [g.lanza.dura / 60, 0.4, 0.4] : [0.3, 0.3, 0.3];
	m.clic(0); await m.pasar(pega[0] * 0.6); await m.foto(`${D}/${k}-1.png`); await m.pasar(pega[0] * 0.6); await m.foto(`${D}/${k}-2.png`);
	await m.pasar(Math.max(0.02, dura[0] + dura[1] - pega[0] * 1.2 + pega[2] * 0.75)); await m.foto(`${D}/${k}-3.png`); m.clic(0, false); await m.pasar(0.8);
	m.clic(2); await m.pasar(0.14); await m.foto(`${D}/${k}-4.png`); m.clic(2, false); await m.pasar(0.9); m.tecla('KeyQ'); await m.pasar(0.2); m.tecla('KeyQ', false); await m.foto(`${D}/${k}-5.png`);
}
console.log('errores', m.errores.length, m.errores.slice(0, 3)); process.exit(0);
