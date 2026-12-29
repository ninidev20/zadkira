// Una sala: la partida de verdad corre aquí y nadie más decide. No sabe de Cloudflare ni de Bun: recibe
// mensajes, manda mensajes y avanza con el reloj que le den. Así se prueba igual en cualquier parte.
import { equipoSano, type Equipo } from '../src/nucleo/armas';
import { Bot, completar, equipoBot, MANOS, nombreBot } from '../src/nucleo/bot';
import { LISTA_OFICIOS, TICS, type Oficio } from '../src/nucleo/datos';
import { DE_GENTE } from '../publicar';
import { LISTA_MAPAS, MAPAS, Mundo, type ClaveMapa } from '../src/nucleo/mundo';
import { REGLAS, reglasSanas, type Reglas } from '../src/nucleo/modos';
import { avanzar, crearPartida, meter, relevar, total, type Entrada, type Partida } from '../src/nucleo/partida';
import { CADA, conAcuse, escribirFoto, GENTE, Lee, leerEntradas, limpiarNombre, OBRAS_CADA, SENAS_RAPIDAS, TIPO, VERSION, type DeAlla, type DeAqui, type EventoCon, type Orden, type Quien } from '../src/red/cable';

export interface Cuerda { manda(d: string | Uint8Array<ArrayBuffer>): void; cierra(): void }
interface Puesto { cuerda: Cuerda | null; llave: string; nombre: string; oficio: Oficio; equipo: Equipo; id: number; cola: Orden[]; ya: number; /** Permiso para ponerse al día si se atrasó. */ credito: number; bot: Bot | null; /** Cuándo llegó, o cuándo se cayó. */ desde: number; listo: boolean; seno: number }
/** Cuánto espera una sala de desconocidos antes de arrancar con quien haya. */
export const ESPERA = 20_000;
/** Con cuánta gente juega una sala pública; lo que falte lo ponen compañeros del juego. Propuesta. */
export const COMPLETA = 4;
/** Lo que se le guarda el puesto a quien se cayó, si alguien más lo quiere. */
const GUARDA = 25_000;
/** Lo más que puede medir un mensaje de texto de quien juega. */
export const LARGO = 700;
/** Cada mapa se arma una vez, la primera que hace falta. */
const mundos = new Map<ClaveMapa, Mundo>(), mundoDe = (k: ClaveMapa) => mundos.get(k) ?? (mundos.set(k, new Mundo(MAPAS[k]())), mundos.get(k)!);
const MEMORIA = 32, oficioSano = (o: unknown): Oficio => LISTA_OFICIOS.find((k) => k === o) ?? 'herrera';

export class Sala {
	puestos: Puesto[] = []; estado: 'espera' | 'jugando' | 'fin' = 'espera'; p: Partida | null = null;
	private arranca = -1; private reloj = 0; private debe = 0; private n = 0; private pasado: EventoCon[] = []; private historia: { t: number; de: Map<number, [number, number]> }[] = []; private robots: Bot[] = []; private sigue = 1; private avisada = -1; private dicho = 0;
	/** En la de amigos lo escoge quien la hizo; con gente toca al azar. */
	mapa: ClaveMapa = 'plaza'; reglas: Reglas = REGLAS; /** Completar con compañeros del juego. Con gente, siempre. */ llenar: boolean;
	constructor(readonly codigo: string, readonly publica: boolean, private alCambiar: () => void = () => {}) { this.llenar = publica; this.sortear(); }
	private sortear() { if (this.publica) this.mapa = DE_GENTE[Math.floor(Math.random() * DE_GENTE.length)]; }

	get presentes() { return this.puestos.filter((q) => q.cuerda).length; }
	/** Si todavía recibe gente. Ya empezada también, menos cuando está por acabar. */
	get abierta() { return this.presentes < GENTE && (this.estado === 'espera' || (this.estado === 'jugando' && (!total(this.p!) || this.p!.oleada < total(this.p!)))); }

	/** Alguien toca la puerta. Devuelve su puesto o nulo si no cabe. */
	entra(cuerda: Cuerda, h: DeAqui & { q: 'hola' }, ahora: number): Puesto | null {
		const no = (porque: 'llena' | 'vieja' | 'empezada') => { cuerda.manda(JSON.stringify({ q: 'no', porque } satisfies DeAlla)); cuerda.cierra(); return null; };
		if (h.v !== VERSION) return no('vieja');
		const llave = typeof h.llave === 'string' ? h.llave.slice(0, 24) : '', oficio = oficioSano(h.oficio);
		// Quien se cayó vuelve a su mismo cuerpo, que mientras tanto lo cuidó el juego.
		const viejo = llave.length >= 12 ? this.puestos.find((q) => q.llave === llave) : undefined;
		if (viejo) { viejo.cuerda?.cierra(); viejo.cuerda = cuerda; viejo.bot = null; viejo.cola = []; if (this.p && this.estado === 'jugando') cuerda.manda(this.empieza(viejo)); this.contar(); return viejo; }
		if (this.estado === 'jugando' ? !this.abierta : this.puestos.length >= GENTE) return no(this.presentes < GENTE ? 'empezada' : 'llena');
		if (this.estado === 'fin') this.otra(ahora);
		const q: Puesto = { cuerda, llave, nombre: limpiarNombre(h.nombre), oficio, equipo: equipoSano(oficio, h.equipo), id: this.sigue++, cola: [], ya: 0, credito: 0, bot: null, desde: ahora, listo: false, seno: -9999 };
		if (this.estado === 'jugando') return this.cae(q, ahora) ? q : no('llena');
		this.puestos.push(q);
		if (this.publica) { if (this.arranca < 0) this.arranca = ahora + ESPERA; if (this.puestos.length >= COMPLETA) this.arranca = Math.min(this.arranca, ahora + 3000); }
		this.contar(); return q;
	}
	/** Entra a mitad: en un puesto libre, en el de un compañero del juego o en el de quien se fue hace rato. */
	private cae(q: Puesto, ahora: number): boolean {
		const p = this.p!, robot = this.robots.at(-1), ido = this.puestos.find((x) => !x.cuerda && ahora - x.desde > GUARDA), libre = p.jugadores.length < GENTE; if (!libre && !robot && !ido) return false;
		if (!libre) { if (robot) this.robots.pop(); else this.puestos = this.puestos.filter((x) => x !== ido); }
		const j = relevar(p, libre ? 0 : (robot?.id ?? ido!.id), q.nombre, q.oficio, q.equipo); q.id = j.id; this.sigue = Math.max(this.sigue, p.sigue); this.puestos.push(q);
		this.pasado.push({ q: 'levanta', a: j.id, b: 0, x: j.x, y: 0, z: j.z, u: 0, w: 0, t: p.t }); q.cuerda!.manda(this.empieza(q)); this.todos({ q: 'cambia', gente: this.quienes(), llega: q.id }, q); this.contar(); return true;
	}
	private todos(m: DeAlla, menos?: Puesto) { const d = JSON.stringify(m); for (const x of this.puestos) if (x !== menos) x.cuerda?.manda(d); }
	sale(q: Puesto, cuerda: Cuerda) {
		if (q.cuerda !== cuerda) return;
		q.cuerda = null; q.desde = this.reloj; q.listo = false;
		if (this.estado === 'jugando') q.bot = new Bot(q.id, MANOS.normal, q.id); else this.puestos = this.puestos.filter((x) => x !== q);
		if (!this.presentes) { this.estado = 'fin'; this.p = null; this.puestos = []; }
		if (this.publica && !this.puestos.length) this.arranca = -1;
		this.contar();
	}
	recibe(q: Puesto, d: string | ArrayBuffer | Uint8Array, ahora: number) {
		if (typeof d !== 'string') {
			if (d.byteLength > 800 || !d.byteLength) return;
			try {
				const r = new Lee(d), t = r.u8();
				if (t === TIPO.eco) { q.cuerda?.manda(new Uint8Array(d instanceof Uint8Array ? d : new Uint8Array(d))); return; }
				if (t !== TIPO.entradas || this.estado !== 'jugando') return;
				for (const o of leerEntradas(r)) { const falta = (o.n - (q.cola.at(-1)?.n ?? q.ya) + 65536) & 65535; if (falta > 0 && falta < 600) q.cola.push(o); }
				if (q.cola.length > 40) q.cola.splice(0, q.cola.length - 40);
			} catch { /* mensaje cortado: se ignora */ }
			return;
		}
		if (d.length > LARGO) return;
		let m: DeAqui; try { m = JSON.parse(d) as DeAqui; } catch { return; }
		if (m?.q === 'oficio' && this.estado !== 'jugando') { q.oficio = oficioSano(m.oficio); q.equipo = equipoSano(q.oficio, m.equipo); if (m.nombre !== undefined) q.nombre = limpiarNombre(m.nombre); this.contar(); }
		else if (m?.q === 'reglas' && this.estado === 'espera' && !this.publica && q === this.manda()) { this.mapa = LISTA_MAPAS.find((k) => k === m.mapa) ?? 'plaza'; this.reglas = reglasSanas(m.reglas); this.llenar = m.llenar === true; this.contar(); }
		else if (m?.q === 'empezar' && this.estado === 'espera' && !this.publica && q === this.manda()) this.empezar(ahora);
		// Con gente no manda nadie: arranca antes si todos los que están quieren.
		else if (m?.q === 'empezar' && this.estado === 'espera' && this.publica) { q.listo = true; if (this.puestos.every((x) => !x.cuerda || x.listo)) this.empezar(ahora); else this.contar(); }
		else if (m?.q === 'sena' && this.estado === 'jugando' && ahora - q.seno > 900 && Number.isInteger(m.n) && m.n >= 0 && m.n < SENAS_RAPIDAS.length) { q.seno = ahora; this.todos({ q: 'sena', de: q.id, n: m.n }); }
		else if (m?.q === 'otra' && this.estado === 'fin') { this.otra(ahora); this.contar(); }
	}
	private otra(ahora: number) { this.estado = 'espera'; this.p = null; this.robots = []; this.sortear(); if (this.publica) this.arranca = ahora + ESPERA / 2; }
	private manda() { return this.puestos.find((q) => q.cuerda) ?? this.puestos[0]; }
	private quienes(): Quien[] { return [...this.puestos.map((q) => ({ id: q.id, nombre: q.nombre, oficio: q.oficio, equipo: q.equipo, bot: false, esta: !!q.cuerda, listo: q.listo })), ...(this.p?.jugadores.filter((j) => this.robots.some((b) => b.id === j.id)).map((j) => ({ id: j.id, nombre: j.nombre, oficio: j.oficio, equipo: j.equipo, bot: true, esta: true, listo: true })) ?? [])]; }
	private contar() { for (const q of this.puestos) q.cuerda?.manda(JSON.stringify({ q: 'sala', codigo: this.codigo, publica: this.publica, mapa: this.mapa, reglas: this.reglas, llenar: this.llenar, estado: this.estado, yo: q.id, manda: this.manda()?.id ?? 0, gente: this.quienes(), falta: this.arranca < 0 ? -1 : Math.max(0, this.avisada) } satisfies DeAlla)); this.alCambiar(); }
	private empieza(q: Puesto) { return JSON.stringify({ q: 'empieza', mapa: this.mapa, reglas: this.reglas, semilla: this.p!.semilla, gente: this.quienes(), yo: q.id, va: this.p!.t > 0 ? this.p!.oleada : 0 } satisfies DeAlla); }

	empezar(ahora: number) {
		const p = (this.p = crearPartida(mundoDe(this.mapa), crypto.getRandomValues(new Uint32Array(1))[0] | 0, this.reglas)); this.robots = [];
		for (const q of this.puestos) { q.id = meter(p, q.nombre, q.oficio, false, q.equipo).id; q.cola = []; q.ya = 0; q.credito = 0; q.listo = false; }
		if (this.llenar) completar(p.jugadores.map((j) => j.oficio), COMPLETA, p.semilla % 4).forEach((o, i) => { this.robots.push(new Bot(meter(p, nombreBot(o, i), o, true, equipoBot(o, i)).id, MANOS.normal, i + 9)); });
		this.sigue = Math.max(this.sigue, p.sigue);
		p.atras = (visto) => this.atras(visto);
		this.estado = 'jugando'; this.arranca = -1; this.reloj = ahora; this.debe = 0; this.n = 0; this.pasado = []; this.historia = [];
		for (const q of this.puestos) q.cuerda?.manda(this.empieza(q)); this.contar();
	}
	/** Pega donde el que juega vio al muerto, no donde ya está para el servidor. Hasta medio segundo. */
	private atras(visto: number) {
		const p = this.p!; if (visto <= 0 || visto >= p.t) return () => {};
		const h = this.historia.find((x) => x.t >= visto) ?? this.historia[0]; if (!h) return () => {};
		const l: [typeof p.muertos[number], number, number, number, number][] = [];
		for (const z of p.muertos) { const a = h.de.get(z.id); if (a) { l.push([z, z.x, z.z, a[0], a[1]]); z.x = a[0]; z.z = a[1]; } }
		return () => { for (const [z, x, w, ax, az] of l) { z.x += x - ax; z.z += w - az; } };
	}
	/** Se llama seguido; ella sabe cuántos tics le tocan. Devuelve si todavía hay algo que hacer. */
	paso(ahora: number): boolean {
		if (this.estado === 'espera' && this.arranca >= 0) {
			const f = Math.ceil((this.arranca - ahora) / 1000); if (ahora >= this.arranca && this.presentes) this.empezar(ahora); else if (f !== this.avisada) { this.avisada = f; this.contar(); }
		}
		if (this.estado !== 'jugando' || !this.p) return this.presentes > 0;
		// La fila tiene que saber que esta sigue viva y si cabe alguien.
		if (this.publica && ahora - this.dicho > 15_000) { this.dicho = ahora; this.alCambiar(); }
		this.debe += ((ahora - this.reloj) / 1000) * TICS; this.reloj = ahora; if (this.debe > 12) this.debe = 12;
		while (this.debe >= 1 && this.estado === 'jugando') { this.debe--; this.tic(); }
		return true;
	}
	private tic() {
		const p = this.p!, m = new Map<number, Entrada | Entrada[]>();
		for (const q of this.puestos) {
			if (q.bot) { m.set(q.id, q.bot.decidir(p)); continue; }
			// Normal es una por tic. Si se juntaron, se pone al día de a dos, sin poder correr más que nadie.
			q.credito = Math.min(30, q.credito + 1); const k = Math.min(q.cola.length, q.cola.length > 4 ? 2 : 1, q.credito), l = q.cola.splice(0, k);
			if (l.length) { q.credito -= l.length; q.ya = l.at(-1)!.n; m.set(q.id, l.map((o) => ({ ...o.e, visto: Math.max(p.t - MEMORIA, Math.min(p.t, o.e.visto ?? p.t)) }))); } else m.set(q.id, []);
		}
		for (const b of this.robots) m.set(b.id, b.decidir(p));
		avanzar(p, m);
		this.historia.push({ t: p.t, de: new Map(p.muertos.map((z) => [z.id, [z.x, z.z]])) }); if (this.historia.length > MEMORIA) this.historia.shift();
		for (const e of p.eventos) this.pasado.push({ ...e, t: p.t });
		const fin = p.fase === 'gana' || p.fase === 'pierde';
		if (p.t % CADA === 0 || fin) { const c = escribirFoto(p, this.pasado, this.n++ % OBRAS_CADA === 0 || this.pasado.some((e) => e.q === 'pone' || e.q === 'rota')); this.pasado = []; for (const q of this.puestos) q.cuerda?.manda(conAcuse(p.t, q.ya, c)); }
		if (fin) { this.estado = 'fin'; this.puestos = this.puestos.filter((q) => q.cuerda); this.contar(); }
	}
}

/** La fila de desconocidos: siempre manda a la gente a una sala que ya tenga a alguien, para que se encuentren.
 *  Primero las que están esperando; si no hay, una que ya empezó y tenga campo. Solo si no hay ninguna abre otra. */
export class Fila {
	private salas = new Map<string, { hay: number; pidieron: number[]; jugando: boolean; visto: number }>();
	constructor(private nuevo: () => string) {}
	/** Una sala con campo. Quien la pide tiene 15 segundos para llegar antes de soltar su puesto. */
	dame(ahora: number): string {
		let va = '';
		for (const [c, s] of this.salas) {
			// Una sala que no da señales en un minuto se cayó.
			if (ahora - s.visto > 60_000) { this.salas.delete(c); continue; }
			s.pidieron = s.pidieron.filter((t) => ahora - t < 15_000); if (s.hay + s.pidieron.length < GENTE && (!va || (this.salas.get(va)!.jugando && !s.jugando))) va = c;
		}
		if (!va) { va = this.nuevo(); this.salas.set(va, { hay: 0, pidieron: [], jugando: false, visto: ahora }); }
		this.salas.get(va)!.pidieron.push(ahora); return va;
	}
	/** Cada sala pública cuenta cómo está cuando cambia. */
	cuenta(codigo: string, hay: number, abierta: boolean, jugando: boolean, ahora: number) { if (!abierta || !hay) { this.salas.delete(codigo); return; } const s = this.salas.get(codigo) ?? { hay: 0, pidieron: [], jugando, visto: ahora }; if (hay > s.hay) s.pidieron.splice(0, hay - s.hay); Object.assign(s, { hay, jugando, visto: ahora }); this.salas.set(codigo, s); }
	get abiertas() { return this.salas.size; }
}
