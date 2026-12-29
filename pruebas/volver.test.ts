// Los logros, el cuaderno, la ropa y la noche del día.
import { describe, expect, test } from 'bun:test';
import { equipoSano } from '../src/nucleo/armas';
import { CUADERNO } from '../src/nucleo/cuaderno';
import { LISTA_MUERTOS, LISTA_OBRAS, LISTA_OFICIOS } from '../src/nucleo/datos';
import { cerca, fechaDe, LISTA_LOGROS, LOGROS, logro, nocheDelDia, nocheNueva, ropero, type Noche } from '../src/nucleo/logros';
import { LISTA_MAPAS } from '../src/nucleo/mundo';
import { anotar, cerrarNoche, equipoDe, llevaDe, marcaDe, progresoNuevo, progresoSano, tocaFinal, vestirse, type Progreso } from '../src/nucleo/progreso';
import { LISTA_ESPALDAS, LISTA_TRAJES } from '../src/nucleo/ropa';
import { Anota } from '../src/juego/anota';
import { crearPartida, meter, type Evento } from '../src/nucleo/partida';
import { MAPAS, Mundo } from '../src/nucleo/mundo';

const juega = (p: Progreso, q: Partial<Noche> = {}) => { const n = { ...nocheNueva('plaza', { modo: 'noche', dureza: 'normal' }, 'herrera'), ...q } as Noche; anotar(p, marcaDe(n.mapa, n.reglas), n.llego, n.gana); return cerrarNoche(p, n); };

describe('logros', () => {
	test('son treinta, y cada prenda se gana con uno solo', () => {
		expect(LISTA_LOGROS).toHaveLength(30); const da = LISTA_LOGROS.map((k) => logro(k).da), t = da.flatMap((d) => ('traje' in d ? [d.traje] : [])), e = da.flatMap((d) => ('espalda' in d ? [d.espalda] : []));
		expect([...t].sort()).toEqual([...LISTA_TRAJES].sort()); expect([...e].sort()).toEqual([...LISTA_ESPALDAS].sort()); expect(new Set(LISTA_LOGROS.map((k) => logro(k).nombre)).size).toBe(30);
	});
	test('nadie los trae puestos', () => { const p = progresoNuevo(), n = { ...nocheNueva('plaza', { modo: 'noche', dureza: 'tranquila' }, 'herrera'), farol: 0 }; expect(LISTA_LOGROS.filter((k) => { const [va, pide] = logro(k).va(llevaDe(p), n); return va >= pide; })).toEqual([]); });
	test('ganar la primera noche da lo que toca, una vez, y paga el hierro', () => {
		const p = progresoNuevo(), l = juega(p, { gana: true, llego: 8, bajas: 120, farol: 0.8, caidas: 1, cayeron: { tieso: 40, pala: 1 } });
		expect(l.sort()).toEqual(['amanece', 'cien', 'intacto', 'normal', 'pala']); expect(p.hierro).toBe(LOGROS.amanece.da.hierro + LOGROS.normal.da.hierro); expect(juega(p, { gana: true, llego: 8, bajas: 120, farol: 0.8, caidas: 1, cayeron: { pala: 1 } })).toEqual([]);
	});
	test('todos se pueden lograr', () => {
		const p = progresoNuevo(); for (const o of LISTA_OFICIOS) p.xp[o] = 99999; p.armas.mazo = 5; const todos = Object.fromEntries(LISTA_MUERTOS.map((c) => [c, 90]));
		for (const [i, mapa] of LISTA_MAPAS.entries()) for (const modo of ['noche', 'procesion', 'desvelo'] as const) juega(p, { mapa, reglas: { modo, dureza: i % 2 ? 'normal' : 'brava' }, oficio: LISTA_OFICIOS[i], gana: modo !== 'desvelo', llego: modo === 'desvelo' ? 30 : 8, bajas: 100, cayeron: todos, obras: [...LISTA_OBRAS], levanto: 3, juegos: [0, 1, 2], gente: 3, dia: `2026-12-${10 + i * 3 + ['noche', 'procesion', 'desvelo'].indexOf(modo)}` });
		for (const [i, mapa] of LISTA_MAPAS.entries()) juega(p, { mapa, reglas: { modo: 'noche', dureza: 'brava' }, oficio: LISTA_OFICIOS[2 + i], gana: true, llego: 8 }); expect(LISTA_LOGROS.filter((k) => !p.hoja.logros.includes(k))).toEqual([]);
		expect(cerca(llevaDe(p), nocheNueva('plaza', { modo: 'noche', dureza: 'normal' }, 'herrera'))).toBeNull();
	});
	test('siempre hay uno cerca para enseñar', () => { const p = progresoNuevo(); juega(p, { llego: 4, bajas: 30, cayeron: { tieso: 60, apurao: 20 } }); const c = cerca(llevaDe(p), { ...nocheNueva('plaza', { modo: 'noche', dureza: 'normal' }, 'herrera'), bajas: 82 })!; expect(c.k).toBe('cien'); expect([c.va, c.pide]).toEqual([82, 100]); });
	test('el final toca al completar los cuatro mapas, y una sola vez', () => { const p = progresoNuevo(); for (const mapa of LISTA_MAPAS) { expect(tocaFinal(p)).toBe(false); juega(p, { mapa, gana: true, llego: 8 }); } expect(tocaFinal(p)).toBe(true); p.hoja.final = true; expect(tocaFinal(p)).toBe(false); });
});

describe('ropa', () => {
	test('solo se pone lo ganado, y tocarla otra vez la quita', () => {
		const p = progresoNuevo(); expect(vestirse(p, 'herrera', { traje: 'marea' })).not.toBe(''); expect(p.hoja.ropa.herrera.traje).toBe(''); p.hoja.logros.push('capitan', 'cien'); expect(vestirse(p, 'herrera', { traje: 'marea' })).toBe(''); expect(vestirse(p, 'herrera', { espalda: 'tambor' })).toBe('');
		expect(equipoDe(p, 'herrera').ropa).toEqual({ traje: 'marea', espalda: 'tambor' }); expect(p.hoja.ropa.curandera.traje).toBe(''); vestirse(p, 'herrera', { traje: 'marea' }); expect(p.hoja.ropa.herrera.traje).toBe(''); vestirse(p, 'herrera', { espalda: '' }); expect(p.hoja.ropa.herrera.espalda).toBe('');
	});
	test('la ajena se lee sin creerle', () => { expect(equipoSano('herrera', { arma: 'mazo', ropa: { traje: 'invento', espalda: 'globos', mas: 1 } }).ropa).toEqual({ traje: '', espalda: 'globos' }); expect(equipoSano('herrera', { arma: 'mazo' })).not.toHaveProperty('ropa'); });
	test('lo guardado vuelve igual, y lo inventado no', () => {
		const p = progresoNuevo(); juega(p, { mapa: 'puerto', gana: true, llego: 8, cayeron: { capitan: 1, tieso: 3 }, dia: '2026-12-29' }); vestirse(p, 'pescador', { traje: 'marea' }); expect(progresoSano(JSON.parse(JSON.stringify(p)))).toEqual(p);
		const q = progresoSano({ ...p, hoja: { logros: ['capitan', 'nada'], visto: { tieso: -4, otro: 9, pala: 'x' }, con: ['nadie'], dias: { ultimo: '<b>', van: 1e9, mejor: -1 }, final: 'si', ropa: { herrera: { traje: 'oro', espalda: 'capa' } } } });
		expect(q.hoja).toMatchObject({ logros: ['capitan'], visto: {}, con: [], dias: { ultimo: '', van: 9999, mejor: 0 }, final: false }); expect(q.hoja.ropa.herrera).toEqual({ traje: '', espalda: '' }); expect(progresoSano({ v: 1 }).hoja.logros).toEqual([]); expect(ropero(['capitan']).trajes).toEqual(['marea']);
	});
});

describe('la noche del día', () => {
	test('es igual para todos y cambia cada día', () => {
		expect(nocheDelDia('2026-12-29')).toEqual(nocheDelDia('2026-12-29')); const a = [...Array(60)].map((_, i) => nocheDelDia(fechaDe(new Date(2027, 0, 1 + i)))); expect(new Set(a.map((q) => q.semilla)).size).toBe(60); expect(new Set(a.map((q) => q.mapa)).size).toBe(4); expect(new Set(a.map((q) => q.oficio)).size).toBe(6); expect(new Set(a.map((q) => q.reglas.modo)).size).toBe(2);
	});
	test('la fecha es la de quien juega', () => { expect(fechaDe(new Date(2027, 2, 5, 23, 59))).toBe('2027-03-05'); });
	test('cada día cuenta una vez y se guarda lo mejor', () => { const p = progresoNuevo(); juega(p, { dia: '2026-12-29', llego: 5 }); juega(p, { dia: '2026-12-29', llego: 3 }); expect(p.hoja.dias).toEqual({ ultimo: '2026-12-29', van: 1, mejor: 5 }); juega(p, { dia: '2026-12-30', llego: 2 }); expect(p.hoja.dias).toEqual({ ultimo: '2026-12-30', van: 2, mejor: 2 }); });
});

describe('el que anota', () => {
	const e = (q: Evento['q'], a = 0, b = 0, x = 0, z = 0): Evento => ({ q, a, b, x, y: 0, z }) as Evento;
	test('cuenta lo que hiciste tú y no lo de los demás', () => {
		const p = crearPartida(new Mundo(MAPAS.feria()), 3), yo = meter(p, 'Yo', 'curandera'), otro = meter(p, 'Otro', 'herrera'), a = new Anota(); a.empieza(p, yo); yo.x = yo.z = 0;
		a.evento(p, yo, e('muere', 1, LISTA_MUERTOS.indexOf('globero'))); a.evento(p, yo, e('prende', yo.id, 1)); a.evento(p, yo, e('prende', otro.id, 2)); a.evento(p, yo, e('pone', 0, 0, 1, 1)); a.evento(p, yo, e('pone', 0, 1, 30, 1)); a.evento(p, yo, e('tumba', otro.id)); a.evento(p, yo, e('levanta', otro.id, 0, 1, 0)); a.evento(p, yo, e('tumba', yo.id));
		p.fase = 'pelea'; p.farol.vida = p.farol.max * 0.4; a.tic(p); p.farol.vida = p.farol.max; a.tic(p); const n = a.cierra(p, yo); expect(n).toMatchObject({ cayeron: { globero: 1 }, juegos: [1], levanto: 1, caidas: 1, gente: 1, gana: false }); expect(n.obras).toEqual([LISTA_OBRAS[0]]); expect(n.farol).toBeCloseTo(0.4);
	});
	test('una noche seguida a medias no da los que piden la noche entera', () => { const p = crearPartida(new Mundo(MAPAS.plaza()), 3), yo = meter(p, 'Yo', 'herrera'), a = new Anota(); a.empieza(p, yo, '', true); p.fase = 'gana'; const l = cerrarNoche(progresoNuevo(), a.cierra(p, yo)); expect(l).not.toContain('depie'); expect(l).not.toContain('intacto'); });
});
test('el cuaderno habla de todos', () => { expect(Object.keys(CUADERNO).sort()).toEqual([...LISTA_MUERTOS].sort()); });
