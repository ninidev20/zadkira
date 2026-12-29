// El primer rato: la guía, las teclas, la noche a medias, la copia y la mano izquierda.
import { describe, expect, test } from 'bun:test';
import { acomodar, choca, REDONDAS, type Pieza } from '../src/juego/acomodo';
import { leerCopia, sacarCopia } from '../src/juego/ajustes';
import { NADA, PASOS, toca } from '../src/juego/guia';
import { desempacar, empacar } from '../src/juego/noche';
import { ACCIONES, cambiarTecla, LISTA_ACCIONES, letraDe, letrasSanas, mapaDe, nombreTecla, teclaDe, teclasSanas } from '../src/juego/teclas';
import { Bot, MANOS } from '../src/nucleo/bot';
import { LISTA_OFICIOS, OFICIOS } from '../src/nucleo/datos';
import { LISTA_MAPAS, MAPAS, Mundo, type ClaveMapa } from '../src/nucleo/mundo';
import { avanzar, crearPartida, meter } from '../src/nucleo/partida';
import { progresoNuevo } from '../src/nucleo/progreso';
const mundos = Object.fromEntries(LISTA_MAPAS.map((k) => [k, new Mundo(MAPAS[k]())])) as Record<ClaveMapa, Mundo>, mundo = (k: ClaveMapa) => mundos[k];

describe('la guía', () => {
	test('va paso a paso y salta lo que ya se hizo', () => { expect(toca(NADA, 0)).toBe(0); expect(toca({ ...NADA, anduvo: 5 }, 0)).toBe(1); expect(toca({ ...NADA, anduvo: 5, miro: 2, puso: 1 }, 0)).toBe(3); expect(toca({ anduvo: 9, miro: 9, puso: 1, suena: true, tumbo: 5, segundo: true, habilidad: true, esquivo: true, aguanto: true }, 0)).toBe(PASOS.length); });
	test('cada paso cabe en su letrero, con cualquier clase y aparato', () => { for (const q of PASOS) for (const a of ['teclado', 'tactil', 'control'] as const) for (const o of LISTA_OFICIOS) { const t = q.dice(a, o, () => 'Espacio', [OFICIOS[o].segundo, OFICIOS[o].habilidad]); expect(t.length).toBeGreaterThan(8); expect(t.length).toBeLessThanOrEqual(84); expect(t).not.toMatch(/undefined/); } });
});
describe('teclas', () => {
	test('cambiar una que ya es de otra las intercambia', () => { let t = cambiarTecla({}, 'habilidad', 'KeyR'); expect(teclaDe(t, 'habilidad')).toBe('KeyR'); expect(teclaDe(t, 'recarga')).toBe('KeyQ'); expect(mapaDe(t).KeyR).toBe('habilidad'); t = cambiarTecla(t, 'habilidad', 'KeyQ'); expect(t).toEqual({}); });
	test('nunca queda una acción sin tecla ni dos con la misma', () => { let t = {}; const l = ['KeyE', 'KeyW', 'Space', 'ShiftLeft', 'KeyC', 'ArrowUp', 'KeyQ']; for (let i = 0; i < 200; i++) { t = cambiarTecla(t, LISTA_ACCIONES[(i * 7) % LISTA_ACCIONES.length], l[(i * 5) % l.length]); expect(new Set(LISTA_ACCIONES.map((a) => teclaDe(t, a))).size).toBe(LISTA_ACCIONES.length); const m = mapaDe(t); for (const a of LISTA_ACCIONES) expect(m[teclaDe(t, a)]).toBe(a); } });
	test('Escape, P y los números no se dan', () => { for (const c of ['Escape', 'KeyP', 'Digit2', 'F5']) expect(cambiarTecla({}, 'esquiva', c)).toEqual({}); expect(teclasSanas({ esquiva: 'Escape', arriba: 9, zzz: 'KeyC' })).toEqual({}); expect(teclasSanas({ esquiva: 'KeyW' })).toEqual({}); expect(teclasSanas({ esquiva: 'KeyJ' })).toEqual({ esquiva: 'KeyJ' }); });
	test('el letrero dice la letra del teclado de quien juega', () => {
		expect(letraDe({ code: 'KeyQ', key: 'a' })).toBe('A'); expect(letraDe({ code: 'Semicolon', key: 'ñ' })).toBe('Ñ'); for (const e of [{ code: 'KeyR', key: 'R', shiftKey: true }, { code: 'KeyQ', key: '@', altKey: true }, { code: 'BracketLeft', key: 'Dead' }, { code: 'Space', key: ' ' }, { code: 'Enter', key: 'Enter' }]) expect(letraDe(e)).toBe('');
		expect(nombreTecla('KeyQ', { KeyQ: 'A' })).toBe('A'); expect(nombreTecla('KeyQ')).toBe('Q'); expect(letrasSanas({ KeyQ: 'A', KeyW: 9, Space: 'x', KeyE: 'larguísima' })).toEqual({ KeyQ: 'A' }); expect(letrasSanas(null)).toEqual({});
	});
	test('la guía dice la tecla del poder corto, también si la cambian', () => { const q = PASOS.find((x) => x.k === 'segundo')!, dice = (t: Record<string, string>) => q.dice('teclado', 'herrera', (a) => nombreTecla(teclaDe(t, a as 'segundo')), ['Yunque', 'x']); expect(dice({})).toBe('Yunque: F o clic derecho'); expect(dice({ segundo: 'KeyZ' })).toBe('Yunque: Z o clic derecho'); });
	test('todas tienen nombre corto', () => { for (const a of LISTA_ACCIONES) expect(nombreTecla(ACCIONES[a].base).length).toBeLessThanOrEqual(8); });
});
describe('la noche a medias', () => {
	const juega = (modo: 'noche' | 'desvelo') => { const p = crearPartida(mundos.puerto, 12, { modo, dureza: 'tranquila' }), yo = meter(p, 'Ana', 'herrera'), b = meter(p, 'Voltio', 'electricista', true), l = [yo, b].map((j) => new Bot(j.id, MANOS.buena, 3)); while (p.oleada < 3 && p.fase !== 'pierde') avanzar(p, new Map(l.map((q) => [q.id, q.decidir(p)]))); expect(p.fase).toBe('prepara'); return { p, yo }; };
	test('se guarda, se lee y sigue igual', () => { for (const modo of ['noche', 'desvelo'] as const) { const { p, yo } = juega(modo), g = JSON.parse(JSON.stringify(empacar(p, yo))), r = desempacar(g, mundo)!; expect(r).not.toBeNull(); expect(r.yo.nombre).toBe('Ana'); expect(r.p.oleada).toBe(3); expect(r.p.reglas).toEqual(p.reglas); expect(r.p.mundo.datos.id).toBe('puerto'); expect(r.yo.clavos).toBe(yo.clavos); expect(r.yo.mejoras).toEqual(yo.mejoras); expect(r.p.obras.length).toBe(p.obras.length); expect(r.p.jugadores.map((j) => j.bot)).toEqual([false, true]);
		const corre = (q: typeof p) => { const l = q.jugadores.map((j) => new Bot(j.id, MANOS.normal, 5)); for (let i = 0; i < 60 * 25; i++) avanzar(q, new Map(l.map((b) => [b.id, b.decidir(q)]))); return q; }; const x = corre(r.p); expect(x.t).toBe(g.t + 60 * 25); expect(x.muertos.length + x.jugadores.reduce((a, j) => a + j.bajas, 0)).toBeGreaterThan(0); } });
	test('lo roto no abre nada raro', () => { const { p, yo } = juega('noche'), g = () => JSON.parse(JSON.stringify(empacar(p, yo))); for (const [k, v] of [['v', 9], ['mapa', 'luna'], ['jugadores', []], ['oleada', 'x'], ['yo', 999], ['farol', null], ['obras', 3]] as const) expect(desempacar({ ...g(), [k]: v }, mundo)).toBeNull(); expect(desempacar(null, mundo)).toBeNull(); expect(desempacar('hola', mundo)).toBeNull(); const m = g(); m.jugadores[0].equipo = { arma: 'bomba', nivel: 99 }; m.jugadores[0].vida = 1e12; const r = desempacar(m, mundo)!; expect(r.yo.equipo.arma).toBe('mazo'); expect(r.yo.vida).toBeLessThanOrEqual(1e6); });
});
test('la copia va y vuelve, y una cortada no borra nada', () => { const p = progresoNuevo(); p.hierro = 321; p.xp.curandera = 80; const t = sacarCopia(p); expect(leerCopia(t)).toEqual(p); expect(leerCopia('  ' + t + '\n')).toEqual(p); for (const m of [t.slice(0, -9), 'hola', '', 'ZADKIRA1.e30=']) expect(leerCopia(m)).toBeNull(); });
describe('mano izquierda', () => { for (const [w, h] of [[320, 568], [390, 844], [568, 320], [844, 390], [1024, 768]]) test(`${w}×${h}`, () => { const s = acomodar(w, h, true, undefined, true), l: Pieza[] = ['vida', 'farol', 'pausa', 'clavos', 'oleada', 'palanca', 'atacar', 'segundo', 'habilidad', 'esquivar', 'recargar', 'obras', 'aviso', 'listo', 'obra1', 'obra2', 'obra3', 'voltear'], malas: string[] = []; expect(s.atacar.x + s.atacar.w).toBeLessThan(w / 2); expect(s.palanca.x).toBeGreaterThan(w / 2); expect(s.obra1.x).toBeLessThan(s.obra3.x); for (const [i, a] of l.entries()) { const q = s[a]; if (q.x < 0 || q.x + q.w > w || q.y + q.h > h) malas.push(a); for (const b of l.slice(i + 1)) if (choca(q, s[b], REDONDAS.includes(a), REDONDAS.includes(b))) malas.push(`${a} con ${b}`); } expect(malas).toEqual([]); }); });
describe('una acción nueva', () => { test('si su tecla ya era de otra, busca una libre y no borra las tuyas', () => { const r = teclasSanas({ esquiva: 'KeyC' }); expect(r.esquiva).toBe('KeyC'); expect(teclaDe(r, 'cargar')).toBe('KeyV'); }); });
