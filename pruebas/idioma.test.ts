// Que nada se quede en español cuando se juega en inglés.
import { afterEach, describe, expect, test } from 'bun:test';
import { Glob } from 'bun';
import { dice, enCodigo, enHoja, frases } from '../herramientas/traducir';
import { cual, f, hablar, t } from '../src/idioma/idioma';
import { INGLES } from '../src/idioma/ingles';
import { OFICIOS } from '../src/nucleo/datos';
import { MODOS, DUREZAS, SENAS } from '../src/nucleo/modos';

const R = `${import.meta.dir}/../src/`, parece = (x: string) => /[a-záéíóúñ]{2}/i.test(x) && (/^[A-ZÁÉÍÓÚÑ¿¡]/.test(x) || /[a-záéíóúñ] [a-záéíóúñ]/i.test(x));
/** Texto que no se lee en pantalla, o que es igual en los dos idiomas. */
const APARTE = /^([AXY]$|Zadkira|NiniDev20$|Español|English|Escape|Select|RT|LT|RB|LB|Shift|Ctrl|Alt|Enter|Space|Tab|Num |Key[A-Z]|Digit|Arrow|POST|GET|NFC|NFD|ZADKIRA1|Sin WebGL|Mac|\(|http|[a-z-]+:)/;
afterEach(() => hablar('es'));

describe('idioma', () => {
	test('todo lo que se ve en las hojas está en inglés', async () => {
		const falta = new Set<string>(); for (const h of new Glob('*.svelte').scanSync(`${R}interfaz`)) { const q = enHoja(await Bun.file(`${R}interfaz/${h}`).text(), INGLES); for (const x of [...q.textos, ...q.quizas.filter(parece)]) if (!(x in INGLES) && !APARTE.test(x) && !/^[a-z0-9 .:#%-]+$/.test(x)) falta.add(`${h}: ${x}`); }
		expect([...falta]).toEqual([]);
	});
	test('los avisos, la guía y todo lo que tiene nombre también', async () => {
		const falta = new Set<string>(); for (const h of ['juego/juego.svelte.ts', 'juego/guia.ts', 'juego/teclas.ts', 'red/linea.ts', 'interfaz/iconos.ts', ...['datos', 'modos', 'mundo', 'juegos', 'progreso', 'partida', 'obras', 'mejoras', 'logros', 'cuaderno', 'ropa', 'armas'].map((x) => `nucleo/${x}.ts`)]) { const q = frases(await Bun.file(R + h).text()); for (const x of [...q.con.map((c) => c.k).filter(dice), ...q.sueltos].filter(parece)) if (!(x in INGLES) && !APARTE.test(x)) falta.add(`${h}: ${x}`); }
		expect([...falta]).toEqual([]);
	});
	test('las frases llevan los mismos datos y no quedó nada en español', () => {
		for (const [k, v] of Object.entries(INGLES)) { const datos = (s: string) => (s.match(/\{\d+\}/g) ?? []).sort().join(); expect(`${k} ${datos(v)}`).toBe(`${k} ${datos(k)}`); expect(v.trim().length).toBeGreaterThan(0); expect(v).not.toMatch(/[áéíóúñ¿¡]/i); }
	});
	test('los nombres caben donde van', () => {
		for (const k of Object.values(OFICIOS)) expect(INGLES[k.nombre].length).toBeLessThanOrEqual(12); for (const q of [MODOS, DUREZAS]) for (const m of Object.values(q)) expect(INGLES[m.nombre].length).toBeLessThanOrEqual(10); for (const s of Object.values(SENAS)) { expect(INGLES[s.nombre].length).toBeLessThanOrEqual(18); expect(INGLES[s.que].length).toBeLessThanOrEqual(46); }
	});
	test('se cambia sin recargar y lo que no conoce sale igual', () => {
		expect(hablar('en')).toBe('en'); expect(t('Listo')).toBe('Done'); expect(t('normal')).toBe('normal'); expect(t('brava')).toBe('fierce'); expect(t('Beto')).toBe('Beto'); expect(t(4)).toBe(4); expect(t('')).toBe('');
		const n = 3, d = 'La Feria'; expect(f`Marca nueva en ${d}: campanada ${n}.`).toBe('New record in The Fair: bell 3.'); expect(f`${'Listo'} y ${n}`).toBe('Done y 3');
		hablar('es'); expect(t('Listo')).toBe('Listo'); expect(f`Marca nueva en ${d}: campanada ${n}.`).toBe('Marca nueva en La Feria: campanada 3.'); expect(cual('en')).toBe('en');
	});
	test('al compilar, una hoja pide sus textos y el código solo sus frases', () => {
		const h = enHoja("<script lang=\"ts\">let n = 2;</script><p title=\"Listo\">Quedan {n > 1 ? `${n} más` : 'pocos'}. <b>{n}</b></p>", {}).hoja; expect(h).toContain('title={__t("Listo")}'); expect(h).toContain("{__f`Quedan ${n > 1 ? __f`${n} más` : 'pocos'}.`}"); expect(h).toContain('<b>{__t(n)}</b>');
		expect(enCodigo('const a = `Llegó ${x}`, b = `w:${y}px`;', { 'Llegó {0}': '{0} is here' })).toBe('const a = __f`Llegó ${x}`, b = `w:${y}px`;');
	});
});
