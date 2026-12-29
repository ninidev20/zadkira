// El Cafetal: las matas que tapan la vista, el que se esconde, el que cubre, el Reflector y La Tulivieja.
import { describe, expect, test } from 'bun:test';
import { Bot, MANOS } from '../src/nucleo/bot';
import { ESCONDE, REFLECTOR, TOLDO, type ClaseMuerto } from '../src/nucleo/datos';
import { LLANTO, SALTO } from '../src/nucleo/jefe';
import { sacarMuerto } from '../src/nucleo/muertos';
import { MAPAS, Mundo } from '../src/nucleo/mundo';
import { avanzar, crearPartida, golpear, meter, poner, QUIETO, type Entrada } from '../src/nucleo/partida';
import { herir } from '../src/nucleo/pelea';

const mundo = new Mundo(MAPAS.cafetal());
function lab(s = 7) {
	const p = crearPartida(mundo, s), j = meter(p, 'A', 'electricista'); p.fase = 'pelea'; p.cola = [{ clase: 'tieso', puerta: 0 }]; p.sale = 1e9; j.x = 0; j.z = 14; j.giro = 0;
	return { p, j, z: (x: number, w: number, c: ClaseMuerto = 'tieso') => { const m = sacarMuerto(p, c, 0, x, w); m.sale = 0; m.vida = m.vidaMax = 5000; m.dolio = -999; return m; }, corre: (n: number, e: Partial<Entrada> = {}) => { const l: string[] = []; for (let i = 0; i < n; i++) { avanzar(p, new Map([[j.id, { ...QUIETO, giro: j.giro, ...e }]])); l.push(...p.eventos.map((q) => q.q)); } return l; } };
}
const mata = mundo.datos.cajas.find((c) => c.pieza === 'mata' && c.z0 > 0)!, mx = (mata.x0 + mata.x1) / 2, mz = (mata.z0 + mata.z1) / 2;

describe('las matas', () => {
	test('tapan el paso y la vista, pero los tiros las cruzan', () => {
		const q = { x: mx, z: mz }; expect(mundo.empujar(q, 0.38, true)).toBe(true); expect(mundo.ve(mx, mz + 2, mx, mz - 2)).toBe(false);
		expect(mundo.rayo(mx, 1, mz + 2, 0, 0, -1, 4).caja).toBeNull(); expect(mundo.rayo(mx, 1, mz + 2, 0, 0, -1, 4, true).caja?.pieza).toBe('mata');
		const l = lab(), z = l.z(mx, mz - 1.6); z.congela = 9999; l.j.x = mx; l.j.z = mz + 1.8; l.corre(30, { atacar: true }); expect(z.vida).toBeLessThan(5000);
	});
	test('hay cuatro hileras o más y siempre queda por dónde pasar', () => { expect(new Set(mundo.datos.cajas.filter((c) => c.pieza === 'mata').map((c) => c.z0)).size).toBeGreaterThan(4); });
});
describe('el Matojo', () => {
	test('se hace mata si lo miran y corre cuando no', () => {
		const l = lab(), z = l.z(0, 5, 'matojo'); l.corre(40); expect(z.oculto).toBe(true); expect(Math.hypot(z.x, z.z - 5)).toBeLessThan(0.6);
		l.j.giro = Math.PI; const antes = z.z; l.corre(60); expect(z.oculto).toBe(false); expect(Math.abs(z.z - antes)).toBeGreaterThan(1.5);
	});
	test('de cerca, golpeado o cansado de esperar, se le acaba el disfraz', () => {
		const a = lab(), z = a.z(0, 14 - ESCONDE.cerca + 0.6, 'matojo'); a.corre(3); expect(z.oculto).toBe(false);
		const b = lab(), y = b.z(0, 5, 'matojo'); b.corre(20); expect(y.oculto).toBe(true); herir(b.p, y, 10, b.j, { ix: 0, iz: 0, aturde: 0, congela: 0, tipo: 3 }); b.corre(2); expect(y.oculto).toBe(false);
		const c = lab(), x = c.z(0, 5, 'matojo'); c.corre(ESCONDE.aguanta + 30); expect(x.oculto).toBe(false);
	});
});
describe('el Toldero', () => {
	test('a los de abajo les duele la mitad, a él no, y aturdido no cubre a nadie', () => {
		const pega = (x: number, cubre: boolean, quien: ClaseMuerto = 'tieso', aturde = 0) => { const l = lab(), z = l.z(x, 6, quien); if (cubre) l.z(0, 6, 'toldero').aturde = aturde; const v = z.vida; golpear(l.p, l.j, z.x, z.z, 0.3, 100, 0, 0, 1); return v - z.vida; };
		const solo = pega(1, false); expect(pega(1, true) / solo).toBeCloseTo(TOLDO.deja, 2); expect(pega(1, true, 'tieso', 60) / solo).toBeCloseTo(1, 2); expect(pega(TOLDO.radio + 1, true) / solo).toBeCloseTo(1, 2); expect(pega(0, false, 'toldero')).toBeGreaterThan(solo * 0.9);
	});
});
describe('el Reflector', () => {
	test('a quien alumbra le duele más, va lento y no se esconde', () => {
		const pon = () => { const l = lab(); l.j.clavos = 999; l.j.z = 16; expect(poner(l.p, l.j, 'reflector', 0, 13, 0)).toBe(true); l.j.z = 14; l.j.x = 2; return l; }, l = pon(), z = l.z(0, 7), f = l.z(9, 13); l.corre(12); expect(z.alumbra).toBeGreaterThan(0); expect(f.alumbra).toBe(0);
		const v = z.vida, w = f.vida; golpear(l.p, l.j, z.x, z.z, 0.3, 100, 0, 0, 1); golpear(l.p, l.j, f.x, f.z, 0.3, 100, 0, 0, 1); expect((v - z.vida) / (w - f.vida)).toBeCloseTo(REFLECTOR.duele, 2);
		const m = pon(), o = m.z(0, 6, 'matojo'); m.j.x = 0; m.corre(30); expect(o.oculto).toBe(false);
		const anda = (luz: boolean) => { const q = luz ? pon() : lab(), t = q.z(0, 4); if (!luz) q.j.x = 2; const a = { x: t.x, z: t.z }; q.corre(50); return Math.hypot(t.x - a.x, t.z - a.z); }; expect(anda(true)).toBeLessThan(anda(false) * 0.85);
	});
	test('caben cuatro y no más', () => { const l = lab(); l.j.clavos = 9999; const puestos = [[-4, 12], [0, 12], [-2, 16], [2, 16], [0, 18]].map(([x, z]) => { l.j.x = x; l.j.z = z + 1.6; return poner(l.p, l.j, 'reflector', x, z, 0); }); expect(puestos).toEqual([true, true, true, true, false]); });
});
describe('La Tulivieja', () => {
	const pelea = () => { const l = lab(4), t = sacarMuerto(l.p, 'tuli', 0, 0, 10); t.sale = 0; t.descansa = 9999; t.giro = Math.PI; l.j.oficio = 'herrera'; return { ...l, t }; };
	test('el llanto pega en el aro y pegado a ella no', () => {
		const llora = (d: number) => { const l = pelea(); l.j.x = -d; l.j.z = 10; l.t.plan = 3; l.t.pt = 0; l.j.vida = 150; const e: string[] = []; for (let i = 0; i < 45; i++) { l.j.limpio = 0; e.push(...l.corre(1)); } expect(e).toContain('llora'); return 150 - l.j.vida; };
		expect(llora(2)).toBe(0); expect(llora(7)).toBeGreaterThan(15); expect(llora(LLANTO.r + 0.6)).toBe(0);
	});
	test('cae donde avisa', () => {
		const l = pelea(); l.j.x = 3; l.j.z = 17.5; l.t.plan = 2; l.t.pt = 0; l.corre(30); const a = l.p.avisos.find((q) => q.clase === 0)!; expect(a).toBeTruthy(); expect(a.r).toBe(SALTO.r); l.j.x = -8; l.j.z = 14; l.j.vida = 150; l.corre(32); expect(Math.hypot(l.t.x - a.x, l.t.z - a.z)).toBeLessThan(0.5); expect(l.j.vida).toBe(150);
	});
	test('usa sus cuatro ataques, se cansa y se le gana', () => {
		const l = lab(4), t = sacarMuerto(l.p, 'tuli', 0, 0, -8), v = new Set<number>(); t.sale = 0; l.p.oleada = 8; l.p.cola = [];
		for (let i = 0; i < 60 * 80 && v.size < 4; i++) { l.j.vida = 150; l.j.derribo = 0; l.j.limpio = 999; l.p.farol.vida = 700; l.j.x = 0; l.j.z = i % 800 < 400 ? 8 : t.z + 2; l.corre(1); if (t.plan) v.add(t.plan); l.p.muertos = l.p.muertos.filter((z) => z === t); }
		expect([...v].sort()).toEqual([1, 2, 3, 4]); golpear(l.p, l.j, t.x, t.z, 3, 99999, 0, 0, 1); l.corre(1); expect(l.p.fase as string).toBe('gana');
	});
	test('un compañero sabe salirse del aro', () => {
		let limpio = 0; for (let s = 0; s < 8; s++) { const p = crearPartida(mundo, s), j = meter(p, 'A', 'herrera', true), b = new Bot(j.id, MANOS.normal, s); p.fase = 'pelea'; p.cola = [{ clase: 'tieso', puerta: 0 }]; p.sale = 1e9; const t = sacarMuerto(p, 'tuli', 0, 0, 10); t.sale = 0; t.plan = 3; t.pt = 0; t.descansa = 999; j.x = 3; j.z = 13; const v = j.vida; for (let i = 0; i < 46; i++) avanzar(p, new Map([[j.id, b.decidir(p)]])); if (j.vida === v) limpio++; } expect(limpio).toBeGreaterThanOrEqual(5);
	});
});
describe('se gana en los tres modos', () => {
	for (const modo of ['noche', 'procesion', 'desvelo'] as const) test(modo, () => {
		const p = crearPartida(mundo, 11, { modo, dureza: 'tranquila' }), l = (['herrera', 'electricista'] as const).map((o, i) => new Bot(meter(p, 'B', o, true).id, MANOS.normal, i)); for (let i = 0; i < 60 * 900 && p.fase !== 'gana' && p.fase !== 'pierde' && !(modo === 'desvelo' && p.oleada > 8); i++) avanzar(p, new Map(l.map((b) => [b.id, b.decidir(p)]))); expect(modo === 'desvelo' ? p.oleada > 6 : p.fase === 'gana').toBe(true);
	});
});
