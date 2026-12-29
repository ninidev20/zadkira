// Lo que construye cada clase: que cada cosa haga lo suyo, que se pueda recoger y que tenga tope.
import { describe, expect, test } from 'bun:test';
import { LISTA_OFICIOS, OBRAS, OBRAS_DE, RECOGE, REPARTE, TODAS_OBRAS, type ClaseMuerto, type ClaseObra, type Oficio } from '../src/nucleo/datos';
import { sacarMuerto } from '../src/nucleo/muertos';
import { MAPAS, Mundo } from '../src/nucleo/mundo';
import { chica, cuadrar, cuantasTiene, danarObra, miraObra, noPone, poner, precio, recoger, topeObra } from '../src/nucleo/obras';
import { avanzar, crearPartida, meter, QUIETO, type Entrada, type Que } from '../src/nucleo/partida';
import { obra as moldea } from '../src/motor/obras';

const mundo = new Mundo(MAPAS.plaza());
/** Plaza vacía: alguien parado en (0,12), que mira al norte, y su obra en (0,8). */
function lab(o: Oficio, c?: ClaseObra) {
	const p = crearPartida(mundo, 7), j = meter(p, 'A', o); p.obras = []; p.fase = 'pelea'; p.cola = [{ clase: 'tieso', puerta: 0 }]; p.sale = 1e9; j.x = 0; j.z = 12; j.giro = 0; j.clavos = 999;
	const corre = (n: number, e: Partial<Entrada> = {}, cada?: () => void) => { const l: Que[] = []; for (let i = 0; i < n; i++) { cada?.(); avanzar(p, new Map([[j.id, { ...QUIETO, giro: 0, ...e }]])); l.push(...p.eventos.map((q) => q.q)); } return l; };
	const z = (x: number, d: number, k: ClaseMuerto = 'tieso') => { const m = sacarMuerto(p, k, 0, x, d); m.sale = 0; m.vida = m.vidaMax = 5000; m.enfria = 9999; return m; };
	if (c) { const [x, w] = cuadrar(c, 0, 8, 0); expect(poner(p, j, c, x, w, 0)).toBe(true); p.obras[0].enfria = 0; }
	return { p, j, corre, z, o: p.obras[0] };
}
const lejos = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

describe('cada clase construye lo suyo', () => {
	test('barricada para todas y tres que nadie más tiene', () => { const vio = new Set<ClaseObra>(); for (const o of LISTA_OFICIOS) { const l = OBRAS_DE[o]; expect(l.length).toBe(4); expect(l[0]).toBe('barricada'); for (const c of l.slice(1)) { expect(vio.has(c)).toBe(false); vio.add(c); } } expect(vio.size).toBe(18); expect(TODAS_OBRAS.length).toBe(20); });
	test('la entrada solo pone lo de su clase', () => { for (const o of LISTA_OFICIOS) for (const i of [1, 2, 3, 4]) { const l = lab(o), [x, z] = cuadrar(OBRAS_DE[o][i - 1], 0, 8, 0); l.corre(1, { obra: i, ox: x, oz: z }); expect(l.p.obras.map((q) => q.clase)).toEqual([OBRAS_DE[o][i - 1]]); } });
	test('todas tienen dibujo, y no pasa de su sitio', () => { for (const c of TODAS_OBRAS) { const f = moldea(c); expect(f.i.length).toBeGreaterThan(300); expect(f.i.length / 3).toBeLessThan(6500); for (let i = 0; i < f.v.length; i += 12) { expect(Math.abs(f.v[i])).toBeLessThan(1.25); expect(Math.abs(f.v[i + 2])).toBeLessThan(1.25); expect(f.v[i + 1]).toBeGreaterThan(-0.2); } } });
	test('los nombres y las explicaciones caben', () => { for (const c of TODAS_OBRAS) { expect(OBRAS[c].nombre.length).toBeLessThanOrEqual(10); expect(OBRAS[c].que.length).toBeLessThanOrEqual(75); } });
});
describe('recoger y volver a poner', () => {
	test('antes de la campana devuelve todo: moverla sale gratis', () => { const l = lab('herrera'); l.p.fase = 'prepara'; l.p.reloj = 900; const antes = l.j.clavos; poner(l.p, l.j, 'barricada', 0, 8.5, 0); expect(l.j.clavos).toBeLessThan(antes); l.corre(1, { obra: RECOGE, ox: 0, oz: 8.5 }); expect(l.p.obras).toEqual([]); expect(l.j.clavos).toBe(antes); });
	test('golpeada devuelve menos, y en plena pelea tres cuartos', () => { const l = lab('electricista', 'torreta'), c = precio(l.j, 'torreta'), o = l.o; expect(miraObra(l.p, l.j, o.x, o.z).da).toBe(Math.floor(c * 0.75)); o.vida = o.vidaMax / 2; expect(miraObra(l.p, l.j, o.x, o.z).da).toBe(Math.floor(c * 0.375)); const n = l.j.clavos; expect(recoger(l.p, l.j, o.x, o.z)).toBe(true); expect(l.j.clavos).toBe(n + Math.floor(c * 0.375)); });
	test('lo de otra persona no se toca; lo de un vecino simulado o de quien se fue, sí', () => { const l = lab('herrera', 'reja'), b = meter(l.p, 'B', 'bombera'), c = meter(l.p, 'C', 'bombera', true); b.x = c.x = 0; b.z = c.z = 10; expect(recoger(l.p, b, l.o.x, l.o.z)).toBe(false); l.o.de = c.id; expect(miraObra(l.p, b, l.o.x, l.o.z).no).toBe(''); l.o.de = 999; expect(recoger(l.p, b, l.o.x, l.o.z)).toBe(true); });
	test('los barriles del mapa se quedan', () => { const l = lab('cocinero'); l.p.obras.push({ id: 900, clase: 'barril', x: 0.5, z: 9.5, g: 0, vida: 10, vidaMax: 10, de: 0, enfria: 0, giro: 0, carga: 0, pua: 0, rapida: 1 }); expect(recoger(l.p, l.j, 0.5, 9.5)).toBe(false); });
});
describe('cuántas caben', () => {
	test('cada quien tiene su cuenta, y entre cuatro no se llena la plaza', () => { const l = lab('herrera'); expect(topeObra(l.p, l.j, 'barricada')).toBe(OBRAS.barricada.tope); const b = meter(l.p, 'B', 'herrera'); poner(l.p, l.j, 'barricada', 0, 8.5, 0); expect(cuantasTiene(l.p, b, 'barricada')).toBe(0); meter(l.p, 'C', 'bombera'); meter(l.p, 'D', 'cocinero'); for (const o of LISTA_OFICIOS) expect(OBRAS_DE[o].reduce((n, c) => n + topeObra(l.p, l.j, c), 0) * 4).toBeLessThanOrEqual(100); expect(REPARTE[4]).toBeGreaterThan(0.4); });
	test('al llegar al tope dice qué hacer', () => { const l = lab('bombera'); for (let i = 0; i < OBRAS.muneco.tope; i++) { l.j.x = i * 3; expect(poner(l.p, l.j, 'muneco', i * 3 + 0.5, 9.5, 0)).toBe(true); } l.j.x = 0; expect(noPone(l.p, l.j, 'muneco', 0.5, 14.5, 0)).toContain('Recoge una'); });
});
describe('qué hace cada una', () => {
	test('la Reja aguanta más y le duele a quien le pega', () => { const l = lab('herrera', 'reja'), b = lab('herrera', 'barricada'); expect(l.o.vidaMax).toBeGreaterThan(b.o.vidaMax * 2); expect(l.o.pua).toBeGreaterThan(0); expect(b.o.pua).toBe(0); });
	test('el Martinete cae sobre los que se arriman', () => { const l = lab('herrera', 'martinete'), a = l.z(l.o.x + 1.2, l.o.z), b = l.z(l.o.x + 7, l.o.z); expect(l.corre(3)).toContain('martinete'); expect(a.vida).toBeLessThan(5000); expect(b.vida).toBe(5000); });
	test('la Bobina salta de uno a otro', () => { const l = lab('electricista', 'bobina'), t = [2, 3.2, 4.4].map((d) => l.z(l.o.x + d, l.o.z)); l.corre(30); for (const z of t) expect(z.vida).toBeLessThan(5000); });
	test('el Panal envenena y no necesita verlos', () => { const l = lab('curandera', 'panal'), a = l.z(l.o.x + 5, l.o.z); l.corre(4); expect(a.veneno).toBeGreaterThan(0); });
	test('el Incensario los duerme', () => { const l = lab('curandera', 'incensario'), a = l.z(l.o.x + 1.5, l.o.z); l.corre(60); expect(a.dormido).toBeGreaterThan(0); });
	test('el Catre cura y levanta solo a quien se cae cerca', () => { const l = lab('curandera', 'catre'), b = meter(l.p, 'B', 'herrera'); b.x = l.o.x + 1.5; b.z = l.o.z; b.vida = 40; l.corre(120); expect(b.vida).toBeGreaterThan(41); l.j.x = 14; l.j.z = 18; b.vida = 0; b.derribo = 900; l.corre(200); expect(b.derribo).toBe(0); expect(b.vida).toBeGreaterThan(0); expect(l.o.vida).toBeLessThan(l.o.vidaMax); });
	test('el Garfio trae al que está más lejos', () => { const l = lab('pescador', 'garfio'), a = l.z(l.o.x + 2, l.o.z), b = l.z(l.o.x + 8, l.o.z); l.corre(60); expect(lejos(b, l.o)).toBeLessThan(5); expect(b.red).toBeGreaterThan(0); expect(a.red).toBe(0); });
	test('en el Jabón se resbalan una vez y siguen', () => { const l = lab('pescador', 'jabon'), a = l.z(0, l.o.z - 2.4); a.enfria = 0; expect(l.corre(120)).toContain('patina'); expect(l.o.vida).toBeLessThan(l.o.vidaMax); });
	test('el Hidrante los moja y los echa para atrás', () => { const l = lab('bombera', 'hidrante'), a = l.z(l.o.x, l.o.z - 4), d = lejos(a, l.o); a.congela = 0; a.quieto = 0; l.corre(110); expect(a.moja).toBeGreaterThan(0); expect(lejos(a, l.o)).toBeGreaterThan(d - 1.2); });
	test('el Muñeco los llama y le pegan a él', () => { const l = lab('bombera', 'muneco'), a = l.z(l.o.x + 4, l.o.z); a.enfria = 0; l.j.x = 0; l.j.z = 18; l.corre(420); expect(l.o.vida).toBeLessThan(l.o.vidaMax); expect(l.j.vida).toBe(l.j.vidaMax); expect(l.p.farol.vida).toBe(l.p.farol.max); });
	test('la Espuma los pone lentos y los congela', () => { const l = lab('bombera', 'espuma'), a = l.z(0, l.o.z); let tieso = false; l.corre(260, {}, () => { a.x = 0; a.z = l.o.z; tieso ||= a.hielo > 0; }); expect(a.lento).toBeGreaterThan(0); expect(tieso).toBe(true); });
	test('el Aceite los quema', () => { const l = lab('cocinero', 'aceite'), a = l.z(0, l.o.z); l.corre(30); expect(a.quema).toBeGreaterThan(0); expect(a.vida).toBeLessThan(5000); });
	test('el Tanque explota al romperse', () => { const l = lab('cocinero', 'tanque'), a = l.z(l.o.x + 2, l.o.z); danarObra(l.p, l.o, 999, l.j); expect(a.vida).toBeLessThan(4950); expect(l.p.obras.includes(l.o)).toBe(false); });
	test('las del piso no estorban y las demás sí', () => { for (const c of TODAS_OBRAS) if (c !== 'barril') { const l = lab(LISTA_OFICIOS.find((o) => OBRAS_DE[o].includes(c))!, c); l.corre(1); expect([c, l.p.tapa.some((v) => v > 0)]).toEqual([c, chica(c) || c === 'barricada' || c === 'reja']); } });
	test('«Aceite fino» apura todas las que trabajan solas', () => { for (const [o, c] of [['electricista', 'torreta'], ['electricista', 'bobina'], ['herrera', 'martinete'], ['curandera', 'panal'], ['pescador', 'garfio']] as [Oficio, ClaseObra][]) { const mide = (n: number) => { const l = lab(o); l.j.mejoras.aceite = n; poner(l.p, l.j, c, ...cuadrar(c, 0, 8, 0), 0); const q = l.p.obras[0], a = l.z(q.x + 1.5, q.z); q.enfria = 0; let espera = 0; l.corre(40, {}, () => { a.x = q.x + 1.5; a.z = q.z; a.congela = 9999; espera = Math.max(espera, q.enfria); }); return espera; }; expect([c, mide(1) < mide(0)]).toEqual([c, true]); } });
});
