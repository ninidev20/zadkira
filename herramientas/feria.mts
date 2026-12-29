// Fotos de la Feria: el mapa por los cuatro lados, los juegos prendidos, los muertos nuevos y El Diablico. Salen en /tmp/fotos.
import { mkdirSync } from 'node:fs';
import { abrir } from './mesa';
import { sacarMuerto } from '../src/nucleo/muertos';
import type { ClaseMuerto } from '../src/nucleo/datos';
const cual = process.argv[2] ?? 'mapa', m = await abrir(900, 506), j = m.j, D = '/tmp/fotos'; mkdirSync(D, { recursive: true });
j.ajustes.prueba = true; j.ajustes.calidad = 'alta'; j.ajustes.companeros = 0; j.ajustes.oficio = 'electricista'; j.ajustes.guiada = true; j.elegir({ mapa: 'feria' }); await m.pasar(1.2);
const en = (x: number, z: number, g: number, a = -0.1) => { j.yo.x = x; j.yo.z = z; j.controles.giro = g; j.controles.alza = a; }, foto = (n: string) => m.foto(`${D}/fer-${n}.png`);
const pone = (l: [number, number, ClaseMuerto][]) => l.map(([x, z, c]) => { const q = sacarMuerto(j.p, c, 0, x, z); q.sale = 0; return q; });
// De cerca: la cámara se arrima a quien haga falta.
const cara = async (n: string, x: number, z: number, y = 1.1, d = 3.2) => { const c = j.camara.bind(j); j.camara = () => { Object.assign(j.cam, { x: x + 0.5, y: y + 0.35, z: z + d, giro: 0.12, alza: -0.06, ladeo: 0, fov: 0.95 }); }; await m.pasar(0.05); await foto(n); j.camara = c; };
const pelea = () => { const p = j.p; p.fase = 'pelea'; p.cola = [{ clase: 'tieso', puerta: 0 }]; p.sale = 1e9; p.muertos = []; };
if (cual === 'mapa') { await foto('menu'); j.jugar(3); await m.pasar(3.2); for (const [n, x, z, g, a] of [['norte', 0, 8, 0, 0.06], ['sur', 2, -4, Math.PI, 0.04], ['este', -4, 5, -1.57, 0], ['oeste', 5, 6, 1.4, 0.05], ['tiro', 11.5, -8.5, 0, 0], ['raspao', -9, 7, 2.6, -0.05], ['sillas', -7, -3.5, 0.7, 0.08], ['tagada', 7, 5, -2.3, -0.12]] as const) { en(x, z, g, a); await m.pasar(0.5); await foto(n); } }
if (cual === 'juegos') {
	j.jugar(3); await m.pasar(3.2); pelea(); j.yo.clavos = 999;
	for (const [n, x, z, g, l] of [['sillas', -11.8, -5.6, 0, [[-13, -13.4], [-9.4, -13.6], [-14.6, -10]]], ['tagada', 12.4, 7.4, 3.1, [[12, 12], [13.4, 10.6], [11, 13]]], ['tiro', 11.5, -11.8, 0.4, [[9.4, -10], [13.6, -9], [8, -8.4]]]] as const) { pelea(); en(x, z, g, -0.02); for (const q of pone((l as unknown as [number, number][]).map(([a, b]) => [a, b, 'tieso'] as [number, number, ClaseMuerto]))) { q.vida = q.vidaMax = 900; q.descansa = 99; } await m.pasar(0.3); await foto(`${n}-listo`); j.cargar(); await m.pasar(1.6); await foto(`${n}-va`); console.log(n, j.p.juegos.map((q: { t: number }) => q.t)); }
}
if (cual === 'muertos') {
	j.jugar(3); await m.pasar(3.2); pelea(); en(0, 5, 0, -0.02); pone([[-2.2, -1.8, 'globero'], [1.2, -1.6, 'tamborero'], [0.2, -4.4, 'tieso'], [2.8, -3.4, 'apurao'], [-0.7, -3, 'tieso']]); await m.pasar(0.35); await foto('muertos'); await m.pasar(0.4); await foto('muertos2'); { const [g, t] = j.p.muertos; await cara('globero-cara', g.x, g.z, 2.6, 4.4); await cara('tamborero-cara', t.x, t.z, 1, 2.8); }
	pelea(); en(0, 9, 0, 0); const [q] = pone([[0.6, 4.6, 'globero']]); q.vida = q.vidaMax = 900; await m.pasar(0.5); await foto('globero'); q.globos = 1; await m.pasar(0.1); await foto('uno'); q.globos = 0; q.aturde = 50; await m.pasar(0.35); await foto('cayo');
	pelea(); en(0, 9, 0, 0); const [t] = pone([[0.5, 4.8, 'tamborero']]); t.vida = 900; t.aturde = 0; await m.pasar(0.2); await foto('tamborero');
}
if (cual === 'diablico') {
	j.jugar(3); await m.pasar(3.2); pelea(); en(3, 12, 0, -0.02); const [z] = pone([[3, 5.4, 'diablico']]); z.giro = Math.PI; z.descansa = 999; await m.pasar(0.4); await foto('diablico'); await cara('diablico-cara', z.x, z.z, 2.2, 4.4);
	for (const [n, plan, t] of [['vejigazo', 1, 0.5], ['enrosca', 2, 0.8], ['pirueta', 2, 0.3], ['llueve', 3, 0.75], ['cae', 3, 0.5], ['murga', 4, 0.6]] as const) { if (n !== 'pirueta' && n !== 'cae') { j.yo.vida = 200; j.yo.derribo = 0; en(n === 'enrosca' ? 5.4 : 3, 12, 0, 0); z.x = 3; z.z = 5; z.giro = Math.PI; z.plan = plan; z.pt = 0; j.p.nubes = []; } await m.pasar(t); await foto(n); if (n === 'vejigazo' || n === 'pirueta' || n === 'cae') { z.plan = 0; z.descansa = 999; j.p.avisos = []; await m.pasar(0.3); } }
	z.rendido = 60; await m.pasar(0.4); await foto('rendido');
}
console.log('errores', m.errores.length, m.errores.slice(0, 2)); process.exit(0);
