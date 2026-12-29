// La Bombera y el Cocinero: sus armas, sus poderes, sus ramas, y las dos obras que llegaron con ellos.
import { describe, expect, test } from 'bun:test';
import { ARMAS, type ClaveArma, type ClaveMod, type ClaveRama } from '../src/nucleo/armas';
import { completar } from '../src/nucleo/bot';
import { CARNADA, HIELO, LISTA_OFICIOS, PUCHERO, SAZON, SIRENA, TRAMPA, type ClaseMuerto } from '../src/nucleo/datos';
import { mejora, type ClaveMejora } from '../src/nucleo/mejoras';
import { sacarMuerto, type Muerto } from '../src/nucleo/muertos';
import { MAPAS, Mundo } from '../src/nucleo/mundo';
import { avanzar, crearPartida, danarObra, lastimar, meter, poner, precio, QUIETO, type Entrada, type Partida } from '../src/nucleo/partida';
import { herir } from '../src/nucleo/pelea';

const mundo = new Mundo(MAPAS.plaza());
function lab(arma: ClaveArma, o: { mods?: ClaveMod[]; ramas?: ClaveRama[] } = {}) {
	const p = crearPartida(mundo, 7), j = meter(p, 'A', ARMAS[arma].oficio, false, { arma, nivel: 1, mods: o.mods ?? [], ramas: o.ramas ?? [] });
	p.fase = 'pelea'; p.cola = [{ clase: 'tieso', puerta: 0 }]; p.sale = 1e9; j.x = 0; j.z = 14; j.giro = 0;
	const z = (x: number, d: number, c: ClaseMuerto = 'tieso') => { const m = sacarMuerto(p, c, 0, x, 14 - d); m.sale = 0; m.vida = m.vidaMax = 5000; m.aturde = 0; m.enfria = 9999; return m; };
	const corre = (n: number, e: Partial<Entrada> = {}) => { for (let i = 0; i < n; i++) avanzar(p, new Map([[j.id, { ...QUIETO, giro: 0, ...e }]])); };
	return { p, j, z, corre };
}
/** Lo que baja un golpe suelto de 100 contra este. */
const baja = (p: Partida, z: Muerto, j: Parameters<typeof herir>[3]) => { const v = z.vida; herir(p, z, 100, j, { ix: 0, iz: 0, aturde: 0, congela: 0, tipo: 7 }); return v - z.vida; };
const lejos = (z: Muerto, x: number, w: number) => Math.hypot(z.x - x, z.z - w);

describe('armas de la Bombera', () => {
	test('el hacha raja la lápida de un golpe y con Filazo corta de lejos', () => {
		const l = lab('hacha'), a = l.z(0, 1.6, 'lapidao'); a.giro = Math.PI; expect(a.lapida).toBeGreaterThan(0); l.corre(14, { atacar: true }); expect(a.lapida).toBe(0);
		const tira = (mods: ClaveMod[]) => { const q = lab('hacha', { mods }), z = q.z(0, 9); for (let i = 0; i < 130; i++) { z.x = 0; z.z = 5; q.corre(1, { atacar: true }); } return 5000 - z.vida; }; expect(tira([])).toBe(0); expect(tira(['filazo'])).toBeGreaterThan(30);
	});
	test('la manguera moja, empuja y apaga; con presión llega más lejos', () => {
		const l = lab('manguera'), a = l.z(0, 5); a.quema = 200; l.corre(40, { atacar: true }); expect(a.moja).toBeGreaterThan(0); expect(a.quema).toBe(0); expect(14 - a.z).toBeGreaterThan(5.4);
		const da = (mods: ClaveMod[]) => { const q = lab('manguera', { mods }); q.j.x = 6; const z = q.z(6, 15); q.corre(20, { atacar: true }); return z.vida < 5000; }; expect(da([])).toBe(false); expect(da(['presion'])).toBe(true);
	});
	test('el extintor los congela, y congelado duele más', () => {
		const l = lab('extintor'), a = l.z(0, 3); let n = 0; while (a.hielo <= 0 && n++ < 200) l.corre(1, { atacar: true }); expect(a.hielo).toBeGreaterThan(0); expect(n).toBeLessThan(120);
		const con = baja(l.p, a, l.j); a.hielo = 0; expect(con / baja(l.p, a, l.j)).toBeCloseTo(HIELO.duele, 1);
	});
});
describe('Sirena y Cortina', () => {
	test('la Sirena se los quita al farol, y mientras suena duele menos', () => {
		const l = lab('hacha'), a = l.z(3, 4), b = l.z(-3, 5, 'apurao'), v = lab('hacha'); l.corre(30, { segundo: true }); expect(a.tras).toBe(l.j.id); expect(b.llama).toBeGreaterThan(0); expect(l.j.escudo).toBeGreaterThan(0);
		const d0 = lejos(a, l.j.x, l.j.z); l.corre(60); expect(lejos(a, l.j.x, l.j.z)).toBeLessThan(d0);
		const x = l.j.vida, y = v.j.vida; lastimar(l.p, l.j, 40, 0, 1); lastimar(v.p, v.j, 40, 0, 1); expect((x - l.j.vida) / (y - v.j.vida)).toBeCloseTo(SIRENA.duele, 1);
	});
	test('a un jefe no lo distrae ni la Sirena ni la Carnada', () => { const l = lab('hacha'), a = l.z(3, 4, 'pala'); l.corre(30, { segundo: true }); expect(a.llama).toBe(0); const m = lab('sarten'), b = m.z(0, 5, 'pala'); m.corre(60, { segundo: true, alza: -0.2 }); expect(b.llama).toBe(0); });
	test('la Cortina los saca hacia afuera y guarda el farol', () => {
		const l = lab('hacha'); l.j.x = l.p.farol.x; l.j.z = l.p.farol.z + 2.4; const a = l.z(0, 0); a.x = l.j.x + 1.5; a.z = l.j.z + 1; const d = lejos(a, l.j.x, l.j.z); l.corre(70, { habilidad: true }); expect(l.p.nubes.some((n) => n.clase === 6)).toBe(true); expect(lejos(a, l.j.x, l.j.z)).toBeGreaterThan(d + 0.6);
		const pierde = (con: boolean) => { const q = lab('hacha'); if (con) { q.j.x = q.p.farol.x; q.j.z = q.p.farol.z + 2.4; q.corre(40, { habilidad: true }); q.j.x = 15; } else q.j.x = 15; const v = q.p.farol.vida; for (let i = 0; i < 4; i++) { const z = q.z(0, 0); z.x = q.p.farol.x + (i % 2 ? 1.6 : -1.6); z.z = q.p.farol.z + (i > 1 ? 1.6 : -1.6); z.enfria = 0; z.clase = 'lapidao'; } q.corre(150); return v - q.p.farol.vida; }; const sin = pierde(false), con = pierde(true); expect(sin).toBeGreaterThan(0); expect(con).toBeLessThan(sin * 0.5);
	});
	test('sus ramas: Nadie se queda, Escalera, Rompepuertas y Aguacero', () => {
		const p = crearPartida(mundo, 3), b = meter(p, 'B', 'bombera', false, { arma: 'hacha', nivel: 1, mods: [], ramas: ['b1', 'b2', 'b3', 'b7', 'b8'] }), h = meter(p, 'H', 'herrera'); p.fase = 'pelea'; p.cola = [{ clase: 'tieso', puerta: 0 }]; p.sale = 1e9; b.x = 0; b.z = 14; h.x = 1; h.z = 14; b.e2 = 400; h.vida = 1; lastimar(p, h, 50, 0, 1); expect(h.derribo).toBeGreaterThan(0); expect(b.e2).toBe(0); for (let i = 0; i < 60 * 6 && h.derribo > 0; i++) avanzar(p, new Map([[b.id, QUIETO], [h.id, QUIETO]])); expect(h.vida).toBe(h.vidaMax);
		const z = sacarMuerto(p, 'lapidao', 0, 5, 5); z.sale = 0; z.vida = 5000; z.lapida = 0; const con = baja(p, z, b); b.equipo.ramas = []; expect(con / baja(p, z, b)).toBeCloseTo(1.3, 1);
		const l = lab('hacha', { ramas: ['b4', 'b5', 'b6'] }); l.corre(40, { habilidad: true }); l.corre(60, { x: 1 }); const n = l.p.nubes.find((q) => q.clase === 6)!; expect(Math.abs(n.x - l.j.x)).toBeLessThan(0.3);
	});
});
describe('armas del Cocinero', () => {
	test('la sartén aturde al tercero y con Ají los prende', () => { const l = lab('sarten'), a = l.z(0, 1.7); let m = 0; for (let i = 0; i < 70; i++) { a.x = 0; a.z = 12.3; l.corre(1, { atacar: true }); m = Math.max(m, a.aturde); } expect(m).toBeGreaterThan(60); expect(a.quema).toBe(0); const q = lab('sarten', { mods: ['aji'] }), b = q.z(0, 1.7); q.corre(12, { atacar: true }); expect(b.quema).toBeGreaterThan(0); });
	test('los cuchillos sangran, y con Filo fino entran más', () => { const da = (mods: ClaveMod[]) => { const l = lab('cuchillos', { mods }), a = l.z(0, 8); l.corre(3, { atacar: true }); const v = a.vida; expect(a.sangra).toBeGreaterThan(0); l.corre(14, { atacar: true }); return v - a.vida; }; expect(da(['deshuesa'])).toBeGreaterThan(da([]) * 1.2); });
	test('la paila deja el piso ardiendo', () => { const l = lab('paila'); l.z(0, 6); l.corre(110, { atacar: true, alza: -0.1 }); expect(l.p.nubes.some((n) => n.clase === 2)).toBe(true); });
});
describe('Carnada y Sazón', () => {
	test('se olvidan de todo, se juntan a comer y al final revienta', () => {
		const l = lab('sarten'); const zs = [l.z(-3, 8), l.z(3, 8), l.z(0, 11)]; l.corre(20, { segundo: true, alza: -0.1 }); const n = l.p.nubes.find((q) => q.clase === 7)!; expect(n).toBeTruthy(); l.j.x = 14; l.corre(CARNADA.dura - 60); for (const z of zs) { expect(z.tras).toBe(-n.id); expect(lejos(z, n.x, n.z)).toBeLessThan(2.4); expect(z.vida).toBe(5000); } l.corre(70); for (const z of zs) expect(z.vida).toBeLessThan(5000 - CARNADA.dano * 0.4); expect(l.p.nubes.some((q) => q.clase === 7)).toBe(false); l.corre(30); for (const z of zs) expect(z.llama).toBe(0);
	});
	test('a los que comen les duele más si alguien lleva Con la boca llena', () => { const con = (r: ClaveRama[]) => { const l = lab('sarten', { ramas: r }), a = l.z(0, 6); a.llama = 50; a.tras = -99; return baja(l.p, a, l.j); }; expect(con(['k7', 'k8', 'k9']) / con([])).toBeCloseTo(1.5, 1); });
	test('la Sazón hace pegar más, caminar más y cura a los de cerca', () => {
		const p = crearPartida(mundo, 3), c = meter(p, 'C', 'cocinero', false, { arma: 'sarten', nivel: 1, mods: [], ramas: ['k1', 'k2'] }), e = meter(p, 'E', 'electricista'); p.fase = 'pelea'; p.cola = [{ clase: 'tieso', puerta: 0 }]; p.sale = 1e9; c.x = 0; c.z = 14; e.x = 2; e.z = 14; e.vida = 50; e.balas = 1; e.cargas = 0;
		for (let i = 0; i < 40; i++) avanzar(p, new Map([[c.id, { ...QUIETO, habilidad: true }], [e.id, QUIETO]])); expect(e.sazon).toBeGreaterThan(SAZON.dura); expect(e.vida).toBeGreaterThanOrEqual(50 + SAZON.cura); expect(e.balas).toBeGreaterThan(10); expect(e.cargas).toBeGreaterThan(0);
		const anda = (s: number) => { const l = lab('sarten'); l.j.sazon = s; l.corre(60, { x: 1 }); return l.j.x; }; expect(anda(400)).toBeGreaterThan(anda(0) * 1.06);
	});
	test('Sobras deja una olla cada diez, y Segundo plato deja otra Carnada', () => {
		const l = lab('sarten', { ramas: ['k7', 'k8'] }); for (let i = 0; i < 10; i++) { const z = l.z(0, 5); z.vida = 1; herir(l.p, z, 50, l.j, { ix: 0, iz: 0, aturde: 0, congela: 0, tipo: 1 }); } expect(l.p.ollas.length).toBeGreaterThan(0);
		const m = lab('sarten', { ramas: ['k4', 'k5', 'k6'] }), a = m.z(0, 7); m.corre(20, { segundo: true, alza: -0.1 }); m.corre(CARNADA.dura + 5); const n = m.p.nubes.filter((q) => q.clase === 7); expect(n.length).toBe(1); expect(n[0].k).toBeLessThan(1); expect(a.veneno).toBeGreaterThan(0); m.corre(CARNADA.dura); expect(m.p.nubes.some((q) => q.clase === 7)).toBe(false);
	});
});
describe('el Sancocho y la Trampa', () => {
	test('el Sancocho cura a quien se arrime hasta que se acaba, y al Cocinero le sale barato', () => {
		const l = lab('sarten'), otra = meter(l.p, 'H', 'herrera'); expect(precio(l.j, 'puchero')).toBeLessThan(precio(otra, 'puchero')); otra.fuera = true; l.j.clavos = 500; expect(poner(l.p, l.j, 'puchero', 0, 12, 0)).toBe(true); l.j.z = 13.4; l.j.vida = 20; l.corre(200); expect(l.j.vida).toBeGreaterThan(35); const o = l.p.obras.find((q) => q.clase === 'puchero')!; expect(o.vida).toBeLessThan(o.vidaMax); for (let i = 0; i < 6000 && l.p.obras.includes(o); i += 50) { l.j.vida = 20; l.corre(50); } expect(l.p.obras.includes(o)).toBe(false); expect(PUCHERO.radio).toBeGreaterThan(2);
	});
	test('la Trampa amarra a los que la pisan, se vuelve a armar y se gasta; no estorba el paso', () => {
		const l = lab('hacha'); l.j.clavos = 500; expect(poner(l.p, l.j, 'trampa', 0, 9, 0)).toBe(true); const o = l.p.obras[0], vio = [] as number[]; for (let k = 0; k < 6 && l.p.obras.length; k++) { const z = l.z(0, 5), w = l.z(1.4, 5); l.corre(3); if (z.red > 0) vio.push(w.red); l.p.muertos = []; if (k === 0) { const q = l.z(0, 5); l.corre(3); expect(q.red).toBe(0); l.p.muertos = []; } l.corre(TRAMPA.vuelve); } expect(vio.length).toBe(4); expect(vio.every((r) => r > 0)).toBe(true); expect(l.p.obras.includes(o)).toBe(false);
		const m = lab('hacha'); m.j.clavos = 500; poner(m.p, m.j, 'trampa', 0, 9, 0); m.corre(90, { z: -1 }); expect(m.j.z).toBeLessThan(8.5);
	});
	test('se dejan romper', () => { const l = lab('hacha'); l.j.clavos = 500; poner(l.p, l.j, 'puchero', 0, 9, 0); danarObra(l.p, l.p.obras[0], 999); expect(l.p.obras.length).toBe(0); });
});
describe('las mejoras nuevas', () => {
	const con = (k: ClaveMejora, f: (l: ReturnType<typeof lab>) => number, arma: ClaveArma = 'hacha') => { const a = lab(arma), b = lab(arma); b.j.mejoras[k] = 1; return f(b) / f(a); }, golpe = (l: ReturnType<typeof lab>) => baja(l.p, l.z(6, 9), l.j);
	test('cada una hace lo que dice', () => {
		expect(con('casco', (l) => { const v = l.j.vida; lastimar(l.p, l.j, 40, 0, 1); return v - l.j.vida; })).toBeLessThan(0.95); expect(con('terco', (l) => { l.j.vida = 40; lastimar(l.p, l.j, 20, 0, 1); return 40 - l.j.vida; })).toBeLessThan(0.9);
		expect(con('remata', (l) => { const z = l.z(6, 9); z.vida = 1000; return baja(l.p, z, l.j); })).toBeCloseTo(1.3, 1); expect(con('remata', golpe)).toBeCloseTo(1, 2); expect(con('vela', (l) => { l.j.x = l.p.farol.x; l.j.z = l.p.farol.z + 3; return golpe(l); })).toBeCloseTo(1.15, 1); expect(con('vela', golpe)).toBeCloseTo(1, 2); expect(mejora('impulso').max).toBeGreaterThan(0);
	});
});
test('con cuatro puestos los compañeros nunca repiten clase, y salen las seis', () => { const vistos = new Set<string>(); for (let s = 0; s < 60; s++) { const o = LISTA_OFICIOS[s % 6], l = [o, ...completar([o], 4, s)]; expect(new Set(l).size).toBe(4); l.forEach((o) => vistos.add(o)); } expect(vistos.size).toBe(6); });
