// Fotos del Cafetal: el mapa, los muertos del monte, el Reflector y La Tulivieja. Salen en /tmp/fotos.
import { mkdirSync } from 'node:fs';
import { abrir } from './mesa';
import { sacarMuerto } from '../src/nucleo/muertos';
import type { ClaseMuerto } from '../src/nucleo/datos';
const cual = process.argv[2] ?? 'mapa', m = await abrir(900, 506), j = m.j, D = '/tmp/fotos'; mkdirSync(D, { recursive: true });
j.ajustes.prueba = true; j.ajustes.calidad = 'alta'; j.ajustes.companeros = 0; j.ajustes.oficio = 'electricista'; j.ajustes.guia = false; j.elegir({ mapa: 'cafetal' }); await m.pasar(1.2);
const en = (x: number, z: number, g: number, a = -0.1) => { j.yo.x = x; j.yo.z = z; j.controles.giro = g; j.controles.alza = a; }, foto = (n: string) => m.foto(`${D}/caf-${n}.png`);
const pone = (l: [number, number, ClaseMuerto][]) => l.map(([x, z, c]) => { const q = sacarMuerto(j.p, c, 0, x, z); q.sale = 0; return q; });
const pelea = () => { const p = j.p; p.fase = 'pelea'; p.cola = [{ clase: 'tieso', puerta: 0 }]; p.sale = 1e9; p.muertos = []; };
if (cual === 'mapa') { await foto('menu'); j.jugar(3); await m.pasar(0.3); for (const [n, x, z, g, a] of [['norte', 0, 8, 0, 0], ['sur', 2, 6, Math.PI, 0.02], ['este', -4, 5, -1.57, 0], ['oeste', 5, 6, 1.4, 0.05], ['matas', 9, 11, -0.6, -0.05], ['maquina', -8, 10, 2.2, 0]] as const) { en(x, z, g, a); await m.pasar(0.5); await foto(n); } }
if (cual === 'muertos') {
	j.jugar(3); await m.pasar(0.3); pelea(); en(0, 5, 0, -0.08); pone([[-2.6, -1.5, 'matojo'], [1.6, -3, 'toldero'], [0.6, -4, 'tieso'], [3, -3.6, 'tieso'], [-0.9, 0, 'tieso']]); for (const z of j.p.muertos) z.dolio = z.clase === 'matojo' ? j.p.t : -999; await m.pasar(0.25); await foto('cerca');
	pelea(); en(9, 11, 0, -0.08); const [q] = pone([[9.8, 4.4, 'matojo']]); q.dolio = -999; await m.pasar(0.5); await foto('oculto'); console.log('oculto', q.oculto);
	j.yo.clavos = 999; j.obrar(4); await m.pasar(0.2); await foto('plano'); m.clic(0); await m.pasar(0.2); m.clic(0, false); j.obrar(0); await m.pasar(0.4); await foto('reflector'); console.log('obras', j.p.obras.length, 'oculto', q.oculto);
}
if (cual === 'tuli') {
	j.jugar(3); await m.pasar(0.3); pelea(); en(3, 12, 0, -0.02); const [z] = pone([[3, 5, 'tuli']]); z.giro = Math.PI; z.descansa = 999; await m.pasar(0.4); await foto('tuli');
	for (const [n, plan, t] of [['zarpazo', 1, 0.5], ['brinco', 2, 0.72], ['cae', 2, 0.32], ['llora', 3, 0.5], ['llanto', 3, 0.28], ['llama', 4, 0.6]] as const) { if (n !== 'cae' && n !== 'llanto') { j.yo.vida = 200; j.yo.derribo = 0; en(3, 12, 0, -0.02); z.x = 3; z.z = 5; z.plan = plan; z.pt = 0; } await m.pasar(t); await foto(n); if (n === 'cae' || n === 'llanto' || n === 'zarpazo') { z.plan = 0; z.descansa = 999; j.p.avisos = []; await m.pasar(0.3); } }
}
console.log('errores', m.errores.length, m.errores.slice(0, 2)); process.exit(0);
