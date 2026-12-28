import { equipoBase } from '../src/nucleo/armas';
// La red sin red: salas y navegadores de mentira, con retraso y con mensajes que llegan disparejos.
import { describe, expect, test } from 'bun:test';
import { Bot, MANOS } from '../src/nucleo/bot';
import { TICS } from '../src/nucleo/datos';
import { Mundo, plaza } from '../src/nucleo/mundo';
import { avanzar, crearPartida, meter, QUIETO, type Entrada, type Jugador, type Partida } from '../src/nucleo/partida';
import { codigoNuevo, conAcuse, escribirEntradas, escribirFoto, esCodigo, esPublica, Lee, leerEntradas, leerFoto, limpiarNombre, redondear, VERSION, type DeAlla, type EventoCon } from '../src/red/cable';
import { ESPERA, Fila, Sala } from '../servidor/sala';
const mundo = new Mundo(plaza());

describe('lo que viaja', () => {
	test('una foto llega igual a como salió, y pesa poco', () => {
		const p = crearPartida(mundo, 3), b = ['herrera', 'electricista'].map((o, i) => new Bot(meter(p, 'B' + i, o as never, true).id, MANOS.normal, i)); let ev: EventoCon[] = [], mayor = 0, suma = 0, n = 0;
		for (let i = 0; i < TICS * 60; i++) { avanzar(p, new Map(b.map((q) => [q.id, q.decidir(p)]))); ev.push(...p.eventos.map((e) => ({ ...e, t: p.t }))); if (i % 3) continue;
			const d = conAcuse(p.t, 77, escribirFoto(p, ev, i % 12 === 0)), r = new Lee(d); r.u8(); const f = leerFoto(r); expect(r.queda).toBe(0); expect([f.t, f.ya, f.fase, f.oleada, f.muertos.length, f.eventos.length]).toEqual([p.t, 77, p.fase, p.oleada, p.muertos.length, ev.length]);
			p.muertos.forEach((z, k) => { expect(Math.abs(f.muertos[k].x - z.x)).toBeLessThan(0.006); expect(f.muertos[k].clase).toBe(z.clase); }); p.jugadores.forEach((j, k) => { expect(f.jugadores[k].x).toBeCloseTo(j.x, 4); expect(f.jugadores[k].mejoras).toEqual(j.mejoras); }); mayor = Math.max(mayor, d.length); suma += d.length; n++; ev = []; }
		console.log(`foto: ${Math.round(suma / n)} bytes en promedio, ${mayor} la mayor`); expect(suma / n).toBeLessThan(1500);
	});
	test('las entradas van y vuelven, y nadie camina más rápido por pedirlo', () => {
		const e = redondear({ ...QUIETO, x: 0.6, z: -0.8, giro: 2.3, alza: -0.2, atacar: true, listo: true, obra: 3, ox: 4, oz: -7, og: 1, elige: 1, visto: 90 }); const r = new Lee(escribirEntradas([{ n: 9, e }])); r.u8(); const [o] = leerEntradas(r); expect(o.n).toBe(9); for (const k of ['atacar', 'listo', 'obra', 'ox', 'oz', 'og', 'elige', 'visto', 'esquivar'] as const) expect(o.e[k]).toBe(e[k]); expect(o.e.giro).toBeCloseTo(e.giro, 4);
		const t = new Lee(escribirEntradas([{ n: 1, e: { ...QUIETO, x: 9, z: 9 } }])); t.u8(); const [q] = leerEntradas(t); expect(Math.hypot(q.e.x, q.e.z)).toBeLessThanOrEqual(1.001);
	});
	test('códigos y nombres', () => { for (let i = 0; i < 200; i++) { expect(esCodigo(codigoNuevo())).toBe(true); expect(esPublica(codigoNuevo())).toBe(false); expect(esPublica(codigoNuevo(true))).toBe(true); } expect(limpiarNombre('  <b>Ana</b>\n  Lía ')).toBe('bAnab Lía'); expect(limpiarNombre('')).toBe('Vecino'); expect(limpiarNombre('x'.repeat(99)).length).toBe(14); });
});

/** Un navegador de mentira: solo guarda lo que le llega. */
const persona = (s: Sala, nombre: string, ahora = 0, llave = nombre.padEnd(14, 'x')) => { const dice: DeAlla[] = [], fotos: Uint8Array[] = []; const c = { manda: (d: string | Uint8Array) => { if (typeof d === 'string') dice.push(JSON.parse(d)); else fotos.push(d); }, cierra: () => { dice.push({ q: 'no', porque: 'llena' }); } }; const q = s.entra(c, { q: 'hola', v: VERSION, nombre, oficio: 'herrera', equipo: equipoBase('herrera'), llave }, ahora); return { q: q!, c, dice, fotos, sala: () => dice.filter((m) => m.q === 'sala').at(-1) as DeAlla & { q: 'sala' } }; };
describe('salas', () => {
	test('la de amigos arranca cuando quiere quien la hizo, y nadie más', () => { const s = new Sala('zzzzzz', false), a = persona(s, 'Ana'), b = persona(s, 'Beto'); s.paso(ESPERA * 9); expect(s.estado).toBe('espera'); s.recibe(b.q, '{"q":"empezar"}', 1); expect(s.estado).toBe('espera'); s.recibe(a.q, '{"q":"empezar"}', 1); expect(s.estado).toBe('jugando'); expect(s.p!.jugadores.map((j) => j.nombre)).toEqual(['Ana', 'Beto']); });
	test('la quinta persona no cabe, ni nadie entra a mitad', () => { const s = new Sala('zzzzzz', false); for (const n of ['A', 'B', 'C', 'D']) persona(s, n); expect(persona(s, 'E').q).toBeNull(); s.empezar(0); expect(persona(s, 'F').q).toBeNull(); });
	test('la pública arranca sola y completa con compañeros del juego', () => { const s = new Sala('qzzzzz', true), a = persona(s, 'Ana'); s.paso(1000); expect(a.sala().falta).toBe(19); expect(s.estado).toBe('espera'); s.paso(ESPERA + 1); expect(s.estado).toBe('jugando'); expect(s.p!.jugadores.length).toBe(4); expect(s.p!.jugadores.filter((j) => j.bot).length).toBe(3); });
	test('con cuatro no espera los veinte segundos', () => { const s = new Sala('qzzzzz', true); for (const n of ['A', 'B', 'C', 'D']) persona(s, n); s.paso(3001); expect(s.estado).toBe('jugando'); });
	test('si te caes, el juego cuida tu puesto y vuelves al mismo cuerpo', () => { const s = new Sala('zzzzzz', false), a = persona(s, 'Ana'), b = persona(s, 'Beto'); s.empezar(0); const id = b.q.id; s.sale(b.q, b.c); expect(b.q.bot).not.toBeNull(); for (let t = 0; t < 2000; t += 16) s.paso(t); const v = persona(s, 'Beto', 2000); expect(v.q.id).toBe(id); expect(v.q.bot).toBeNull(); expect(v.dice.some((m) => m.q === 'empieza')).toBe(true); s.sale(a.q, a.c); s.sale(v.q, v.c); expect(s.presentes).toBe(0); expect(s.paso(3000)).toBe(false); });
	test('mandar entradas de más no te hace correr más', () => { const s = new Sala('zzzzzz', false), a = persona(s, 'Ana'); s.empezar(0); const j = s.p!.jugadores[0]; j.z = 15; let n = 0; const z0 = j.z; for (let t = 0; t <= 2000; t += 1000 / 60) { const l = Array.from({ length: 6 }, () => ({ n: ++n, e: { ...QUIETO, x: 1 } })); s.recibe(a.q, escribirEntradas(l), t); s.paso(t); } void z0; expect(Math.abs(j.vx)).toBeLessThan(6); expect(j.x).toBeLessThan(5.7 * 2 * 1.35); });
	test('la basura no tumba la sala', () => { const s = new Sala('zzzzzz', false), a = persona(s, 'Ana'); s.empezar(0); for (const d of ['{', 'null', '[]', '{"q":9}', 'x'.repeat(9999)]) s.recibe(a.q, d, 0); for (let i = 0; i < 300; i++) s.recibe(a.q, crypto.getRandomValues(new Uint8Array(1 + (i % 90))), i); for (let t = 0; t < 500; t += 16) s.paso(t); expect(s.estado).toBe('jugando'); expect(Number.isFinite(s.p!.jugadores[0].x)).toBe(true); });
	test('la fila junta a la gente en la misma sala y abre otra al llenarse', () => { let k = 0; const f = new Fila(() => 'q' + k++), c = [1, 2, 3, 4, 5].map((t) => f.dame(t)); expect(new Set(c.slice(0, 4)).size).toBe(1); expect(c[4]).not.toBe(c[0]); f.cuenta(c[4], 1, true); expect(f.dame(30_000)).toBe(c[0]); f.cuenta(c[0], 0, false); f.cuenta(c[4], 1, true); expect(f.dame(60_000)).toBe(c[4]); f.cuenta(c[4], 4, false); expect(f.dame(60_001)).not.toBe(c[4]); });
});
void (null as unknown as [Partida, Jugador, Entrada]);
