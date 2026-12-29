import { ARMAS, armasDe } from '../src/nucleo/armas';
// Las reglas: lo que tiene que pasar siempre, sin pantalla.
import { describe, expect, test } from 'bun:test';
import { Bot, MANOS } from '../src/nucleo/bot';
import { CLAVOS, FAROL, MUERTOS, OBRAS, OFICIOS, OLEADAS, PREPARA, TICS, TORRETA, TUMBADO, VIVOS, type Oficio, LISTA_OFICIOS, OBRAS_DE } from '../src/nucleo/datos';
import { LISTA_MEJORAS, mejora, sortear } from '../src/nucleo/mejoras';
import { Azar } from '../src/nucleo/azar';
import { Mundo, plaza } from '../src/nucleo/mundo';
import { avanzar, crearPartida, cuadrar, meter, noPone, poner, precio, puertasDe, QUIETO, type Entrada, type Partida } from '../src/nucleo/partida';
const mundo = new Mundo(plaza());
const nueva = (o: Oficio = 'herrera', s = 7) => { const p = crearPartida(mundo, s), j = meter(p, 'Tú', o); return { p, j }; };
const tics = (p: Partida, n: number, e: Partial<Entrada> | ((i: number) => Partial<Entrada>) = {}) => { const id = p.jugadores[0].id; for (let i = 0; i < n; i++) avanzar(p, new Map([[id, { ...QUIETO, ...(typeof e === 'function' ? e(i) : e) }]])); };
const pelea = (p: Partida) => { p.reloj = 1; tics(p, PREPARA.antes + 5); while (!p.muertos.some((z) => z.sale <= 0)) tics(p, 10); };
const plantar = (p: Partida, x: number, z: number) => { const m = p.muertos.find((q) => q.sale <= 0)!; m.x = x; m.z = z; m.vx = m.vz = 0; return m; };

describe('oficios', () => {
	test('la herrera camina, y no atraviesa el farol', () => { const { p, j } = nueva(); const z = j.z; tics(p, 60, { z: -1 }); expect(j.z).toBeLessThan(z - 1); tics(p, 300, { z: -1 }); expect(Math.hypot(j.x, j.z)).toBeGreaterThan(0.8); });
	test('el mazo pega de frente y no por la espalda', () => {
		for (const [lado, pega] of [[-1.4, true], [1.4, false]] as const) { const { p, j } = nueva(); pelea(p); j.x = 6; j.z = 6; p.muertos.length = 1; const m = plantar(p, 6, 6 + lado), v = m.vida; tics(p, 14, { atacar: true, giro: 0 }); expect(m.vida < v).toBe(pega); }
	});
	test('el tercer mazazo es el que más duele', () => { const { p, j } = nueva(); pelea(p); p.muertos.length = 1; j.x = 6; j.z = 6; const g: number[] = []; let m = plantar(p, 6, 4.6); m.vida = m.vidaMax = 9999; let v = m.vida; tics(p, 90, () => { m.x = 6; m.z = 4.6; m.ataca = 0; if (m.vida < v) { g.push(v - m.vida); v = m.vida; } return { atacar: true }; }); expect(g.length).toBeGreaterThanOrEqual(3); expect(g[2]).toBeGreaterThan(g[0] * 1.5); });
	test('la clavadora gasta, se vacía y se recarga sola', () => { const { p, j } = nueva('electricista'); const n = j.balas; tics(p, 60, { atacar: true }); expect(j.balas).toBeLessThan(n); tics(p, 400, { atacar: true }); expect(j.balas).toBeGreaterThan(0); });
	test('a la cabeza duele más', () => { const d = (alza: number) => { const { p, j } = nueva('electricista'); pelea(p); p.muertos.length = 1; j.x = 6; j.z = 6; const m = plantar(p, 6, 1); m.vida = 9999; tics(p, 2, { atacar: true, alza }); return 9999 - m.vida; }; expect(d(0.075)).toBeGreaterThan(d(-0.05) * 1.4); });
	test('esquivar te salva del golpe', () => { const { p, j } = nueva(); tics(p, 2, { esquivar: true, x: 1 }); expect(j.esquive).toBeGreaterThan(0); expect(j.cargas).toBe(1); });
});
describe('obras', () => {
	test('cobran, estorban y tienen tope', () => {
		const { p, j } = nueva(); j.clavos = 9999; j.x = 0; j.z = 8; const [x, z] = cuadrar('barricada', 0, 6, 0);
		expect(noPone(p, j, 'barricada', x, z, 0)).toBe(''); expect(poner(p, j, 'barricada', x, z, 0)).toBeTruthy(); expect(j.clavos).toBe(9999 - precio(j, 'barricada')); expect(noPone(p, j, 'barricada', x, z, 0)).not.toBe('');
	});
	test('sin clavos no se puede', () => { const { p, j } = nueva(); j.clavos = 0; j.x = 0; j.z = 8; const [x, z] = cuadrar('torreta', 0, 6, 0); expect(noPone(p, j, 'torreta', x, z, 0)).not.toBe(''); });
	test('la torreta dispara sola', () => { const { p, j } = nueva('electricista'); j.clavos = 999; j.x = 6; j.z = 10; const [x, z] = cuadrar('torreta', 6, 8, 0); poner(p, j, 'torreta', x, z, 0); pelea(p); p.muertos.length = 1; j.x = -15; j.z = 15; const m = plantar(p, 6, 8 - TORRETA.alcance * 0.6), v = m.vida; tics(p, 120); expect(m.vida).toBeLessThan(v); });
	test('a la herrera la barricada le sale a mitad de precio', () => { expect(precio(nueva('herrera').j, 'barricada') * 2).toBe(precio(nueva('electricista').j, 'barricada')); });
});
describe('la noche', () => {
	test('ocho campanadas y Don Pala solo en la última', () => { expect(OLEADAS.length).toBe(8); expect(OLEADAS.filter((o) => o.muertos.pala).length).toBe(1); expect(OLEADAS[7].muertos.pala).toBe(1); });
	test('la campana se puede adelantar', () => { const { p } = nueva(); expect(p.reloj).toBe(PREPARA.primera); tics(p, 1, { listo: true }); expect(p.reloj).toBeLessThanOrEqual(PREPARA.antes); });
	test('al acabar la campanada da clavos y ofrece tres mejoras distintas', () => { const { p, j } = nueva(); expect(j.clavos).toBe(CLAVOS.empieza); pelea(p); for (let i = 0; i < 4000 && p.fase === 'pelea'; i++) { for (const m of p.muertos) if (m.sale <= 0) m.vida = 0.01; const m = p.muertos.find((q) => q.sale <= 0); if (m) { j.x = m.x; j.z = m.z + 1.2; } tics(p, 1, { atacar: true }); j.vida = j.vidaMax; } expect(p.fase).toBe('prepara'); expect(p.oleada).toBe(2); expect(new Set(j.ofrece).size).toBe(3); const k = j.ofrece[1]; tics(p, 1, { elige: 1 }); expect(j.mejoras[k]).toBe(1); expect(j.ofrece.length).toBe(0); });
	test('si se apaga el farol se pierde', () => { const { p } = nueva(); pelea(p); p.farol.vida = 0; tics(p, 1); expect(p.fase).toBe('pierde'); });
	test('solo, la vela te levanta una vez y la segunda se pierde', () => { const { p, j } = nueva(); pelea(p); p.farol.vida = p.farol.max = 1e9; const tumba = () => { for (let i = 0; i < 9000 && j.derribo === 0 && p.fase === 'pelea'; i++) { j.vida = 1; const m = p.muertos.find((q) => q.sale <= 0); if (m) { j.x = m.x; j.z = m.z + 1; } tics(p, 1); } }; tumba(); expect(j.derribo).toBeGreaterThan(0); tics(p, TUMBADO.vela + 5); expect(j.derribo).toBe(0); expect(j.velas).toBe(0); tumba(); tics(p, 5); expect(p.fase).toBe('pierde'); });
	test('nunca hay más muertos a la vez que el tope', () => { const { p, j } = nueva(); p.oleada = 7; p.farol.vida = p.farol.max = 1e9; p.reloj = 1; let n = 0; for (let i = 0; i < 90; i++) { tics(p, 60); j.vida = j.vidaMax; n = Math.max(n, p.muertos.length); } expect(n).toBeLessThanOrEqual(VIVOS); expect(n).toBeGreaterThan(20); });
	test('cada puerta que se anuncia existe', () => { const { p } = nueva(); for (let o = 1; o <= 8; o++) { p.oleada = o; for (const n of puertasDe(p)) expect(mundo.datos.puertas[n].nombre).toBeTruthy(); } });
	test('la misma semilla da la misma noche', () => { const corre = () => { const p = crearPartida(mundo, 42), b = new Bot(meter(p, 'A', 'electricista', true).id, MANOS.normal, 3); for (let i = 0; i < 60 * 70; i++) avanzar(p, new Map([[b.id, b.decidir(p)]])); return JSON.stringify([p.oleada, p.farol.vida, p.muertos.map((m) => [m.x, m.z, m.vida])]); }; expect(corre()).toBe(corre()); });
	test('un compañero levanta a otro', () => { const p = crearPartida(mundo, 1), a = meter(p, 'A', 'herrera'), b = meter(p, 'B', 'herrera'); p.fase = 'pelea'; p.reloj = 0; b.vida = 0; b.derribo = TUMBADO.aguanta; a.x = b.x + 1; a.z = b.z; for (let i = 0; i < TUMBADO.levanta + 10; i++) avanzar(p, new Map([[a.id, QUIETO], [b.id, QUIETO]])); expect(b.derribo).toBe(0); expect(b.vida).toBeGreaterThan(0); });
});
describe('mejoras', () => {
	test('siempre salen del oficio o de todos, y no pasan del tope', () => { const z = new Azar(5); for (const o of LISTA_OFICIOS) for (let i = 0; i < 200; i++) { const l = sortear(z, o, { filo: mejora('filo').max }, ARMAS[armasDe(o)[0]].tipo); expect(l).not.toContain('filo'); expect(l.some((k) => mejora(k).de === o || mejora(k).arma)).toBe(true); for (const k of l) expect([undefined, o]).toContain(mejora(k).de as never); } });
	test('los textos caben en su carta', () => { for (const k of LISTA_MEJORAS) { expect(mejora(k).nombre.length).toBeLessThanOrEqual(24); expect(mejora(k).que.length).toBeLessThanOrEqual(40); } });
});
test('los números no se contradicen', () => { for (const c of LISTA_OFICIOS.flatMap((o) => OBRAS_DE[o])) expect(OBRAS[c].precio).toBeGreaterThan(0); for (const m of Object.values(MUERTOS)) expect(m.avisa).toBeGreaterThanOrEqual(12); expect(OFICIOS.herrera.vida).toBeGreaterThan(OFICIOS.electricista.vida); expect(FAROL.vida).toBeGreaterThan(100); expect(TICS).toBe(60); });
