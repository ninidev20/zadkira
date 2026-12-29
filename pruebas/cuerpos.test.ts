// Cada clase es de mujer o de hombre: el nombre concuerda, se guarda, viaja a los demás y se ve distinto.
import { describe, expect, test } from 'bun:test';
import { PALETAS, persona } from '../src/motor/figuras';
import { equipoSano } from '../src/nucleo/armas';
import { equipoBot, nombreBot } from '../src/nucleo/bot';
import { GENEROS, generoDe, LISTA_OFICIOS, NATURAL, nombreDe, OFICIOS } from '../src/nucleo/datos';
import { equipoDe, juntar, progresoNuevo, progresoSano, vestirse } from '../src/nucleo/progreso';
import { Sala } from '../servidor/sala';
import { VERSION, type DeAlla } from '../src/red/cable';

describe('hombre y mujer', () => {
	test('el nombre concuerda, y quien no escoge sigue igual que antes', () => {
		for (const o of LISTA_OFICIOS) expect(nombreDe(o)).toBe(OFICIOS[o].nombre);
		expect(LISTA_OFICIOS.map((o) => nombreDe(o, { cuerpo: 'mujer' }))).toEqual(['Herrera', 'Electricista', 'Curandera', 'Pescadora', 'Bombera', 'Cocinera']);
		expect(LISTA_OFICIOS.map((o) => nombreDe(o, { cuerpo: 'hombre' }))).toEqual(['Herrero', 'Electricista', 'Curandero', 'Pescador', 'Bombero', 'Cocinero']);
	});
	test('se guarda por clase, sin ganarse nada, y no toca la ropa', () => {
		const p = progresoNuevo(); p.hoja.logros.push('capitan'); vestirse(p, 'herrera', { traje: 'marea' }); const traje = p.hoja.ropa.herrera.traje;
		expect(vestirse(p, 'herrera', { cuerpo: 'hombre' })).toBe(''); const q = progresoSano(JSON.parse(JSON.stringify(p)));
		expect(q.hoja.ropa.herrera).toEqual({ traje, espalda: '', cuerpo: 'hombre' }); expect(generoDe('herrera', equipoDe(q, 'herrera').ropa)).toBe('hombre'); expect(generoDe('curandera', equipoDe(q, 'curandera').ropa)).toBe('mujer');
	});
	test('al juntar dos aparatos no se pierde, y lo ajeno se lee sin creerle', () => {
		const a = progresoNuevo(), b = progresoNuevo(); a.xp.herrera = 900; vestirse(b, 'pescador', { cuerpo: 'mujer' }); expect(juntar(a, b).hoja.ropa.pescador.cuerpo).toBe('mujer');
		expect(equipoSano('herrera', { ropa: { cuerpo: 'otro' } }).ropa).toBeUndefined();
	});
	test('los demás de la sala lo ven', () => {
		const s = new Sala('zzzzzz', false), dice: DeAlla[] = [], c = { manda: (d: string | Uint8Array) => { if (typeof d === 'string') dice.push(JSON.parse(d)); }, cierra: () => {} };
		s.entra(c, { q: 'hola', v: VERSION, nombre: 'Ana', oficio: 'pescador', equipo: equipoSano('pescador', { ropa: { cuerpo: 'mujer' } }), llave: 'x'.repeat(14) }, 0);
		const m = dice.filter((q) => q.q === 'sala').at(-1) as DeAlla & { q: 'sala' }; expect(nombreDe('pescador', m.gente[0].equipo.ropa)).toBe('Pescadora');
	});
	test('los compañeros del juego son de los dos', () => {
		for (const o of LISTA_OFICIOS) { expect(new Set([0, 1, 2].map((i) => generoDe(o, equipoBot(o, i).ropa))).size).toBe(2); expect(new Set([0, 1, 2].map((i) => nombreBot(o, i))).size).toBe(3); }
	});
	test('son figuras distintas y ninguna pesa de más', () => {
		for (const o of LISTA_OFICIOS) { const [a, b] = GENEROS.map((g) => persona(o, g)); expect(a.v.length).not.toBe(b.v.length); for (const f of [a, b]) { expect(f.i.length / 3).toBeLessThan(9000); expect(f.v.every(Number.isFinite)).toBe(true); } expect(PALETAS[o].mujer).not.toEqual(PALETAS[o].hombre); expect(GENEROS).toContain(NATURAL[o]); }
	});
});
