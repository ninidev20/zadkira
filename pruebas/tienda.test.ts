// La demo y la cuenta: qué se queda abierto y cómo se junta lo de dos aparatos.
import { describe, expect, test } from 'bun:test';
import { DEMO, enSitio, recordar } from '../src/juego/tienda';
import { LISTA_OFICIOS, OBRAS_DE } from '../src/nucleo/datos';
import { juntar, progresoLleno, progresoNuevo, progresoSano, puntos } from '../src/nucleo/progreso';

describe('demo', () => {
	test('es una noche entera con dos clases, como dice el plan', async () => {
		expect(DEMO).toEqual({ mapas: ['plaza'], oficios: ['herrera', 'electricista'], modos: ['noche'], durezas: ['tranquila', 'normal'] }); const abiertas = new Set(DEMO.oficios.flatMap((o) => OBRAS_DE[o])), todas = new Set(LISTA_OFICIOS.flatMap((o) => OBRAS_DE[o]));
		const plan = await Bun.file(`${import.meta.dir}/../docs/PLAN.md`).text(); expect(plan).toMatch(/Clases, cada una con su papel, de mujer o de hombre \| 2 \|/); expect(plan).toMatch(/Dificultades \| 2 \|/); expect(plan).toMatch(new RegExp(`Obras para defenderte \\| ${abiertas.size} \\| ${todas.size}`));
	});
	test('fuera del sitio no hay tienda ni candados', () => { expect(enSitio()).toBe(false); expect(recordar()).toEqual({ tienda: null, cuenta: null, hay: false }); });
});
describe('juntar dos aparatos', () => {
	const dos = () => { const a = progresoNuevo(), b = progresoNuevo(); a.xp.herrera = 900; a.hierro = 40; a.armas.machete = 3; a.marcas['plaza:noche:normal'] = { llego: 8, gano: 2, veces: 5 }; a.hoja.logros = ['amanece']; a.hoja.visto = { tieso: 90 }; b.xp.pescador = 500; b.hierro = 300; b.armas.machete = 1; b.armas.remo = 2; b.marcas['plaza:noche:normal'] = { llego: 6, gano: 0, veces: 9 }; b.hoja.logros = ['pala']; b.hoja.visto = { tieso: 20, pala: 1 }; b.hoja.dias = { ultimo: '2026-12-29', van: 2, mejor: 5 }; return [progresoSano(a), progresoSano(b)] as const; };
	test('queda lo mejor de cada lado y nada se regala', () => { const [a, b] = dos(), r = juntar(a, b); expect(r.xp.herrera).toBe(900); expect(r.xp.pescador).toBe(500); expect(r.armas.machete).toBe(3); expect(r.armas.remo).toBe(2); expect(r.hierro).toBe(40); expect(r.marcas['plaza:noche:normal']).toEqual({ llego: 8, gano: 2, veces: 9 }); expect([...r.hoja.logros].sort()).toEqual(['amanece', 'pala']); expect(r.hoja.visto).toEqual({ tieso: 90, pala: 1 }); expect(r.hoja.dias).toEqual({ ultimo: '2026-12-29', van: 2, mejor: 5 }); });
	test('da igual cuál va primero y juntar lo mismo no cambia nada', () => { const [a, b] = dos(); expect(juntar(a, b)).toEqual(juntar(b, a)); const r = juntar(a, b); expect(juntar(r, r)).toEqual(r); expect(juntar(r, a)).toEqual(r); });
	test('nunca salen más mejoras que puntos', () => { const a = progresoLleno(), b = progresoNuevo(); a.ramas.herrera = ['h1', 'h2', 'h3'] as never; const r = juntar(progresoSano(a), b); for (const o of DEMO.oficios) expect(puntos(r, o)).toBeGreaterThanOrEqual(0); });
});
