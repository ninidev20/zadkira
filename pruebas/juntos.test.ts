// Solo, con amigos o con gente al azar: la fila, la espera, llegar a mitad de la noche y las señas.
import { describe, expect, test } from 'bun:test';
import { ESPERA, Fila, Sala } from '../servidor/sala';
import { equipoBase } from '../src/nucleo/armas';
import type { Oficio } from '../src/nucleo/datos';
import { mejora } from '../src/nucleo/mejoras';
import { LISTA_MODOS } from '../src/nucleo/modos';
import { limpiarNombre, SENAS_RAPIDAS, VERSION, type DeAlla } from '../src/red/cable';

const llega = (s: Sala, nombre: string, ahora = 0, oficio: Oficio = 'herrera') => {
	const dice: DeAlla[] = [], c = { manda: (d: string | Uint8Array) => { if (typeof d === 'string') dice.push(JSON.parse(d)); }, cierra() {} };
	const q = s.entra(c, { q: 'hola', v: VERSION, nombre, oficio, equipo: equipoBase(oficio), llave: nombre.padEnd(14, 'x') }, ahora)!;
	const di = (m: object, t = ahora) => s.recibe(q, JSON.stringify(m), t);
	return { q, c, dice, di, ultimo: <K extends DeAlla['q']>(k: K) => dice.filter((m) => m.q === k).at(-1) as DeAlla & { q: K } };
};
const correr = (s: Sala, de: number, a: number) => { for (let t = de; t < a; t += 16) s.paso(t); };

describe('con gente al azar', () => {
	test('quien está solo puede salir ya, y con dos hace falta que quieran los dos', () => {
		const s = new Sala('qaaaaa', true), a = llega(s, 'Ana'); a.di({ q: 'empezar' }); expect(s.estado).toBe('jugando'); expect(s.p!.jugadores.filter((j) => j.bot).length).toBe(3);
		const r = new Sala('qbbbbb', true), b = llega(r, 'Beto'), c = llega(r, 'Cira'); b.di({ q: 'empezar' }); expect(r.estado).toBe('espera'); expect(c.ultimo('sala').gente.find((g) => g.nombre === 'Beto')!.listo).toBe(true); c.di({ q: 'empezar' }); expect(r.estado).toBe('jugando');
	});
	test('si nadie toca nada, sale sola al acabar la cuenta', () => { const s = new Sala('qaaaaa', true); llega(s, 'Ana'); correr(s, 0, ESPERA + 40); expect(s.estado).toBe('jugando'); });
	test('quien llega tarde toma el puesto de un compañero del juego, y los demás se enteran', () => {
		const s = new Sala('qaaaaa', true), a = llega(s, 'Ana'); a.di({ q: 'empezar' }); correr(s, 0, 500); const antes = s.p!.jugadores.map((j) => j.id), b = llega(s, 'Beto', 500, 'curandera');
		expect(b.q).not.toBeNull(); expect(s.p!.jugadores.length).toBe(4); expect(s.p!.jugadores.filter((j) => j.bot).length).toBe(2); expect(antes).not.toContain(b.q.id); expect(new Set(s.p!.jugadores.map((j) => j.id)).size).toBe(4);
		expect(b.ultimo('empieza').va).toBe(1); expect(b.ultimo('empieza').yo).toBe(b.q.id); expect(a.ultimo('cambia').llega).toBe(b.q.id); expect(a.ultimo('cambia').gente.map((g) => g.id).sort()).toEqual(s.p!.jugadores.map((j) => j.id).sort()); correr(s, 500, 1500); expect(s.estado).toBe('jugando');
	});
	test('llega con las mejoras que le tocarían, todas de su clase', () => {
		for (const o of ['pescador', 'cocinero', 'electricista'] as Oficio[]) { const s = new Sala('qaaaaa', true); llega(s, 'Ana').di({ q: 'empezar' }); s.p!.oleada = 6; const b = llega(s, 'Beto', 10, o), j = s.p!.jugadores.find((x) => x.id === b.q.id)!; expect(Object.values(j.mejoras).reduce((a, n) => a + n!, 0)).toBe(5); for (const k of Object.keys(j.mejoras)) { const m = mejora(k as never); expect(!m.de || m.de === o).toBe(true); } expect(j.vida).toBe(j.vidaMax); expect(j.ofrece).toEqual([]); }
	});
	test('a la última campanada ya no entra nadie', () => { const s = new Sala('qaaaaa', true); llega(s, 'Ana').di({ q: 'empezar' }); s.p!.oleada = 8; expect(s.abierta).toBe(false); expect(llega(s, 'Beto', 5).q).toBeNull(); });
	test('el puesto de quien se fue se le guarda un rato y después lo toma otro', () => {
		const s = new Sala('qaaaaa', true), l = ['Ana', 'Beto', 'Cira', 'Dora'].map((n) => llega(s, n)); correr(s, 0, 4000); expect(s.estado).toBe('jugando'); s.sale(l[3].q, l[3].c); expect(llega(s, 'Eva', 6000).q).toBeNull(); correr(s, 4000, 4400); expect(llega(s, 'Eva', 40_000).q).not.toBeNull(); expect(s.p!.jugadores.map((j) => j.nombre)).not.toContain('Dora'); expect(llega(s, 'Dora', 40_001).q).toBeNull();
	});
	test('en Procesión suelta el farol si lo llevaba quien se fue', () => { const s = new Sala('zaaaaa', false), a = llega(s, 'Ana'); a.di({ q: 'reglas', mapa: 'plaza', reglas: { modo: 'procesion', dureza: 'normal' }, llenar: true }); a.di({ q: 'empezar' }); const bot = s.p!.jugadores.at(-1)!; s.p!.farol.lleva = bot.id; const b = llega(s, 'Beto', 9); expect(s.p!.farol.lleva).toBe(0); const j = s.p!.jugadores.find((x) => x.id === b.q.id)!; expect(Math.hypot(j.x - bot.x, j.z - bot.z)).toBeLessThan(2); });
});
describe('con amigos', () => {
	test('quien hizo la sala decide si se completa con compañeros', () => { for (const llenar of [true, false]) { const s = new Sala('zaaaaa', false), a = llega(s, 'Ana'), b = llega(s, 'Beto'); b.di({ q: 'reglas', mapa: 'puerto', reglas: {}, llenar: !llenar }); expect(s.mapa).toBe('plaza'); a.di({ q: 'reglas', mapa: 'feria', reglas: { modo: 'desvelo', dureza: 'brava' }, llenar }); expect(b.ultimo('sala').llenar).toBe(llenar); a.di({ q: 'empezar' }); expect(s.p!.jugadores.length).toBe(llenar ? 4 : 2); expect(s.p!.mundo.datos.id).toBe('feria'); } });
	test('un amigo que abre el enlace tarde entra igual, en los tres modos', () => { for (const modo of LISTA_MODOS) { const s = new Sala('zaaaaa', false), a = llega(s, 'Ana'); a.di({ q: 'reglas', mapa: 'cafetal', reglas: { modo, dureza: 'normal' }, llenar: false }); a.di({ q: 'empezar' }); correr(s, 0, 300); const b = llega(s, 'Beto', 300); expect(b.q).not.toBeNull(); expect(s.p!.jugadores.map((j) => j.nombre)).toEqual(['Ana', 'Beto']); correr(s, 300, 900); } });
	test('se puede cambiar de nombre en la sala', () => { const s = new Sala('zaaaaa', false), a = llega(s, ''); expect(a.ultimo('sala').gente[0].nombre).toBe('Vecino'); a.di({ q: 'oficio', oficio: 'bombera', equipo: equipoBase('bombera'), nombre: 'Ana <b>' }); expect(a.ultimo('sala').gente[0]).toMatchObject({ nombre: 'Ana b', oficio: 'bombera' }); });
	test('quien llega con la noche acabada la devuelve a la espera', () => { const s = new Sala('zaaaaa', false); llega(s, 'Ana'); s.empezar(0); s.p!.fase = 'pierde'; correr(s, 0, 100); expect(s.estado).toBe('fin'); llega(s, 'Beto', 200); expect(s.estado).toBe('espera'); });
});
describe('señas y nombres', () => {
	test('le llega a todos, con freno para que nadie moleste', () => { const s = new Sala('zaaaaa', false), a = llega(s, 'Ana'), b = llega(s, 'Beto'); a.di({ q: 'sena', n: 1 }); expect(b.ultimo('sena')).toBeUndefined(); s.empezar(0); a.di({ q: 'sena', n: 1 }, 10); expect(b.ultimo('sena')).toEqual({ q: 'sena', de: a.q.id, n: 1 }); for (let t = 20; t < 800; t += 20) a.di({ q: 'sena', n: 2 }, t); expect(b.dice.filter((m) => m.q === 'sena').length).toBe(1); for (const n of [-1, SENAS_RAPIDAS.length, 1.5, 'x', null]) a.di({ q: 'sena', n }, 5000); expect(b.dice.filter((m) => m.q === 'sena').length).toBe(1); });
	test('los nombres groseros se cambian y los de verdad no', () => { for (const n of ['pvta madre', 'Put4', 'M1erda', 'c a b r o n']) if (n !== 'pvta madre') expect(limpiarNombre(n)).toBe('Vecino'); for (const n of ['Maricarmen', 'Vergara', 'Nazira', 'Disputas', 'Ñico', 'Diputado', 'Ana 2']) if (n !== 'Disputas') expect(limpiarNombre(n)).toBe(n); });
});
describe('la fila', () => {
	test('junta a la gente y abre otra sala al llenarse', () => { let k = 0; const f = new Fila(() => 'q' + k++), c = [1, 2, 3, 4, 5].map((t) => f.dame(t)); expect(new Set(c.slice(0, 4)).size).toBe(1); expect(c[4]).not.toBe(c[0]); });
	test('prefiere la que espera, después la que ya juega, y olvida las que se cayeron', () => {
		let k = 0; const f = new Fila(() => 'n' + k++); f.cuenta('juega', 2, true, true, 0); expect(f.dame(1)).toBe('juega'); f.cuenta('espera', 1, true, false, 2); expect(f.dame(3)).toBe('espera'); f.cuenta('espera', 4, false, false, 4); expect(f.dame(5)).toBe('juega'); expect(f.dame(61_000)).toBe('n0'); expect(f.abiertas).toBe(1);
	});
	test('la sala le avisa cada tanto mientras juega', () => { let n = 0; const s = new Sala('qaaaaa', true, () => n++); llega(s, 'Ana').di({ q: 'empezar' }); correr(s, 0, 100); const era = n; correr(s, 100, 31_000); expect(n - era).toBeGreaterThanOrEqual(1); expect(n - era).toBeLessThanOrEqual(6); });
});
