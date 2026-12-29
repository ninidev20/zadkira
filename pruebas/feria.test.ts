// La Feria: los tres juegos que se prenden, los que vuelan con globos, el del tambor, El Diablico y los cuatro mapas seguidos.
import { describe, expect, test } from 'bun:test';
import { Bot, MANOS } from '../src/nucleo/bot';
import { CANDELA, GLOBOS, MUERTOS, TAMBOR, TICS, type ClaseMuerto, type Oficio } from '../src/nucleo/datos';
import { PIRUETA } from '../src/nucleo/jefe';
import { juegoCerca, JUEGOS, PRENDER } from '../src/nucleo/juegos';
import { aRitmo, sacarMuerto } from '../src/nucleo/muertos';
import { LISTA_MAPAS, MAPAS, Mundo } from '../src/nucleo/mundo';
import { avanzar, crearPartida, meter, poner, QUIETO, type Entrada, type Evento } from '../src/nucleo/partida';
import { encender, herir } from '../src/nucleo/pelea';
import { anotar, equipoDe, marcaDe, paga, progresoNuevo, subirArma } from '../src/nucleo/progreso';
import { conAcuse, escribirFoto, Lee, leerFoto } from '../src/red/cable';

const mundo = new Mundo(MAPAS.feria());
function lab(o: Oficio = 'electricista', s = 7) {
	const p = crearPartida(mundo, s), j = meter(p, 'A', o); p.fase = 'pelea'; p.cola = [{ clase: 'tieso', puerta: 0 }]; p.sale = 1e9; j.x = 0; j.z = 14; j.giro = 0; j.clavos = 500; j.vida = j.vidaMax = 1e5;
	return { p, j, z: (x: number, w: number, c: ClaseMuerto = 'tieso') => { const m = sacarMuerto(p, c, 0, x, w); m.sale = 0; m.vida = m.vidaMax = 5000; return m; }, corre: (n: number, e: Partial<Entrada> = {}) => { const l: Evento[] = []; for (let i = 0; i < n; i++) { avanzar(p, new Map([[j.id, { ...QUIETO, giro: j.giro, ...(i ? { ...e, cargar: false } : e) }]])); l.push(...p.eventos); } return l; } };
}
const junto = (l: ReturnType<typeof lab>, k: keyof typeof JUEGOS, dx = 0, dz = 3.4) => { const q = l.p.juegos.find((o) => o.k === k)!; l.j.x = q.x + dx; l.j.z = q.z + dz; return q; };

describe('los juegos que se prenden', () => {
	test('solo están en la Feria, cobran, corren un rato y se enfrían', () => {
		for (const k of LISTA_MAPAS) expect(crearPartida(new Mundo(MAPAS[k]()), 1).juegos.length).toBe(k === 'feria' ? 3 : 0);
		const l = lab(), q = junto(l, 'sillas'); expect(juegoCerca(l.p, l.j)).toBe(q); const e = l.corre(1, { cargar: true }); expect(e.some((o) => o.q === 'prende')).toBe(true); expect(l.j.clavos).toBe(500 - PRENDER.precio); expect(q.t).toBeGreaterThan(0);
		expect(l.corre(1, { cargar: true }).some((o) => o.q === 'nope')).toBe(true); expect(l.j.clavos).toBe(500 - PRENDER.precio); const f = l.corre(PRENDER.dura + PRENDER.vuelve + 5); expect(f.filter((o) => o.q === 'apaga').length).toBe(1); expect(f.filter((o) => o.q === 'juegolisto').length).toBe(1); l.corre(1, { cargar: true }); expect(q.t).toBeGreaterThan(0);
	});
	test('sin clavos, lejos o caído no se prende', () => { const l = lab(), q = junto(l, 'tagada'); l.j.clavos = PRENDER.precio - 1; l.corre(1, { cargar: true }); expect(q.t).toBe(0); l.j.clavos = 99; l.j.x = 0; l.j.z = 5; l.corre(1, { cargar: true }); expect(l.p.juegos.every((o) => o.t === 0)).toBe(true); expect(l.j.clavos).toBe(99); });
	test('las sillas pegan y sacan volando al que esté debajo, y a nadie más', () => { const l = lab(), q = junto(l, 'sillas', 0, 5.2), a = l.z(q.x + 2, q.z - 2), b = l.z(q.x, q.z - JUEGOS.sillas.radio - 3); a.congela = 0; b.congela = 9999; const v = l.j.vida; l.corre(1, { cargar: true }); l.corre(JUEGOS.sillas.cada * 3); expect(a.vida).toBeLessThan(5000); expect(Math.hypot(a.x - q.x, a.z - q.z)).toBeGreaterThan(3.2); expect(b.vida).toBe(5000); expect(l.j.vida).toBeGreaterThanOrEqual(v - 40); });
	test('el Tagadá les da vueltas y los deja mareados', () => { const l = lab(), q = junto(l, 'tagada', 0, -4.2), a = l.z(q.x + 2, q.z + 1); l.corre(1, { cargar: true }); const g0 = Math.atan2(a.z - q.z, a.x - q.x); l.corre(40); expect(Math.abs(Math.atan2(a.z - q.z, a.x - q.x) - g0)).toBeGreaterThan(0.4); expect(a.aturde).toBeGreaterThan(0); expect(a.vida).toBeLessThan(5000); });
	test('el tiro al blanco les dispara a los que ve, no a los de atrás', () => { const l = lab(), q = junto(l, 'tiro', 0, 3), a = l.z(q.x - 1, q.z + 7), b = l.z(q.x, q.z - 3); a.congela = b.congela = 9999; const e = l.corre(1, { cargar: true }).concat(l.corre(60)); expect(e.filter((o) => o.q === 'corcho').length).toBeGreaterThan(4); expect(a.vida).toBeLessThan(5000); expect(b.vida).toBe(5000); });
});
describe('el Globero', () => {
	test('pasa por encima de una barricada que a los demás los para', () => {
		const llega = (c: ClaseMuerto) => { const l = lab('herrera'); for (const x of [-3.2, -1.1, 1.1, 3.2]) { l.j.clavos = 500; l.j.x = x; l.j.z = 4; expect(poner(l.p, l.j, 'barricada', x, 6, 0)).toBe(true); } l.j.x = 14; l.j.z = 19; const z = l.z(0, 11, c); let n = 0; while (z.z > 5.2 && n++ < 60 * 6) l.corre(1); return { n, obras: l.p.obras.length, golpe: l.p.obras.some((o) => o.vida < o.vidaMax) }; };
		const g = llega('globero'); expect(g.obras).toBeGreaterThan(1); expect(g.n).toBeLessThan(60 * 5); expect(g.golpe).toBe(false);
	});
	test('un tiro le revienta uno; con el último se cae y queda viendo estrellas', () => {
		const l = lab(), z = l.z(0, 6, 'globero'), tiro = { ix: 0, iz: 0, aturde: 0, congela: 0, tipo: 3 }; expect(z.globos).toBe(GLOBOS.trae); for (let i = GLOBOS.trae - 1; i >= 0; i--) { l.corre(1); herir(l.p, z, 5, l.j, tiro); expect(z.globos).toBe(i); } expect(z.aturde).toBeGreaterThanOrEqual(GLOBOS.cae - 1);
		const y = l.z(3, 6, 'globero'); herir(l.p, y, 5, l.j, { ...tiro, tipo: 11 }); expect(y.globos).toBe(0);
	});
	test('se le puede apuntar allá arriba', () => { const l = lab(), z = l.z(0, 8, 'globero'); z.congela = 9999; const e = l.corre(20, { atacar: true, alza: Math.atan2(GLOBOS.alto + 0.9 - 1.3, 6) }); expect(z.vida).toBeLessThan(5000); expect(e.some((o) => o.q === 'globo')).toBe(true); });
});
describe('el Tamborero', () => {
	test('mientras suena, los de cerca corren más; aturdido, no', () => {
		const anda = (toca: boolean, aturde = 0) => { const l = lab(); l.j.x = 0; l.j.z = 18; const z = l.z(0, 8); z.aire = 1; if (toca) { const t = l.z(2.5, 7, 'tamborero'); t.congela = 9999; t.aturde = aturde; expect(aRitmo(l.p, z)).toBe(!aturde); } const a = z.z; l.corre(60); return z.z - a; };
		const solo = anda(false); expect(anda(true) / solo).toBeGreaterThan(1.12); expect(anda(true, 900) / solo).toBeLessThan(1.05);
	});
	test('no se apura a sí mismo ni al jefe, y su ritmo tiene un límite', () => { const l = lab(), t = l.z(0, 5, 'tamborero'), z = l.z(TAMBOR.radio + 1, 5), d = l.z(1, 5, 'diablico'); expect([aRitmo(l.p, t), aRitmo(l.p, z), aRitmo(l.p, d)]).toEqual([false, false, false]); });
});
describe('El Diablico', () => {
	const con = (plan: 1 | 2 | 3 | 4) => { const l = lab(), z = l.z(0, 8, 'diablico'); z.giro = Math.PI; z.descansa = 999; z.plan = plan; z.pt = 0; return { ...l, d: z }; };
	test('la pirueta lo lleva lejos y deja una raya de candela', () => { const l = con(2); l.j.x = 9; l.corre(56 + PIRUETA.tics + 4); expect(Math.hypot(l.d.x, l.d.z - 8)).toBeGreaterThan(PIRUETA.largo * 0.7); const c = l.p.nubes.filter((n) => n.clase === 8); expect(c.length).toBeGreaterThan(3); expect(Math.hypot(c[0].x - c[c.length - 1].x, c[0].z - c[c.length - 1].z)).toBeGreaterThan(5); });
	test('la candela quema a la gente, no a los muertos; esquivar la cruza y la Cortina la apaga', () => {
		const l = lab(), z = l.z(0, 14.2); z.congela = 9999; encender(l.p, 0, 14); l.corre(30); expect(1e5 - l.j.vida).toBeGreaterThanOrEqual(CANDELA.dano); expect(z.vida).toBe(5000);
		const b = lab('bombera'); encender(b.p, 0, 14); b.p.nubes.push({ id: 999, clase: 6, x: 0, z: 14, r: 4, t: 200, dura: 200, de: b.j.id, k: 1 }); b.corre(3); expect(b.p.nubes.some((n) => n.clase === 8)).toBe(false);
	});
	test('llueve candela donde va cada quien, y avisa antes', () => { const l = con(3); let avisos = 0; for (let i = 0; i < 60; i++) { l.corre(1); avisos = Math.max(avisos, l.p.avisos.length); } expect(avisos).toBeGreaterThanOrEqual(4); const v = l.j.vida; l.corre(120); expect(l.j.vida).toBeLessThan(v); });
	test('llama a su murga, con un solo tambor', () => { const l = con(4); l.p.cola = []; l.corre(100); const m = l.p.muertos.map((z) => z.clase); expect(m.length).toBeGreaterThan(3); expect(m.filter((c) => c === 'tamborero').length).toBe(1); });
	test('se cansa como los otros jefes', () => { const l = lab('herrera'), z = l.z(0, 8, 'diablico'); z.vida = z.vidaMax = 1e6; z.descansa = 9; for (let i = 0; i < 40 && !z.rendido; i++) { l.corre(5); herir(l.p, z, 60, l.j, { ix: 0, iz: 0, aturde: 0, congela: 0, tipo: 1 }); } expect(z.rendido).toBeGreaterThan(0); });
});
describe('entero', () => {
	test('la foto lleva los globos y los juegos', () => { const l = lab(), q = junto(l, 'tiro', 0, 3), z = l.z(0, 5, 'globero'); z.globos = 2; l.corre(1, { cargar: true }); const r = new Lee(conAcuse(l.p.t, 0, escribirFoto(l.p, [], true))); r.u8(); const f = leerFoto(r); expect(f.muertos.find((o) => o.id === z.id)!.globos).toBe(z.globos); expect(f.juegos.map((o) => o.t > 0)).toEqual(l.p.juegos.map((o) => o === q)); });
	test('todos los altares y los juegos tienen por dónde llegar', () => { for (const a of [...mundo.datos.altares, ...mundo.datos.juegos!.map((q) => ({ x: q.x + (q.k === 'sillas' ? 3 : 0), z: q.z + (q.k === 'tiro' ? 3 : 0) }))]) { const q = { ...a }; mundo.empujar(q, 0.38, true); expect(Math.hypot(q.x - a.x, q.z - a.z)).toBeLessThan(1.2); } });
	// Lo que promete la etapa: la plaza, el puerto, el cafetal y la feria, una detrás de otra, con lo que cada noche va dejando.
	test('las cuatro noches completas se terminan seguidas', () => {
		const pr = progresoNuevo(), reglas = { modo: 'noche', dureza: 'tranquila' } as const, gente: Oficio[] = ['herrera', 'electricista']; let bajas = 0, minutos = 0;
		LISTA_MAPAS.forEach((k, i) => {
			const p = crearPartida(new Mundo(MAPAS[k]()), 100 + i, reglas), l = gente.map((o, n) => new Bot(meter(p, 'b' + n, o, true, equipoDe(pr, o)).id, MANOS.normal, n)); while (p.fase !== 'gana' && p.fase !== 'pierde' && p.t < TICS * 60 * 25) avanzar(p, new Map(l.map((b) => [b.id, b.decidir(p)])));
			expect([k, p.fase]).toEqual([k, 'gana']); const n = p.jugadores.reduce((a, j) => a + j.bajas, 0), g = paga(8, true, n, reglas); bajas += n; minutos += p.t / TICS / 60; pr.hierro += g.hierro; for (const o of gente) pr.xp[o] += g.xp; expect(anotar(pr, marcaDe(k, reglas), 8, true)).toBe(true); for (const a of ['mazo', 'clavadora'] as const) subirArma(pr, a);
		});
		console.log(`cuatro noches: ${bajas} bajas en ${minutos.toFixed(0)} minutos`); expect(Object.keys(pr.marcas).length).toBe(4); expect(pr.armas.mazo).toBeGreaterThan(1);
	}, 60000);
	test('el jefe está contado para que dure', () => { expect(MUERTOS.diablico.vida).toBeGreaterThan(MUERTOS.pala.vida); });
});
