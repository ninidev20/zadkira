// Lo que se puede saber del sonido sin parlantes: que no sature, que esté afinado y que cada voz sea distinta.
import { describe, expect, test } from 'bun:test';
import { centro, medio, mezclar, pico } from '../herramientas/oir';
import { BASE, notasDe, queToca, TEMAS, type ClaveTema } from '../src/juego/musica';
import { fabricar, LAZOS, SONIDOS } from '../src/juego/sonido';
import { MAPAS, Mundo } from '../src/nucleo/mundo';
import { crearPartida, meter } from '../src/nucleo/partida';
const LISTA = Object.keys(TEMAS) as ClaveTema[], PERCUSION = ['bombo', 'caja', 'maraca', 'clave', 'platillo'];

describe('la música', () => {
	test('cada capa toca un sonido que existe y sus compases miden lo que dicen', () => { for (const k of LISTA) for (const c of TEMAS[k].capas) { expect(SONIDOS).toContain(c.ins); expect(c.ins in BASE || PERCUSION.includes(c.ins)).toBe(true); for (const p of c.pat) { expect(p).toHaveLength(TEMAS[k].pasos); expect(p).toMatch(c.ins in BASE ? /^[.0-9a-c]+$/ : /^[.xo]+$/); } } });
	test('todas las notas caen en la escala y ninguna grabación se estira de más', () => { for (const k of LISTA) { const t = TEMAS[k]; for (let p = 0; p < t.pasos * 8; p++) for (const n of notasDe(t, p, 1)) if (n.ins in BASE) { expect(t.escala).toContain((((n.semi - t.raiz) % 12) + 12) % 12); expect(n.tono).toBeGreaterThan(0.33); expect(n.tono).toBeLessThan(4.1); } } });
	test('con más peligro suenan más cosas, y en calma algo suena', () => { for (const k of LISTA) { const l = [0, 0.35, 1].map((f) => { let n = 0; for (let p = 0; p < TEMAS[k].pasos * 8; p++) n += notasDe(TEMAS[k], p, f).length; return n; }); expect(l[0]).toBeGreaterThan(20); expect(l[1]).toBeGreaterThan(l[0]); expect(l[2]).toBeGreaterThan(l[1]); } });
	test('ningún tema satura al volumen de fábrica y todos quedan parejos', () => { const m = LISTA.map((k) => { const d = mezclar(k, 1); expect(pico(d) * 0.5 ** 2 * 0.75).toBeLessThan(0.6); return medio(d); }); expect(Math.max(...m) / Math.min(...m)).toBeLessThan(1.35); });
	test('el tema sigue al mapa, a la marcha y al jefe, y el farol malo aprieta', () => {
		const p = crearPartida(new Mundo(MAPAS.puerto()), 3); meter(p, 'A', 'herrera'); expect(queToca(p, 'puerto', null, 0)).toEqual({ tema: 'puerto', fuerza: 0.12 }); p.fase = 'pelea'; const a = queToca(p, 'puerto', null, 0).fuerza; p.farol.vida = 100; expect(queToca(p, 'puerto', null, 0).fuerza).toBeGreaterThan(a + 0.2); expect(queToca(p, 'puerto', 'capitan', 0).tema).toBe('capitan');
		p.reglas = { modo: 'procesion', dureza: 'normal' }; expect(queToca(p, 'puerto', null, 9).tema).toBe('marcha'); expect(queToca(p, 'puerto', null, 99).fuerza).toBe(1);
	});
	test('los instrumentos están afinados', () => {
		// Cuenta cruces por cero de la fundamental, filtrada: basta para saber si la grabación es la nota que dice BASE.
		for (const n of ['marimba', 'flauta', 'tuba', 'bajo']) { const f = 220 * 2 ** (BASE[n] / 12), d = fabricar(n), a = Math.floor(0.05 * 32000), b = Math.floor(0.3 * 32000); let mejor = 0, hz = 0; for (let q = f * 0.94; q < f * 1.06; q += f * 0.0025) { let s = 0, c = 0; for (let i = a; i < b; i++) { s += d[i] * Math.sin((i / 32000) * q * 6.28319); c += d[i] * Math.cos((i / 32000) * q * 6.28319); } const e = Math.hypot(s, c); if (e > mejor) { mejor = e; hz = q; } } expect(Math.abs(1200 * Math.log2(hz / f))).toBeLessThan(18); }
		const d = fabricar('cuerda'); let mejor = 0, n = 0; for (let l = 120; l < 180; l++) { let s = 0; for (let i = 2000; i < 6000; i++) s += d[i] * d[i + l]; if (s > mejor) { mejor = s; n = l; } } expect(Math.abs(32000 / n - 220)).toBeLessThan(2.5);
	});
});
describe('las voces y el fondo', () => {
	test('cada clase de muerto tiene una voz que no se confunde', () => { const l = ['gemido', 'jadeo', 'susurro', 'arrastra', 'rasca', 'burbuja'].map((n) => { const d = fabricar(n); return { n, c: centro(d), s: d.length }; }); for (const [i, a] of l.entries()) for (const b of l.slice(i + 1)) expect(Math.abs(Math.log2(a.c / b.c)) > 0.4 || Math.max(a.s, b.s) / Math.min(a.s, b.s) > 1.5).toBe(true); });
	test('lo que se repite no tiene costura', () => { for (const n of LAZOS) { const d = fabricar(n); let salto = 0; for (let i = 1; i < d.length; i++) salto = Math.max(salto, Math.abs(d[i] - d[i - 1])); expect(Math.abs(d[0] - d[d.length - 1])).toBeLessThanOrEqual(salto); } });
	test('ningún sonido trae ruido raro: sin NaN, sin pasarse y con principio y fin suaves', () => { for (const n of SONIDOS) { const d = fabricar(n); expect(d.every((x) => Number.isFinite(x) && Math.abs(x) <= 0.93)).toBe(true); expect(medio(d)).toBeGreaterThan(0.02); if (!LAZOS.includes(n)) expect(Math.abs(d[d.length - 1])).toBeLessThan(0.02); } });
});
