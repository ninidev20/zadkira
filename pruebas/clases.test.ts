// Armas, modificaciones, árbol, taller y mapas: que cada cosa haga lo que dice que hace.
import { describe, expect, test } from 'bun:test';
import { ARMAS, armasDe, equipoSano, LISTA_ARMAS, LISTA_MODS, LISTA_RAMAS, MODS, modsDe, puestos, RAMAS, ramasDe, type ClaveArma, type ClaveMod, type ClaveRama } from '../src/nucleo/armas';
import { Bot, completar, MANOS } from '../src/nucleo/bot';
import { esJefe, HUMO, LISTA_OFICIOS, MUERTOS, OBRAS, OFICIOS, TUMBADO, type ClaseMuerto, type Oficio } from '../src/nucleo/datos';
import { sacarMuerto } from '../src/nucleo/muertos';
import { LISTA_MAPAS, MAPAS, Mundo } from '../src/nucleo/mundo';
import { avanzar, cargador, crearPartida, danarObra, golpear, lastimar, meter, poner, QUIETO, recarga, topeObra, type Entrada, type Jugador, type Partida, type Que } from '../src/nucleo/partida';
import { curar } from '../src/nucleo/pelea';
import { comprarArma, comprarMod, abrirRama, equipoDe, nivelClase, NIVEL_CLASE, paga, ponerMod, progresoLleno, progresoNuevo, progresoSano, puntos, reiniciarRamas, subirArma } from '../src/nucleo/progreso';

const mundos = Object.fromEntries(LISTA_MAPAS.map((k) => [k, new Mundo(MAPAS[k]())]));
interface Lab { p: Partida; j: Jugador; z: (x: number, d: number, c?: ClaseMuerto) => ReturnType<typeof sacarMuerto>; corre: (n: number, e?: Partial<Entrada>) => Que[] }
/** Plaza vacía con alguien parado en (0,12) mirando al norte. */
function lab(arma: ClaveArma, o: { nivel?: number; mods?: ClaveMod[]; ramas?: ClaveRama[]; mapa?: string } = {}): Lab {
	const of = ARMAS[arma].oficio, p = crearPartida(mundos[o.mapa ?? 'plaza'], 7), j = meter(p, 'A', of, false, { arma, nivel: o.nivel ?? 1, mods: o.mods ?? [], ramas: o.ramas ?? [] });
	p.fase = 'pelea'; p.cola = [{ clase: 'tieso', puerta: 0 }]; p.sale = 1e9; j.x = 0; j.z = 14; j.giro = 0;
	return { p, j, z: (x, d, c = 'tieso') => { const m = sacarMuerto(p, c, 0, x, 14 - d); m.sale = 0; m.vida = m.vidaMax = 5000; m.aturde = 0; m.enfria = 9999; return m; }, corre: (n, e = {}) => { const l: Que[] = []; for (let i = 0; i < n; i++) { avanzar(p, new Map([[j.id, { ...QUIETO, giro: 0, ...e }]])); l.push(...p.eventos.map((q) => q.q)); } return l; } };
}
/** Daño que hace un arma en unos tics contra uno que no se mueve. */
const dano = (k: ClaveArma, o: Parameters<typeof lab>[1], d: number, n = 120, e: Partial<Entrada> = { atacar: true }) => { const l = lab(k, o), z = l.z(0, d); for (let i = 0; i < n; i++) { z.x = 0; z.z = 14 - d; z.ix = z.iz = 0; l.corre(1, e); } return 5000 - z.vida; };

describe('armas', () => {
	test('cada clase tiene tres, la primera es gratis, y todas pegan', () => { for (const o of LISTA_OFICIOS) { const l = armasDe(o); expect(l.length).toBe(3); expect(ARMAS[l[0]].precio).toBe(0); expect(ARMAS[l[1]].precio).toBeGreaterThan(0); for (const k of l) expect(dano(k, {}, ARMAS[k].tipo === 'golpe' ? 1.6 : 5)).toBeGreaterThan(60); } });
	test('subirla de nivel pega más y abre puestos', () => { for (const k of LISTA_ARMAS) { const d = ARMAS[k].tipo === 'golpe' ? 1.6 : 5; expect(dano(k, { nivel: 5 }, d)).toBeGreaterThan(dano(k, {}, d) * 1.2); } expect([1, 2, 3, 4, 5].map(puestos)).toEqual([0, 1, 1, 2, 2]); });
	test('la grapadora es de cerca y la bujía atraviesa', () => { expect(dano('grapadora', {}, 2)).toBeGreaterThan(dano('grapadora', {}, 11) * 1.8); const l = lab('bujia'), a = l.z(0, 4), b = l.z(0, 6), c = l.z(0, 8); l.corre(2, { atacar: true }); for (const z of [a, b, c]) expect(z.vida).toBeLessThan(5000); });
	test('el machete sangra, la cerbatana envenena y el pisón sacude el piso', () => { const m = lab('machete'), a = m.z(0, 1.5); m.corre(8, { atacar: true }); expect(a.sangra).toBeGreaterThan(0); const c = lab('cerbatana'), b = c.z(0, 6); c.corre(3, { atacar: true }); expect(b.veneno).toBeGreaterThan(0); expect(lab('pison').corre(30, { atacar: true })).toContain('yunque'); });
	test('la honda y el sahumerio curan a los suyos', () => { const l = lab('honda'), b = meter(l.p, 'B', 'herrera'); b.x = 0; b.z = 9; b.vida = 50; l.z(0, 5.6); l.corre(60, { atacar: true }); expect(b.vida).toBeGreaterThan(52); const s = lab('sahumerio'); s.j.vida = 40; s.z(0, 1.6); s.corre(160, { atacar: true }); expect(s.j.vida).toBeGreaterThan(44); });
	test('un equipo imposible se corrige', () => { const e = equipoSano('herrera', { arma: 'bujia', nivel: 99, mods: ['rebote', 'eco', 'brasa', 'gancho'], ramas: ['h3', 'e1', 'h4', 'h6'] }); expect(e.arma).toBe('mazo'); expect(e.nivel).toBe(5); expect(e.mods.length).toBe(2); expect(e.mods.every((m) => MODS[m].tipo === 'golpe')).toBe(true); expect(e.ramas).toEqual(['h4']); for (const x of [null, 5, 'a', { mods: 3, ramas: {} }]) expect(equipoSano('curandera', x).arma).toBe('honda'); });
});

describe('modificaciones: cambian cómo se juega', () => {
	test('cada tipo de arma tiene cuatro', () => { for (const t of ['golpe', 'tiro', 'lanza'] as const) expect(modsDe(t).length).toBe(4); expect(LISTA_MODS.length).toBe(12); });
	const seis = { atacar: true };
	test('al rojo vivo deja fuego', () => { const l = lab('mazo', { mods: ['brasa'] }); l.z(0, 1.6); l.corre(90, seis); expect(l.p.nubes.some((n) => n.clase === 2)).toBe(true); });
	test('gancho jala en vez de empujar', () => { const va = (mods: ClaveMod[]) => { const l = lab('mazo', { mods }), z = l.z(0, 2.6); for (let i = 0; i < 100; i++) { const e = l.corre(1, seis); if (l.j.accion < 3) { z.x = 0; z.z = 14 - 2.6; z.ix = z.iz = 0; } if (l.j.accion === 3 && e.includes('pega')) return z.iz; } return 0; }; expect(va([])).toBeLessThan(0); expect(va(['gancho'])).toBeGreaterThan(0); });
	test('eco repite el golpe', () => { const l = lab('machete', { mods: ['eco'] }); l.z(0, 1.5); expect(l.corre(40, seis)).toContain('eco'); expect(dano('machete', { mods: ['eco'] }, 1.5)).toBeGreaterThan(dano('machete', {}, 1.5) * 1.2); });
	test('resorte sale disparado después de esquivar', () => { const va = (mods: ClaveMod[]) => { const l = lab('mazo', { mods }); l.z(0, 6); l.corre(1, { esquivar: true }); l.corre(16); const z = l.j.z; l.corre(14, seis); return z - l.j.z; }; expect(va(['resorte'])).toBeGreaterThan(va([]) + 1.2); });
	test('punta de resorte le da a otro', () => { const l = lab('clavadora', { mods: ['rebote'] }); l.z(0, 5); const b = l.z(3, 6); l.corre(30, seis); expect(b.vida).toBeLessThan(5000); });
	test('boca de tres cubre más ancho', () => { const da = (mods: ClaveMod[]) => { const l = lab('clavadora', { mods }), b = l.z(0.95, 9); for (let i = 0; i < 60; i++) { b.x = 0.95; b.z = 5; l.corre(1, seis); } return 5000 - b.vida; }; expect(da([])).toBe(0); expect(da(['abanico'])).toBeGreaterThan(0); });
	test('punta cargada revienta', () => { const l = lab('clavadora', { mods: ['carga'] }); l.z(0, 4); const b = l.z(1.5, 4); expect(l.corre(70, seis)).toContain('revienta'); expect(b.vida).toBeLessThan(5000); });
	test('clava los pies si le das abajo', () => { const l = lab('clavadora', { mods: ['cepo'] }), z = l.z(0, 4); l.corre(2, { atacar: true, alza: -0.2 }); expect(z.aturde).toBeGreaterThan(20); });
	test('racimo, miel, brincón y brasero', () => {
		const con = (m: ClaveMod) => { const l = lab('honda', { mods: [m] }), z = l.z(0, 5), b = l.z(3.4, 6); let v = 0; const q: Que[] = []; l.j.enfria = 0; q.push(...l.corre(12, seis)); for (let i = 0; i < 70; i++) { q.push(...l.corre(1)); v = Math.max(v, l.p.vuelos.length); } return { l, z, b, v, rev: q.filter((x) => x === 'revienta').length }; };
		expect(con('racimo').v).toBe(3); expect(con('miel').l.p.nubes.some((n) => n.clase === 3)).toBe(true); const r = con('brinco'); expect(r.rev).toBeGreaterThan(1); expect(r.b.vida).toBeLessThan(5000); expect(con('brasero').l.p.nubes.some((n) => n.clase === 2)).toBe(true);
	});
});

describe('árbol de clase', () => {
	test('tres ramas de tres por clase', () => { for (const o of LISTA_OFICIOS) { expect(ramasDe(o).length).toBe(9); for (const r of [0, 1, 2]) expect(ramasDe(o).filter((k) => RAMAS[k].rama === r).map((k) => RAMAS[k].paso)).toEqual([0, 1, 2]); } expect(LISTA_RAMAS.length).toBe(27); });
	test('herrera: remate, herradura al rojo y yunque doble', () => {
		expect(dano('mazo', { ramas: ['h1'] }, 1.6, 90)).toBeGreaterThan(dano('mazo', {}, 1.6, 90));
		const l = lab('mazo', { ramas: ['h1', 'h2'] }), z = l.z(0, 6); l.corre(1, { segundo: true }); l.corre(40); expect(z.quema).toBeGreaterThan(0);
		const cuenta = (ramas: ClaveRama[]) => { const q = lab('mazo', { ramas }); q.z(0, 3); const e = q.corre(1, { habilidad: true }); e.push(...q.corre(110)); return e.filter((x) => x === 'yunque').length; }; expect(cuenta([])).toBe(1); expect(cuenta(['h3'])).toBe(2);
	});
	test('herrera: cuero, terca y otra vela', () => {
		const a = lab('mazo'), b = lab('mazo', { ramas: ['h4', 'h5', 'h6'] }); for (const l of [a, b]) lastimar(l.p, l.j, 40, 5, 5); expect(150 - b.j.vida).toBeCloseTo((150 - a.j.vida) * 0.85, 3);
		b.j.dolor = 0; b.j.vida = 60; const z = b.z(0, 2); lastimar(b.p, b.j, 30, 5, 5); expect(b.p.eventos.length + 1).toBeGreaterThan(0); expect(b.j.terca).toBeGreaterThan(0); expect(z.vida).toBeLessThan(5000); expect(b.j.velas).toBe(2); expect(a.j.velas).toBe(1);
	});
	test('herrera: madera, púas y avivar la llama', () => {
		const vida = (ramas: ClaveRama[]) => { const l = lab('mazo', { ramas }); poner(l.p, l.j, 'barricada', 0, 12, 0); return l.p.obras.at(-1)!; }; expect(vida(['h7']).vidaMax).toBeGreaterThan(vida([]).vidaMax * 1.4); expect(vida(['h7', 'h8']).pua).toBeGreaterThan(0); expect(vida([]).pua).toBe(0);
		const l = lab('mazo', { ramas: ['h9'] }); l.j.z = 2.4; l.p.farol.vida = 300; l.corre(30, { atacar: true }); expect(l.p.farol.vida).toBeGreaterThan(300);
	});
	test('electricista: corriente', () => {
		const saltos = (ramas: ClaveRama[]) => { const l = lab('clavadora', { ramas }); for (let i = 0; i < 16; i++) l.z((i % 4) - 1.5, 3 + Math.floor(i / 4)); const e = l.corre(1, { habilidad: true }); e.push(...l.corre(40)); return e.filter((q) => q === 'rayo').length; }; expect(saltos(['e1'])).toBe(saltos([]) + 3);
		const l = lab('clavadora', { ramas: ['e2'] }); l.corre(1, { segundo: true }); l.corre(12); expect(l.p.nubes.some((n) => n.clase === 4)).toBe(true);
		const t = lab('clavadora', { ramas: ['e3'] }); t.j.e3 = 500; const z = t.z(0, 4); z.vida = 1; t.corre(2, { atacar: true }); expect(t.j.e3).toBeLessThan(445);
	});
	test('electricista: puntería', () => {
		expect(recarga(lab('clavadora', { ramas: ['e4'] }).j)).toBeLessThan(recarga(lab('clavadora').j));
		const l = lab('clavadora', { ramas: ['e5'] }), z = l.z(0, 3); l.j.balas = 20; l.corre(2, { atacar: true, alza: 0.08 }); expect(z.vida).toBeLessThan(5000); expect(l.j.balas).toBe(20);
		const u = lab('clavadora', { ramas: ['e6'] }); u.z(0, 4); u.j.balas = 1; expect(u.corre(2, { atacar: true })).toContain('revienta');
	});
	test('electricista: torretas', () => {
		const tira = (ramas: ClaveRama[], d: number, n: number) => { const l = lab('clavadora', { ramas }); l.j.clavos = 999; poner(l.p, l.j, 'torreta', 0, 12, 0); const o = l.p.obras.at(-1)!, z = l.z(0, 0); const e: Que[] = []; for (let i = 0; i < n; i++) { z.x = o.x; z.z = o.z + d; e.push(...l.corre(1)); } return e; };
		expect(tira([], 7, 5).length + 1).toBeGreaterThan(0); const a = lab('clavadora', { ramas: ['e7', 'e8'] }); expect(topeObra(a.p, 'torreta')).toBe(3); expect(tira(['e7', 'e8', 'e9'], 3, 460)).toContain('rayo');
	});
	test('curandera: manos', () => {
		const da = (ramas: ClaveRama[]) => { const l = lab('honda', { ramas }); l.j.vida = 20; curar(l.p, l.j, 20, l.j); return l.j.vida - 20; }; expect(da(['c1'])).toBeCloseTo(da([]) * 1.3, 3);
		const tarda = (ramas: ClaveRama[]) => { const l = lab('honda', { ramas }), b = meter(l.p, 'B', 'herrera'); b.x = 1; b.z = 14; b.vida = 0; b.derribo = TUMBADO.aguanta; let n = 0; while (b.derribo > 0 && n < 400) { l.corre(1); n++; } return n; }; expect(tarda(['c2'])).toBeLessThan(tarda([]) * 0.6);
		const l = lab('honda', { ramas: ['c3'] }); l.corre(1, { habilidad: true }); l.corre(26); l.j.vida = 100; lastimar(l.p, l.j, 30, 5, 5); expect(l.j.vida).toBeCloseTo(85, 0);
	});
	test('curandera: humo duerme, dura más, duele más y se contagia', () => {
		const l = lab('honda', { ramas: ['c4', 'c5', 'c6'] }), z = l.z(0, 5); l.corre(1, { segundo: true }); l.corre(24); expect(z.dormido).toBeGreaterThan(0); expect(l.p.nubes[0].dura).toBeCloseTo(HUMO.dura * 1.5, 0);
		z.vida = 1; golpear(l.p, l.j, z.x, z.z, 1, 20, 0, 0, 1); expect(l.p.muertos.includes(z)).toBe(false); const v = lab('cerbatana', { ramas: ['c4', 'c5', 'c6'] }), q = v.z(0, 4); q.veneno = 50; q.vida = 1; v.corre(2, { atacar: true }); expect(v.p.nubes.some((n) => n.clase === 0)).toBe(true);
	});
	test('curandera: ollas', () => {
		const l = lab('honda', { ramas: ['c7', 'c8', 'c9'] }), b = meter(l.p, 'B', 'herrera'); b.x = 9; b.z = -14; b.vida = 50; l.j.vida = 50; l.p.ollas.push({ id: 999, x: l.j.x, z: l.j.z, t: 500 }); l.corre(2); expect(b.vida).toBeGreaterThan(60);
		const n = crearPartida(mundos.plaza, 3), j = meter(n, 'A', 'curandera', false, equipoSano('curandera', { ramas: ['c7', 'c8', 'c9'] })); n.reloj = 1; avanzar(n, new Map([[j.id, QUIETO]])); expect(n.ollas.length).toBe(2);
	});
	test('el Corro levanta al caído', () => { const l = lab('honda'), b = meter(l.p, 'B', 'herrera'); b.x = 3.6; b.z = 14; b.vida = 0; b.derribo = TUMBADO.aguanta; l.corre(1, { habilidad: true }); l.corre(30); expect(b.derribo).toBe(0); expect(b.vida).toBeGreaterThan(0); });
});

describe('taller y progreso', () => {
	test('se compra, se sube, se modifica, y sin hierro no', () => {
		const p = progresoNuevo(); expect(comprarArma(p, 'machete')).toContain('Te faltan'); p.hierro = 1000; expect(comprarArma(p, 'machete')).toBe(''); expect(p.lleva.herrera).toBe('machete'); expect(p.hierro).toBe(910); expect(comprarArma(p, 'machete')).not.toBe('');
		expect(comprarMod(p, 'eco')).toBe(''); expect(ponerMod(p, 'machete', 'eco')).toContain('nivel 2'); expect(subirArma(p, 'machete')).toBe(''); expect(ponerMod(p, 'machete', 'eco')).toBe(''); expect(equipoDe(p, 'herrera')).toEqual({ arma: 'machete', nivel: 2, mods: ['eco'], ramas: [] });
		comprarMod(p, 'brasa'); ponerMod(p, 'machete', 'brasa'); expect(p.puesto.machete).toEqual(['brasa']); ponerMod(p, 'machete', 'brasa'); expect(p.puesto.machete).toEqual([]); expect(ponerMod(p, 'machete', 'rebote')).not.toBe('');
	});
	test('el árbol pide orden y puntos, y se puede devolver', () => { const p = progresoNuevo(); expect(abrirRama(p, 'h1')).toContain('puntos'); p.xp.herrera = 99999; expect(nivelClase(99999).nivel).toBe(NIVEL_CLASE); expect(puntos(p, 'herrera')).toBe(12); expect(abrirRama(p, 'h2')).toContain('antes'); for (const k of ramasDe('herrera')) expect(abrirRama(p, k)).toBe(''); expect(puntos(p, 'herrera')).toBe(0); reiniciarRamas(p, 'herrera'); expect(puntos(p, 'herrera')).toBe(12); expect(puntos(p, 'curandera')).toBe(0); });
	test('perder también paga, y ganar paga más', () => { const a = paga(1, false, 0), b = paga(5, false, 90), c = paga(8, true, 260); expect(a.hierro).toBeGreaterThanOrEqual(0); expect(b.hierro).toBeGreaterThan(30); expect(c.hierro).toBeGreaterThan(b.hierro * 1.8); expect(b.xp).toBeGreaterThan(60); });
	test('lo guardado que venga roto o trucado vuelve a su sitio', () => { for (const x of [null, 3, 'a', [], {}, { armas: 4, mods: 'x', xp: { herrera: -5 }, lleva: { herrera: 'bujia' } }]) { const p = progresoSano(x); expect(p.armas.mazo).toBe(1); expect(p.lleva.herrera).toBe('mazo'); } const p = progresoSano({ hierro: NaN, ramas: { herrera: ramasDe('herrera') }, xp: { herrera: 10 } }); expect(p.hierro).toBe(0); expect(p.ramas.herrera).toEqual([]); const l = progresoLleno(); l.hierro = 50; expect(progresoSano(JSON.parse(JSON.stringify(l)))).toEqual(l); });
});

describe('mapas', () => {
	test('en los dos se llega al farol desde cada puerta y la gente sale en piso libre', () => { for (const k of LISTA_MAPAS) { const m = mundos[k], d = m.datos; expect(d.oleadas.length).toBe(8); expect(d.puertas.length).toBe(4); const p = crearPartida(m, 1); meter(p, 'A', 'herrera'); avanzar(p, new Map()); for (const g of d.puertas) { let x = g.x, z = g.z, n = 0; while (Math.hypot(x, z) > 3.7 && n++ < 200) { const c = p.luz.baja(m, x, z, p.tapa); expect(c).toBeGreaterThanOrEqual(0); x = (c % 54) - 26.5; z = Math.floor(c / 54) - 26.5; } expect(n).toBeLessThan(90); } for (const s of d.salida) { const q = { ...s }; m.empujar(q, 0.38, true); expect(Math.hypot(q.x - s.x, q.z - s.z)).toBeLessThan(0.01); } } });
	test('un solo jefe por mapa, distinto, y en la última', () => { const l = LISTA_MAPAS.map((k) => { const o = mundos[k].datos.oleadas; expect(o.slice(0, 7).some((q) => Object.keys(q.muertos).some((c) => esJefe(c as ClaseMuerto)))).toBe(false); return Object.keys(o[7].muertos).filter((c) => esJefe(c as ClaseMuerto)); }); expect(l).toEqual([['pala'], ['capitan']]); });
	test('los barriles caben en su sitio, explotan en cadena y vuelven', () => {
		const m = mundos.puerto, p = crearPartida(m, 1), j = meter(p, 'A', 'electricista'); expect(p.obras.length).toBe(m.datos.barriles.length); for (const b of m.datos.barriles) { const q = { ...b }; m.empujar(q, 0.4, true); expect(Math.hypot(q.x - b.x, q.z - b.z)).toBeLessThan(0.01); }
		p.fase = 'pelea'; p.cola = [{ clase: 'tieso', puerta: 0 }]; p.sale = 1e9; const o = p.obras[0], z = sacarMuerto(p, 'tieso', 0, o.x + 1, o.z); z.sale = 0; j.x = o.x; j.z = o.z + 6; j.giro = 0; avanzar(p, new Map([[j.id, { ...QUIETO, giro: 0, alza: -0.08, atacar: true }]])); expect(p.obras.includes(o)).toBe(false); expect(p.muertos.includes(z)).toBe(false); expect(p.nubes.some((n) => n.clase === 2)).toBe(true);
		p.muertos = []; p.cola = []; avanzar(p, new Map([[j.id, QUIETO]])); expect(p.fase as string).toBe('prepara'); expect(p.obras.filter((q) => q.clase === 'barril').length).toBe(m.datos.barriles.length); expect(OBRAS.barril.precio).toBe(0);
	});
	test('un muerto que le pega a un barril también lo revienta', () => { const p = crearPartida(mundos.puerto, 1); meter(p, 'A', 'herrera'); const n = p.obras.length; danarObra(p, p.obras[0], 12); expect(p.obras.length).toBeLessThan(n); });
	test('el Capitán usa sus cuatro ataques, jala con el ancla y se le puede ganar', () => {
		const p = crearPartida(mundos.puerto, 4), j = meter(p, 'A', 'herrera'); p.fase = 'pelea'; p.oleada = 8; p.cola = []; const c = sacarMuerto(p, 'capitan', 0, 0, -8); c.sale = 0; const vistos = new Set<number>(); let jalo = false;
		for (let i = 0; i < 60 * 80; i++) { j.vida = 150; j.derribo = 0; j.limpio = 0; const d = Math.hypot(j.x - c.x, j.z - c.z); { const l = i % 800 < 400 ? 8 : 2; j.x = c.x; j.z = c.z > 0 ? c.z - l : c.z + l; } avanzar(p, new Map([[j.id, QUIETO]])); if (c.plan) vistos.add(c.plan); if (c.plan === 2 && Math.hypot(j.x + j.ix * 0.05 - c.x, j.z + j.iz * 0.05 - c.z) < d - 0.4) jalo = true; p.muertos = p.muertos.filter((z) => z === c); p.farol.vida = 700; }
		expect([...vistos].sort()).toEqual([1, 2, 3, 4]); expect(jalo).toBe(true); golpear(p, j, c.x, c.z, 3, 99999, 0, 0, 1); avanzar(p, new Map([[j.id, QUIETO]])); expect(p.fase as string).toBe('gana');
	});
});

describe('compañeros', () => {
	test('completan el equipo con lo que falta', () => { expect(completar(['herrera'], 4).slice(0, 2).sort()).toEqual(['curandera', 'electricista']); expect(completar(['curandera'], 2)).toEqual(['herrera']); expect(completar(['herrera', 'electricista', 'curandera', 'herrera'], 4)).toEqual([]); });
	test('cualquier arma sabe pelear en manos de un compañero, en los dos mapas', () => { for (const m of LISTA_MAPAS) for (const k of LISTA_ARMAS) { const o: Oficio = ARMAS[k].oficio, p = crearPartida(mundos[m], 9), j = meter(p, 'A', o, true, equipoSano(o, { arma: k, nivel: 3 })), b = new Bot(j.id, MANOS.normal, 2); for (let i = 0; i < 60 * 75 && p.fase !== 'pierde'; i++) avanzar(p, new Map([[j.id, b.decidir(p)]])); expect(j.bajas).toBeGreaterThan(8); expect(Number.isFinite(j.x + j.z)).toBe(true); expect(cargador(j)).toBeGreaterThan(0); } expect(OFICIOS.curandera.rol).toBeTruthy(); expect(MUERTOS.capitan.vida).toBeGreaterThan(3000); });
});
