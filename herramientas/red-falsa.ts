// Dos navegadores de verdad (la misma Linea del juego) contra una sala, con una red mala de mentira.
// Uso: bun herramientas/red-falsa.ts [ida en ms] [tembleque en ms] [segundos]
import { equipoSano } from '../src/nucleo/armas';
import { Bot, MANOS } from '../src/nucleo/bot';
import { Mundo, plaza } from '../src/nucleo/mundo';
import { crearPartida, meter, type Jugador, type Partida } from '../src/nucleo/partida';
import type { DeAlla, DeAqui } from '../src/red/cable';
import { Linea } from '../src/red/linea';
import { Sala, type Cuerda } from '../servidor/sala';
const [ida = 60, tiembla = 15, seg = 25] = process.argv.slice(2).map(Number), sala = new Sala('zzzzzz', false), mundo = new Mundo(plaza());
/** Un socket que entrega en orden, pero tarde y disparejo, como TCP. */
class Falso { onopen?: () => void; onmessage?: (m: { data: unknown }) => void; onclose?: () => void; readyState = 0; binaryType = ''; private puesto: ReturnType<Sala['entra']> = null; private a = 0; private b = 0; private c: Cuerda;
	constructor() { this.c = { manda: (d) => this.tarda('a', () => this.onmessage?.({ data: typeof d === 'string' ? d : d.slice().buffer })), cierra: () => this.onclose?.() }; setTimeout(() => { this.readyState = 1; this.onopen?.(); }, ida); }
	private tarda(q: 'a' | 'b', f: () => void) { const t = performance.now(); this[q] = Math.max(this[q], t + ida + Math.random() * tiembla * (Math.random() < 0.05 ? 5 : 1)); setTimeout(f, this[q] - t); }
	send(d: string | Uint8Array) { const x = typeof d === 'string' ? d : d.slice(); this.tarda('b', () => { if (typeof x === 'string' && !this.puesto) this.puesto = sala.entra(this.c, JSON.parse(x) as DeAqui & { q: 'hola' }, Date.now()); else if (this.puesto) sala.recibe(this.puesto, x, Date.now()); }); }
	close() { if (this.puesto) sala.sale(this.puesto, this.c); this.readyState = 3; } }
(globalThis as Record<string, unknown>).WebSocket = Falso;
interface Cliente { l: Linea; p: Partida | null; yo: Jugador | null; bot: Bot | null; desvios: number[]; saltos: number; ev: Map<string, number>; min: number }
const nuevo = (n: string, o: 'herrera' | 'electricista' | 'curandera', arma = '') => { const c: Cliente = { l: null as never, p: null, yo: null, bot: null, desvios: [], saltos: 0, ev: new Map(), min: 99 }; c.l = new Linea('x', { nombre: n, oficio: o, equipo: equipoSano(o, { arma, nivel: 5, mods: ['eco', 'racimo', 'rebote', 'brasa', 'miel'] }), llave: n.padEnd(14, 'x') }, { sala() {}, cambia() {}, sena() {}, no: console.error, cae() {}, empieza(m: DeAlla & { q: 'empieza' }) { const p = crearPartida(mundo, m.semilla); for (const g of m.gente) { const j = meter(p, g.nombre, g.oficio, g.bot, g.equipo); j.id = g.id; if (g.id === m.yo) c.yo = j; } c.p = p; c.bot = new Bot(m.yo, MANOS.normal, 4); } }); return c; };
const a = nuevo('Ana', 'herrera', process.argv[5]), b = nuevo('Beto', (process.argv[6] as 'electricista') ?? 'electricista', process.argv[7]);
setInterval(() => sala.paso(Date.now()), 1000 / 60); await Bun.sleep(ida * 4 + 200); for (const c of [a, b]) c.l.di({ q: 'empezar' }); await Bun.sleep(ida * 4 + 200); sala.p!.reloj = 60; sala.p!.oleada = 3;
const pos = new Map<string, [number, number]>(); let debe = 0, ya = performance.now(); const t0 = ya;
while (performance.now() - t0 < seg * 1000) {
	const t = performance.now(); debe += ((t - ya) / 1000) * 60; ya = t;
	while (debe >= 1) { debe--; for (const [n, c] of [['a', a], ['b', b]] as const) if (c.p && c.yo) { const e = c.bot!.decidir(c.p); const x = c.yo.x + c.l.desvio.x, z = c.yo.z + c.l.desvio.z; for (const q of c.l.tic(c.p, c.yo, e)) c.ev.set(q.q, (c.ev.get(q.q) ?? 0) + 1); c.desvios.push(Math.hypot(c.l.desvio.x, c.l.desvio.z)); if (Math.hypot(c.yo.x + c.l.desvio.x - x, c.yo.z + c.l.desvio.z - z) > 0.45) c.saltos++; for (const m of c.p.muertos) { const k = n + m.id, v = pos.get(k); if (v && Math.hypot(v[0] - m.x, v[1] - m.z) > 0.6) c.saltos++; pos.set(k, [m.x, m.z]); } } }
	await Bun.sleep(4);
}
const p = sala.p!;
for (const [n, c] of [['Ana', a], ['Beto', b]] as const) { const d = [...c.desvios].sort((x, y) => x - y), s = p?.jugadores.find((j) => j.nombre === n); console.log(n, `desvío medio ${(d.reduce((x, y) => x + y, 0) / d.length * 100).toFixed(1)} cm, p95 ${(d[Math.floor(d.length * 0.95)] * 100).toFixed(1)} cm, brincos ${c.saltos}, ping ${Math.round(c.l.ping)} ms, ${(c.l.bytes / 1024 / seg).toFixed(1)} KB/s, bajas ${s?.bajas}, distancia al servidor ${s ? Math.hypot(s.x - c.yo!.x, s.z - c.yo!.z).toFixed(2) : '-'} m`, [...c.ev].map(([k, v]) => k + ' ' + v).join(', ')); }
console.log('servidor: fase', p?.fase, 'oleada', p?.oleada, 'farol', Math.round(p?.farol.vida ?? 0)); process.exit(0);
