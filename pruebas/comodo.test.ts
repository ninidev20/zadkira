// Lo que ayuda a jugar en cualquier aparato: letra grande, colores, una mano y moverse por los menús con el control.
import { describe, expect, test } from 'bun:test';
import { aumento, colores, unaMano, vecino } from '../src/juego/comodo';
import { COLOR, PELIGRO, SALVO } from '../src/juego/efectos';
import { ARMAS, LISTA_ARMAS } from '../src/nucleo/armas';
import { MAPAS, Mundo } from '../src/nucleo/mundo';
import { sacarMuerto } from '../src/nucleo/muertos';
import { crearPartida, meter } from '../src/nucleo/partida';

test('la letra grande nunca deja menos espacio del que ya está revisado', () => {
	for (const [w, h] of [[320, 568], [360, 640], [390, 844], [412, 915], [568, 320], [844, 390], [768, 1024], [1280, 720], [3840, 2160]]) { const z = aumento(true, w, h); expect(aumento(false, w, h)).toBe(1); expect(z).toBeGreaterThanOrEqual(1); expect(z).toBeLessThanOrEqual(1.25); if (z > 1) { expect(w / z).toBeGreaterThanOrEqual(339.9); expect(h / z).toBeGreaterThanOrEqual(h > w ? 599.9 : h > 470 ? 649.9 : 344.9); } }
	expect(aumento(true, 1280, 720)).toBeCloseTo(1.1, 1); expect(aumento(true, 1920, 1080)).toBe(1.25); expect(aumento(true, 320, 568)).toBe(1);
});
test('los colores cambian y vuelven', () => {
	const era = [...COLOR.rojo, ...COLOR.verde, ...PELIGRO, ...SALVO]; colores(true); expect([...COLOR.rojo, ...COLOR.verde, ...PELIGRO, ...SALVO]).not.toEqual(era);
	// Peligro y a salvo se distinguen también por lo claro, no solo por el tono.
	const luz = (c: readonly number[]) => 0.21 * c[0] + 0.72 * c[1] + 0.07 * c[2]; expect(luz(PELIGRO) - luz(SALVO)).toBeGreaterThan(0.25); colores(false); expect([...COLOR.rojo, ...COLOR.verde, ...PELIGRO, ...SALVO]).toEqual(era);
});
describe('con una mano', () => {
	const arma = (k: (typeof LISTA_ARMAS)[number], x: number, z: number) => { const p = crearPartida(new Mundo(MAPAS.plaza()), 3), j = meter(p, 'Yo', ARMAS[k].oficio); j.equipo = { arma: k, nivel: 1, mods: [], ramas: [] }; j.x = 6; j.z = 14; p.fase = 'pelea'; Object.assign(sacarMuerto(p, 'tieso', 0, 6 + x, 14 + z), { sale: 0 }); return { p, j }; };
	test('la mirada llega al más cercano y pega con cualquier arma', () => { for (const k of LISTA_ARMAS) { const { p, j } = arma(k, 1.4, 0.6); let g = 0, pega = false; for (let i = 0; i < 60; i++) { const q = unaMano(p, j, g, 0, 1 / 60); g = q.giro; pega ||= q.ataca; } expect(Math.abs(Math.atan2(Math.sin(g - Math.atan2(-1.4, -0.6)), Math.cos(g - Math.atan2(-1.4, -0.6))))).toBeLessThan(0.1); expect(pega).toBe(true); } });
	test('de lejos mira pero el mazo no pega al aire', () => { const { p, j } = arma('mazo', 0, 5); let g = Math.PI, pega = false; for (let i = 0; i < 60; i++) { const q = unaMano(p, j, g, 0, 1 / 60); g = q.giro; pega ||= q.ataca; } expect(pega).toBe(false); });
	test('sin nadie cerca, caminar de lado va girando', () => { const { p, j } = arma('mazo', 0, 5); p.muertos = []; expect(unaMano(p, j, 0, 1, 0.1).giro).toBeLessThan(0); expect(unaMano(p, j, 0, -1, 0.1).giro).toBeGreaterThan(0); expect(unaMano(p, j, 0.5, 0, 0.1)).toEqual({ giro: 0.5, ataca: false }); });
	test('no delata al que está hecho mata', () => { const { p, j } = arma('mazo', 1, 0); p.muertos[0].oculto = true; expect(unaMano(p, j, 0, 0, 0.1).ataca).toBe(false); });
});
test('el control va al botón de al lado, no al que está más allá', () => {
	const l = [{ n: 'arriba', x: 100, y: 0 }, { n: 'izq', x: 0, y: 100 }, { n: 'der', x: 200, y: 104 }, { n: 'lejos', x: 400, y: 100 }, { n: 'abajo', x: 130, y: 200 }], en = { x: 100, y: 100 };
	expect(vecino(l, en, 1, 0)?.n).toBe('der'); expect(vecino(l, en, -1, 0)?.n).toBe('izq'); expect(vecino(l, en, 0, 1)?.n).toBe('abajo'); expect(vecino(l, en, 0, -1)?.n).toBe('arriba'); expect(vecino([l[1]], en, 1, 0)).toBeNull();
});
