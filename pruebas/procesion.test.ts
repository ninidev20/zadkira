// Procesión: la ruta, el vecino, quien carga el farol, los altares y la vuelta.
import { describe, expect, test } from 'bun:test';
import { Bot, MANOS } from '../src/nucleo/bot';
import { esJefe } from '../src/nucleo/datos';
import { empacar, desempacar } from '../src/juego/noche';
import { LISTA_MAPAS, MAPAS, Mundo } from '../src/nucleo/mundo';
import { sacarMuerto } from '../src/nucleo/muertos';
import { avanzar, crearPartida, jefeDeOleada, meter, oleadaDe, poner, puertasDe, QUIETO, total, type Entrada, type Partida } from '../src/nucleo/partida';
import { camino, campoA, enSuSitio, falta, FOGON, MARCHA, metaDe, pasoDe, rutaDe } from '../src/nucleo/procesion';
import { conAcuse, escribirEntradas, escribirFoto, Lee, leerEntradas, leerFoto } from '../src/red/cable';

const mundos = Object.fromEntries(LISTA_MAPAS.map((k) => [k, new Mundo(MAPAS[k]())])) as Record<string, Mundo>;
const nueva = (mapa = 'plaza', semilla = 7) => { const p = crearPartida(mundos[mapa], semilla, { modo: 'procesion', dureza: 'normal' }), j = meter(p, 'A', 'herrera'); return { p, j }; };
const tics = (p: Partida, n: number, e: Partial<Entrada> = {}) => { const j = p.jugadores[0]; for (let i = 0; i < n; i++) avanzar(p, new Map([[j.id, { ...QUIETO, ...(i ? { ...e, cargar: false } : e) }]])); };
/** Sale la marcha, sin nadie que estorbe. */
const sale = (p: Partida) => { p.reloj = 1; tics(p, 1); p.cola = []; p.sale = 1e6; };
const pegado = (p: Partida) => { const j = p.jugadores[0]; j.x = p.farol.x + 1; j.z = p.farol.z; };

describe('la ruta', () => {
	test('siete altares distintos, con tramos largos y piso libre', () => {
		for (const k of LISTA_MAPAS) for (let s = 0; s < 60; s++) {
			const { p } = nueva(k, s * 977), r = rutaDe(p.mundo.datos, p.semilla); expect(new Set(r).size).toBe(MARCHA.altares); expect(total(p)).toBe(8);
			for (let n = 1; n <= 8; n++) { p.oleada = n; const a = n === 1 ? p.farol : metaDe(p, n - 1), l = campoA(p.mundo, metaDe(p)).lejos(a.x, a.z); expect(l).toBeGreaterThan(9); expect(l).toBeLessThan(60); expect(puertasDe(p).length).toBeGreaterThan(0); }
		}
	});
	test('cada altar está en piso libre y la meta se alcanza caminando', () => { for (const k of LISTA_MAPAS) for (const a of mundos[k].datos.altares) { const q = { ...a }; expect(mundos[k].empujar(q, 0.38, true)).toBe(false); expect(campoA(mundos[k], a).lejos(0, 4)).toBeLessThan(60); } });
	test('el camino del piso llega hasta el altar sin meterse en paredes', () => { for (const k of LISTA_MAPAS) for (let s = 1; s < 20; s++) { const { p } = nueva(k, s), l = camino(p), m = metaDe(p), u = l[l.length - 1]; expect(Math.hypot(u.x - m.x, u.z - m.z)).toBeLessThan(1); for (const q of l) expect(mundos[k].empujar({ ...q }, 0.1, true)).toBe(false); } });
	test('el jefe del mapa espera en la vuelta y solo ahí', () => { for (const k of LISTA_MAPAS) { const { p } = nueva(k); for (let n = 1; n <= 8; n++) expect(!!jefeDeOleada(p, n)).toBe(n === 8); } });
});
describe('la marcha', () => {
	test('el vecino camina si lo acompañan y espera si lo dejan solo', () => {
		const { p, j } = nueva(); sale(p); pegado(p); const x = p.farol.x, z = p.farol.z; tics(p, 60); expect(Math.hypot(p.farol.x - x, p.farol.z - z)).toBeGreaterThan(1.1); expect(pasoDe(p)).toBe('anda');
		j.x = p.farol.x > 0 ? -19 : 19; j.z = -p.farol.z; const w = { ...p.farol }; tics(p, 60); expect(pasoDe(p)).toBe('espera'); expect(Math.hypot(p.farol.x - w.x, p.farol.z - w.z)).toBeLessThan(0.05);
	});
	test('con un muerto encima no se atreve, y cuando cae sigue', () => { const { p } = nueva(); sale(p); pegado(p); const z = sacarMuerto(p, 'lapidao', 0, p.farol.x + 1.2, p.farol.z + 1.2); z.sale = 0; z.congela = 9999; expect(pasoDe(p)).toBe('miedo'); p.muertos = []; expect(pasoDe(p)).toBe('anda'); });
	test('llega, prende el altar, todos descansan y se recogen las obras con sus clavos', () => {
		const { p, j } = nueva(); j.clavos = 500; expect(poner(p, j, 'torreta', j.x + 2, j.z, 0)).toBe(true); const c = j.clavos; sale(p); j.limpio = 1e6; let n = 0; const meta = { ...metaDe(p) };
		while (p.oleada === 1 && n++ < 60 * 90) { pegado(p); tics(p, 1); } expect(p.oleada).toBe(2); expect(p.fase).toBe('prepara'); expect(p.muertos).toHaveLength(0); expect(p.obras.filter((o) => o.clase === 'torreta')).toHaveLength(0); expect(j.clavos).toBeGreaterThan(c + 65); expect(Math.hypot(p.farol.x - meta.x, p.farol.z - meta.z)).toBeLessThan(0.01); expect(n / 60).toBeGreaterThan(MARCHA.prende / 60 + 5);
	});
	test('con tres encima el altar no avanza', () => { const { p } = nueva(); sale(p); Object.assign(p.farol, metaDe(p)); const l = [0, 1, 2].map((i) => { const z = sacarMuerto(p, 'tieso', 0, p.farol.x + Math.sin(i * 2) * 1.6, p.farol.z + Math.cos(i * 2) * 1.6); z.sale = 0; return z; }); for (let i = 0; i < 40; i++) { for (const z of l) z.congela = 9; tics(p, 1); } expect(p.farol.prende).toBe(0); p.muertos = []; tics(p, 40); expect(p.farol.prende).toBe(40); });
	test('si se acaba la fila, siguen llegando de a poco', () => { const { p, j } = nueva(); sale(p); p.sale = 1; j.x = 19; j.z = 19; tics(p, 60 * 20); expect(p.muertos.length + p.cola.length).toBeGreaterThan(1); });
});
describe('cargar el farol', () => {
	const toma = () => { const { p, j } = nueva(); sale(p); pegado(p); tics(p, 1, { cargar: true }); return { p, j }; };
	test('de cerca se toma y se devuelve; de lejos no, ni en la preparación', () => { const { p, j } = toma(); expect(p.farol.lleva).toBe(j.id); tics(p, 1, { cargar: true }); expect(p.farol.lleva).toBe(0); j.x = p.farol.x + 6; tics(p, 1, { cargar: true }); expect(p.farol.lleva).toBe(0); const o = nueva(); pegado(o.p); tics(o.p, 1, { cargar: true }); expect(o.p.farol.lleva).toBe(0); });
	test('el farol va con quien lo lleva, que camina más lento y no pega', () => { const { p, j } = toma(), z = sacarMuerto(p, 'tieso', 0, j.x, j.z - 1); z.sale = 0; z.congela = 9999; const v = z.vida; tics(p, 60, { atacar: true, segundo: true, obra: 1 }); expect(z.vida).toBe(v); expect(p.obras.filter((o) => o.clase === 'barricada')).toHaveLength(0); p.muertos = []; const x = j.x, w = j.z; tics(p, 60, { z: 1 }); const d = Math.hypot(j.x - x, j.z - w); expect(d).toBeGreaterThan(2); expect(d).toBeLessThan(3.2); expect(p.farol.x).toBeCloseTo(j.x, 5); });
	test('alzarlo los aparta y tarda en volver', () => { const { p, j } = toma(), z = sacarMuerto(p, 'tieso', 0, j.x, j.z - 1.5); z.sale = 0; tics(p, 1, { habilidad: true }); expect(z.aturde).toBeGreaterThan(20); expect(p.farol.alza).toBeGreaterThan(FOGON.cada - 5); z.aturde = 0; tics(p, 5, { habilidad: true }); expect(z.aturde).toBe(0); });
	test('si tumban a quien lo lleva, el vecino lo recoge', () => { const { p, j } = toma(); j.derribo = 600; tics(p, 1); expect(p.farol.lleva).toBe(0); });
	test('si se apaga, se pierde', () => { const { p } = toma(); p.farol.vida = 0; tics(p, 1); expect(p.fase).toBe('pierde'); });
});
describe('la vuelta', () => {
	const vuelta = () => { const { p, j } = nueva(); p.oleada = 8; p.arma = undefined; Object.assign(p.farol, metaDe(p, 7)); p.reloj = 1; tics(p, 1); p.cola = []; j.limpio = 1e9; return { p, j }; };
	test('hay que dejarlo en su sitio y tumbar al jefe, en cualquier orden', () => {
		const { p } = vuelta(), z = sacarMuerto(p, 'pala', 0); z.sale = 1e6; Object.assign(p.farol, metaDe(p)); tics(p, MARCHA.prende + 5); expect(enSuSitio(p)).toBe(true); expect(p.farol.x).toBe(0); expect(p.fase).toBe('pelea'); p.muertos = []; tics(p, 1); expect(p.fase).toBe('gana');
		const o = vuelta(); tics(o.p, 120); expect(o.p.fase).toBe('pelea'); Object.assign(o.p.farol, metaDe(o.p)); tics(o.p, MARCHA.prende + 5); expect(o.p.fase).toBe('gana');
	});
	test('dos compañeros llegan hasta el final en Tranquila, en todos los mapas', () => { for (const k of LISTA_MAPAS) { const p = crearPartida(mundos[k], 100, { modo: 'procesion', dureza: 'tranquila' }), l = (['herrera', 'electricista'] as const).map((o, i) => new Bot(meter(p, 'b' + i, o, true).id, MANOS.normal, i)); while (p.fase !== 'gana' && p.fase !== 'pierde' && p.t < 60 * 60 * 20) avanzar(p, new Map(l.map((b) => [b.id, b.decidir(p)]))); expect(p.fase).toBe('gana'); expect(p.t / 3600).toBeGreaterThan(3); } });
	test('la misma semilla da la misma marcha', () => { const corre = () => { const p = crearPartida(mundos.plaza, 42, { modo: 'procesion', dureza: 'normal' }), b = new Bot(meter(p, 'A', 'herrera', true).id, MANOS.normal); for (let i = 0; i < 5000; i++) avanzar(p, new Map([[b.id, b.decidir(p)]])); return [p.oleada, p.farol.x, p.farol.vida, p.muertos.length, p.jugadores[0].bajas]; }; expect(corre()).toEqual(corre()); });
});
describe('guardar y viajar', () => {
	test('la noche a medias vuelve con el farol en el altar que tocaba', () => { const { p, j } = nueva('puerto', 31); p.oleada = 4; p.arma = undefined; const g = JSON.parse(JSON.stringify(empacar(p, j))), r = desempacar(g, (m) => mundos[m])!; expect(r.p.farol.x).toBe(metaDe(p, 3).x); expect(r.p.farol.z).toBe(metaDe(p, 3).z); expect(oleadaDe(r.p)).toEqual(oleadaDe(p)); });
	test('el farol y el botón de cargar viajan', () => { const { p, j } = nueva(); sale(p); pegado(p); tics(p, 3, { cargar: true }); p.farol.prende = 77; const r = new Lee(conAcuse(p.t, 0, escribirFoto(p, [], false))); r.u8(); const f = leerFoto(r); expect(f.farol.lleva).toBe(j.id); expect(f.farol.prende).toBe(77); expect(f.farol.x).toBeCloseTo(p.farol.x, 1); const l = new Lee(escribirEntradas([{ n: 1, e: { ...QUIETO, cargar: true } }, { n: 2, e: QUIETO }])); l.u8(); const o = leerEntradas(l); expect(o.map((q) => !!q.e.cargar)).toEqual([true, false]); });
	test('la distancia que falta baja al andar', () => { const { p } = nueva(); sale(p); pegado(p); const a = falta(p); for (let i = 0; i < 240; i++) { pegado(p); tics(p, 1); } expect(falta(p)).toBeLessThan(a - 3); });
	test('sin marcha, el farol sigue en su pedestal', () => { const p = crearPartida(mundos.plaza, 3); expect(enSuSitio(p)).toBe(true); expect([p.farol.x, p.farol.z]).toEqual([0, 0]); expect(esJefe('pala')).toBe(true); });
});
