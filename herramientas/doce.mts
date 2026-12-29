// Las doce figuras a la distancia a la que se ven jugando, de frente y de espaldas. Salen en /tmp/fotos.
import { mkdirSync } from 'node:fs';
import { abrir } from './mesa';
import { GENEROS, LISTA_OFICIOS } from '../src/nucleo/datos';
const D = '/tmp/fotos', m = await abrir(Number(process.env.W ?? 960), Number(process.env.H ?? 540)), j = m.j; mkdirSync(D, { recursive: true }); Object.assign(j.ajustes, { calidad: 'alta', companeros: 0, guiada: true, modo: 'noche', dureza: 'normal' });
j.ajustes.oficio = 'herrera'; j.mapa('plaza'); j.jugar(3); await m.pasar(0.3);
const p = j.p, y = j.yo, otros = LISTA_OFICIOS.flatMap((o, i) => GENEROS.map((g, k) => { const q = structuredClone({ ...y, id: 50 + i * 2 + k }); return Object.assign(q, { nombre: '', oficio: o, equipo: { ...q.equipo, arma: ({ herrera: 'mazo', electricista: 'clavadora', curandera: 'honda', pescador: 'arpon', bombera: 'hacha', cocinero: 'sarten' } as Record<string, string>)[o], ropa: { traje: '', espalda: '', cuerpo: g } } }); }));
p.obras = []; p.cola = []; p.reloj = 1e9; p.fase = 'prepara'; j.bots.length = 0; p.jugadores.push(...otros); y.x = 0; y.z = 21; j.controles.giro = 0; j.controles.alza = -0.1;
for (const [n, atras, z] of [['frente', false, 15.5], ['espalda', true, 15.5], ['lejos', true, 9]] as const) {
	const pone = () => otros.forEach((q, i) => { const pareja = i >> 1; q.x = (pareja - 2.5) * 1.75 + (i % 2 ? 0.38 : -0.38) + (n === 'lejos' ? 2.2 : 0); q.z = z; q.vx = q.vz = 0; q.giro = atras ? 0.25 : Math.PI + 0.2; q.vida = 100; }); y.x = n === 'lejos' ? -2.4 : 0;
	await m.pasar(1, () => { pone(); y.z = 21; }); await m.foto(`${D}/doce-${n}.png`);
}
process.exit(0);
