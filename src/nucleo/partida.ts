// Una partida entera, sin saber de pantallas ni de redes: recibe lo que pide cada quien y avanza un tic.
// Todo lo que sale de aquí se puede repetir igual con la misma semilla y las mismas entradas.
import { Azar } from './azar';
import { Campo } from './caminos';
import { equipoBase, type Equipo } from './armas';
import { ABROJOS, CLAVOS, CUERPO, cuantos, DT, ESQUIVE, FAROL, HERRADURA, LISTA_MUERTOS, LISTA_OBRAS, TODAS_OBRAS, BARRIL, esJefe, MUERTOS, OBRAS, OFICIOS, OLLA, PREPARA, PUCHERO, REFLECTOR, SAZON, SIRENA, TRAMPA, TORRETA, TUMBADO, VIVOS, type ClaseMuerto, type ClaseObra, type Oficio } from './datos';
import { sortear, type ClaveMejora } from './mejoras';
import { CADA_JEFE, desvelar, DUREZAS, furiaDe, REGLAS, type OleadaDe, type Reglas } from './modos';
import { moverMuerto, sacarMuerto, separar, type Muerto } from './muertos';
import { abrirJuegos, correrJuegos, prender, type JuegoFeria } from './juegos';
import { celda, Mundo, N, sacar } from './mundo';
import { alzar, carga, chocarAltares, colocar, conManos, enProcesion, enSuSitio, MARCHA, marchar, oleadaMarcha, otroMas, pasarFarol, type Farol } from './procesion';
import { amarrar, armaDe, cargador, conRama, correrFilo, correrOla, curar, dejar, empezar2, empezar3, fuerza, golpear, golpesDe, habilidad, herir, llevar, males, nubes, saltar, segundo, usarArma, volarFrasco, type Nube } from './pelea';

/** Lo que alguien pide en un tic. Gente y compañeros automáticos mandan lo mismo. */
export interface Entrada {
	/** Hacia dónde camina, en el mapa. */
	x: number; z: number;
	/** Hacia dónde apunta. */
	giro: number; alza: number;
	atacar: boolean; segundo: boolean; habilidad: boolean; esquivar: boolean; recargar: boolean;
	/** En Procesión: tomar el farol o devolverlo. */
	cargar?: boolean;
	/** 0 nada; 1, 2 o 3 la obra que se pone, en `ox`, `oz`, volteada o no. */
	obra: number; ox: number; oz: number; og: number;
	/** Mejora que escoge, o -1. */
	elige: number;
	listo: boolean;
	/** En línea: el tic que esta persona estaba viendo cuando lo pidió. */
	visto?: number;
}
export const QUIETO: Entrada = { x: 0, z: 0, giro: 0, alza: 0, atacar: false, segundo: false, habilidad: false, esquivar: false, recargar: false, obra: 0, ox: 0, oz: 0, og: 0, elige: -1, listo: false };

/** 0 nada, 1 a 3 mazazos, 4 el segundo, 5 la habilidad. */
export type Accion = 0 | 1 | 2 | 3 | 4 | 5;
export interface Jugador {
	id: number; nombre: string; bot: boolean; oficio: Oficio;
	x: number; z: number; vx: number; vz: number; giro: number; alza: number;
	vida: number; vidaMax: number;
	/** Tics que le quedan tumbado; 0 si está de pie. */
	derribo: number; ayuda: number; fuera: boolean; velas: number;
	clavos: number; mejoras: Partial<Record<ClaveMejora, number>>; ofrece: ClaveMejora[]; listo: boolean;
	accion: Accion; at: number; combo: number; cadena: number; pide: number;
	congela: number; limpio: number; dolor: number;
	esquive: number; ex: number; ez: number; cargas: number; vuelve: number;
	e2: number; e3: number;
	balas: number; recarga: number; enfria: number; abre: number; cuenta: number;
	/** Empujón que recibió. */
	ix: number; iz: number;
	bajas: number; hecho: number;
	/** El arma, lo que le puso y las ramas de su árbol. */
	equipo: Equipo;
	/** Tics desde que se quitó, si el golpe que viene sale con brío, tics dentro de un Corro firme y lo que falta para que Terca vuelva. */
	salto: number; brio: number; firme: number; terca: number;
	/** Tics que le quedan de Sazón, y de su Sirena sonando. */
	sazon: number; escudo: number;
}
export interface Obra { id: number; clase: ClaseObra; x: number; z: number; g: number; vida: number; vidaMax: number; de: number; enfria: number; giro: number; carga: number; pua: number; rapida: number; tiros?: number }
/** Lo que va por el aire: 0 herradura, 1 lápida de Don Pala, 2 frasco, 3 atarraya, 4 ola (su `y` es medio ancho), 5 filazo. */
export interface Vuelo { id: number; clase: 0 | 1 | 2 | 3 | 4 | 5; x: number; y: number; z: number; vx: number; vy: number; vz: number; vive: number; rebota: number; de: number; ya: number[]; dano: number; radio?: number; chico?: boolean }
/** Marca en el piso de lo que va a pasar: 0 círculo, 1 arco, 2 línea, 3 aro (de `ancho` a `r`; adentro no pega). */
export interface Aviso { clase: 0 | 1 | 2 | 3; x: number; z: number; giro: number; r: number; ancho: number; t: number; dura: number }
export interface Olla { id: number; x: number; z: number; t: number }

export const QUE = ['pega', 'muere', 'clavo', 'rayo', 'yunque', 'corriente', 'duele', 'tumba', 'levanta', 'pone', 'rota', 'arregla', 'farol', 'oleada', 'campana', 'olla', 'lapida', 'ruge', 'cae', 'torreta', 'mejora', 'vacio', 'recarga', 'fin', 'zumba', 'esquiva', 'sale', 'nope', 'zarpa', 'sopla', 'suena', 'clan', 'herradura', 'aturdido', 'golpeobra', 'nube', 'frasco', 'revienta', 'cura', 'brinca', 'eco', 'aviva', 'terca', 'altar', 'toma', 'fogon', 'red', 'ola', 'llora', 'sirena', 'sazon', 'hielo', 'globo', 'prende', 'apaga', 'juegolisto', 'corcho'] as const;
export type Que = (typeof QUE)[number];
/** Algo que pasó en este tic, para verlo y oírlo. Los números cambian de sentido según `q`. */
export interface Evento { q: Que; a: number; b: number; x: number; y: number; z: number; u: number; w: number }

export interface Partida {
	mundo: Mundo; semilla: number; reglas: Reglas; azar: Azar; t: number;
	jugadores: Jugador[]; muertos: Muerto[]; obras: Obra[]; vuelos: Vuelo[]; avisos: Aviso[]; ollas: Olla[]; nubes: Nube[]; /** Los juegos mecánicos del mapa, si tiene. */ juegos: JuegoFeria[]; /** Golpes que se repiten solos. */ ecos: { t: number; de: number; x: number; z: number; giro: number; alcance: number; arco: number; dano: number; yunque: number }[];
	farol: Farol;
	fase: 'prepara' | 'pelea' | 'gana' | 'pierde';
	/** La oleada que se pelea, o la que viene si se está preparando. Empieza en 1. */
	oleada: number; reloj: number; cola: { clase: ClaseMuerto; puerta: number }[]; sale: number;
	/** Celdas con algo construido que estorba. */
	tapa: Uint8Array;
	gente: Campo; luz: Campo; sucio: boolean;
	eventos: Evento[]; sigue: number;
	/** La campanada que ya se armó, para no armarla en cada tic. */
	arma?: { n: number; o: OleadaDe };
	/** Solo adelanta mi propio cuerpo mientras llega lo que dice el servidor: no hiere, no gasta, no construye. */
	sombra: boolean;
	/** En línea: pone a los muertos donde quien pide los estaba viendo, y devuelve cómo dejarlos en su sitio. */
	atras?: (visto: number) => () => void;
}

export function avisar(p: Partida, q: Que, a = 0, b = 0, x = 0, y = 0, z = 0, u = 0, w = 0) { p.eventos.push({ q, a, b, x, y, z, u, w }); }
export const dePie = (j: Jugador) => j.derribo <= 0 && !j.fuera;
export const tiene = (j: Jugador, k: ClaveMejora) => j.mejoras[k] ?? 0;
export { armaDe, cubierto, cargador, conMod, conRama, enAbanico, espera2, espera3, golpear, golpesDe, herir, recarga, tocados, type ClaseNube, type Golpe, type Nube } from './pelea';
export const cargas = (j: Jugador) => ESQUIVE.cargas + tiene(j, 'saque');
/** Lo que le cuesta una obra a este oficio. */
export const precio = (j: Jugador, c: ClaseObra) => Math.round(OBRAS[c].precio * (c === 'barricada' && j.oficio === 'herrera' ? 0.5 : (c === 'torreta' || c === 'reflector') && j.oficio === 'electricista' ? 0.7 : (c === 'puchero' && j.oficio === 'cocinero') || (c === 'trampa' && j.oficio === 'pescador') ? 0.6 : 1));
export const topeObra = (p: Partida, c: ClaseObra) => Math.round(OBRAS[c].tope * (c === 'torreta' ? p.jugadores.length : 0.75 + 0.25 * p.jugadores.length)) + (c === 'torreta' ? p.jugadores.filter((j) => conRama(j, 'e8')).length : 0);
/** Cuántas campanadas tiene la noche; 0 si no se acaba. */
export const total = (p: Partida) => (p.reglas.modo === 'desvelo' ? 0 : p.mundo.datos.oleadas.length);
/** Lo que trae una campanada, la que se diga o la que toca. */
export function oleadaDe(p: Partida, n = p.oleada): OleadaDe {
	if (enProcesion(p)) { if (p.arma?.n !== n) p.arma = { n, o: oleadaMarcha(p, n) }; return p.arma.o; }
	if (p.reglas.modo !== 'desvelo') { const o = p.mundo.datos.oleadas; return o[Math.min(o.length, n) - 1]; }
	if (p.arma?.n !== n) p.arma = { n, o: desvelar(p.mundo.datos, p.semilla, n, LISTA_MUERTOS.filter(esJefe)) }; return p.arma.o;
}
export const jefeDeOleada = (p: Partida, n = p.oleada) => (Object.keys(oleadaDe(p, n).muertos) as ClaseMuerto[]).find(esJefe);
/** Cuánto duele aquí y ahora: la dificultad y, en Desvelo, lo que llevas despierto. */
export const rigor = (p: Partida) => DUREZAS[p.reglas.dureza].dano * (p.reglas.modo === 'desvelo' ? furiaDe(p.oleada) : 1);
export const puertasDe = (p: Partida) => oleadaDe(p).puertas;
export const quedan = (p: Partida) => p.cola.length + p.muertos.length;

export function crearPartida(mundo: Mundo, semilla: number, reglas: Reglas = REGLAS): Partida {
	const p: Partida = { mundo, semilla, reglas, azar: new Azar(semilla), t: 0, jugadores: [], muertos: [], obras: [], vuelos: [], avisos: [], ollas: [], nubes: [], juegos: abrirJuegos(mundo.datos.juegos), ecos: [], farol: { vida: FAROL.vida, max: FAROL.vida, x: 0, z: 0, lleva: 0, prende: 0, alza: 0 }, fase: 'prepara', oleada: 1, reloj: PREPARA.primera, cola: [], sale: 0, tapa: new Uint8Array(N * N), gente: new Campo(), luz: new Campo(), sucio: true, eventos: [], sigue: 1, sombra: false };
	colocar(p); ponerBarriles(p); return p;
}
/** Los barriles del mapa vuelven a su sitio en cada preparación. */
function ponerBarriles(p: Partida) { for (const b of p.mundo.datos.barriles) if (!p.obras.some((o) => Math.abs(o.x - b.x) < 1.2 && Math.abs(o.z - b.z) < 1.2) && !p.jugadores.some((j) => Math.hypot(j.x - b.x, j.z - b.z) < 1)) p.obras.push({ id: p.sigue++, clase: 'barril', x: b.x, z: b.z, g: 0, vida: OBRAS.barril.vida, vidaMax: OBRAS.barril.vida, de: 0, enfria: 0, giro: 0, carga: 0, pua: 0, rapida: 1 }); p.sucio = true; }
export function meter(p: Partida, nombre: string, oficio: Oficio, bot = false, equipo: Equipo = equipoBase(oficio)): Jugador {
	const s = p.mundo.datos.salida[p.jugadores.length % p.mundo.datos.salida.length], v = OFICIOS[oficio].vida;
	const j: Jugador = { id: p.sigue++, nombre, bot, oficio, x: s.x, z: s.z, vx: 0, vz: 0, giro: 0, alza: 0, vida: v, vidaMax: v, derribo: 0, ayuda: 0, fuera: false, velas: 1 + (equipo.ramas.includes('h6') ? 1 : 0), clavos: CLAVOS.empieza, mejoras: {}, ofrece: [], listo: false, accion: 0, at: 0, combo: 0, cadena: 0, pide: 0, congela: 0, limpio: 0, dolor: 0, esquive: 0, ex: 0, ez: 0, cargas: ESQUIVE.cargas, vuelve: 0, e2: 0, e3: 0, balas: 0, recarga: 0, enfria: 0, abre: 0, cuenta: 0, ix: 0, iz: 0, bajas: 0, hecho: 0, equipo, salto: 0, brio: 0, firme: 0, terca: 0, sazon: 0, escudo: 0 };
	j.balas = cargador(j); p.jugadores.push(j);
	return j;
}

/** Alguien llega a mitad de la noche: toma el puesto de `sale`, o uno libre, con lo que ya tendría a estas alturas. */
export function relevar(p: Partida, sale: number, nombre: string, oficio: Oficio, equipo: Equipo): Jugador {
	const i = p.jugadores.findIndex((q) => q.id === sale), v = i < 0 ? null : p.jugadores.splice(i, 1)[0], j = meter(p, nombre, oficio, false, equipo), otros = p.jugadores.filter((q) => q !== j);
	if (v) { p.jugadores.splice(p.jugadores.indexOf(j), 1); p.jugadores.splice(i, 0, j); if (p.farol.lleva === v.id) p.farol.lleva = 0; for (const o of p.obras) if (o.de === v.id) o.de = j.id; }
	j.clavos = Math.max(CLAVOS.empieza, v ? v.clavos : Math.round(otros.reduce((a, q) => a + q.clavos, 0) / Math.max(1, otros.length)));
	for (let n = 1; n < p.oleada; n++) { j.ofrece = sortear(p.azar, oficio, j.mejoras, armaDe(j).tipo); escoger(p, j, 0); } j.vida = j.vidaMax; j.balas = cargador(j); j.cargas = cargas(j);
	const s = v && dePie(v) ? v : enProcesion(p) ? p.farol : null; if (s) { j.x = s.x; j.z = s.z; p.mundo.empujar(j, CUERPO.radio, true); }
	return j;
}

// ── El tic ────────────────────────────────────────────────────────────────────────────────────────
export function avanzar(p: Partida, m: Map<number, Entrada | Entrada[]>) {
	p.eventos = [];
	if (p.fase === 'gana' || p.fase === 'pierde') return;
	p.t++;
	for (const j of p.jugadores) {
		const e = m.get(j.id);
		if (e) for (const q of Array.isArray(e) ? e : [e]) { const vuelve = q.visto !== undefined && p.atras?.(q.visto); mandar(p, j, q); if (vuelve) vuelve(); }
		else mandar(p, j, { ...QUIETO, giro: j.giro, alza: j.alza });
	}
	if (p.sucio) taparObras(p);
	if (p.t % 12 === 1 || p.sucio) p.gente.llenar(p.mundo, p.jugadores.filter(dePie), p.tapa);
	if (p.sucio || (enProcesion(p) && p.t % 12 === 7)) p.luz.llenar(p.mundo, [{ x: p.farol.x, z: p.farol.z, r: enSuSitio(p) ? p.mundo.datos.farol.r : 0 }], p.tapa);
	p.sucio = false;
	for (const z of [...p.muertos]) moverMuerto(p, z);
	separar(p);
	obras(p); correrJuegos(p); vuelos(p); nubes(p); males(p); ollas(p); avisos(p); tumbados(p);
	fases(p);
}

function fases(p: Partida) {
	const f = oleadaDe(p), n = p.jugadores.length;
	if (p.fase === 'prepara') {
		p.reloj--;
		const g = p.jugadores.filter((j) => !j.bot);
		if (p.reloj > PREPARA.antes && (g.length ? g : p.jugadores).every((j) => j.listo)) p.reloj = PREPARA.antes;
		if (p.reloj === PREPARA.antes) avisar(p, 'campana', p.oleada);
		if (p.reloj > 0) return;
		for (const j of p.jugadores) { if (j.ofrece.length) escoger(p, j, 0); j.listo = false; }
		p.fase = 'pelea'; p.sale = 20; p.cola = [];
		if (p.jugadores.some((j) => conRama(j, 'c9'))) for (const s of [-1, 1]) p.ollas.push({ id: p.sigue++, x: s * 2.6, z: 2.6, t: OLLA.dura * 3 });
		// Las clases van revueltas, pero los más pesados nunca salen de primero.
		for (const [c, k] of Object.entries(f.muertos) as [ClaseMuerto, number][]) for (let i = 0; i < (esJefe(c) ? k : Math.max(1, Math.round(cuantos(k, n) * DUREZAS[p.reglas.dureza].cuantos))); i++) p.cola.push({ clase: c, puerta: f.puertas[(i + p.azar.entero(2)) % f.puertas.length] });
		for (let i = p.cola.length - 1; i > 0; i--) { const k = p.azar.entero(i + 1); [p.cola[i], p.cola[k]] = [p.cola[k], p.cola[i]]; }
		const peso = (c: ClaseMuerto) => (esJefe(c) ? -1 : c === 'tieso' ? 0 : 0.3);
		p.cola = p.cola.map((q, i) => ({ q, o: i / p.cola.length + peso(q.clase) })).sort((a, b) => a.o - b.o).map((q) => q.q);
		avisar(p, 'oleada', p.oleada, 1);
		return;
	}
	if (p.cola.length) {
		p.sale--;
		if (p.sale <= 0 && p.muertos.length < VIVOS + 3 * (n - 1)) {
			const q = p.cola.shift()!;
			sacarMuerto(p, q.clase, q.puerta);
			p.sale = esJefe(q.clase) ? 240 : Math.round(f.ritmo / (0.6 + 0.4 * n));
		}
	} else if (enProcesion(p)) { if (--p.sale <= 0) otroMas(p); }
	else if (!p.muertos.length) terminar(p);
	if (enProcesion(p) && marchar(p)) terminar(p);
	if (p.farol.vida <= 0 || (n && !p.jugadores.some((j) => dePie(j) || (!j.fuera && j.velas > 0)))) { p.fase = 'pierde'; avisar(p, 'fin', 0); }
}
function terminar(p: Partida) {
	avisar(p, 'oleada', p.oleada, 0);
	const fin = total(p); if (fin && p.oleada >= fin) { p.fase = 'gana'; avisar(p, 'fin', 1); return; }
	// En Desvelo cada jefe devuelve la vela: sin eso, un tropiezo del principio pesaría toda la noche.
	if (!fin && p.oleada % CADA_JEFE === 0) for (const j of p.jugadores) j.velas = Math.max(j.velas, 1 + (conRama(j, 'h6') ? 1 : 0));
	p.oleada++; p.fase = 'prepara'; p.reloj = enProcesion(p) ? PREPARA.marcha : fin ? PREPARA.otras : PREPARA.desvelo; p.avisos = []; if (enProcesion(p)) recoger(p); colocar(p); ponerBarriles(p);
	p.farol.vida = Math.min(p.farol.max, p.farol.vida + p.farol.max * FAROL.sana);
	for (const j of p.jugadores) {
		if (j.fuera || j.derribo > 0) { Object.assign(j, { fuera: false, derribo: 0, ayuda: 0, vida: j.vidaMax * 0.5 }); const s = enProcesion(p) ? p.farol : p.mundo.datos.salida[0]; j.x = s.x; j.z = s.z; p.mundo.empujar(j, CUERPO.radio, true); avisar(p, 'levanta', j.id, 0, j.x, 0, j.z); }
		j.vida = Math.min(j.vidaMax, j.vida + j.vidaMax * 0.35);
		j.clavos += Math.round(CLAVOS.oleada * (1 + 0.3 * tiene(j, 'ahorro')));
		j.ofrece = sortear(p.azar, j.oficio, j.mejoras, armaDe(j).tipo);
		j.listo = false;
	}
}
/** La marcha sigue a otro lado: lo que pusieron se recoge y devuelve buena parte de los clavos. */
function recoger(p: Partida) {
	for (const o of p.obras) { const j = p.jugadores.find((q) => q.id === o.de); if (j && o.clase !== 'barril') j.clavos += Math.round(precio(j, o.clase) * MARCHA.devuelve * (o.vida / o.vidaMax)); }
	p.obras = p.obras.filter((o) => o.clase === 'barril'); p.sucio = true;
}
export function escoger(p: Partida, j: Jugador, i: number) {
	const k = j.ofrece[i];
	if (!k) return;
	j.mejoras[k] = tiene(j, k) + 1;
	j.ofrece = [];
	if (k === 'corazon') { j.vidaMax += 25; j.vida = Math.min(j.vidaMax, j.vida + 50); }
	if (k === 'cargador') j.balas = cargador(j);
	if (k === 'saque') j.cargas = cargas(j);
	avisar(p, 'mejora', j.id);
}

// ── Cada quien ────────────────────────────────────────────────────────────────────────────────────
/** Un tic de una persona. En sombra solo mueve el cuerpo y las animaciones. */
export function mandar(p: Partida, j: Jugador, e: Entrada) {
	if (e.elige >= 0 && !p.sombra) escoger(p, j, e.elige);
	if (e.listo && p.fase === 'prepara' && !j.ofrece.length) j.listo = true;
	if (j.fuera) return;
	if (j.e2 > 0) j.e2--; if (j.e3 > 0) j.e3--; if (j.limpio > 0) j.limpio--; if (j.dolor > 0) j.dolor--; if (j.enfria > 0) j.enfria--; if (j.firme > 0) j.firme--; if (j.terca > 0) j.terca--; if (j.sazon > 0) j.sazon--; if (j.escudo > 0) j.escudo--;
	if (j.cargas < cargas(j) && ++j.vuelve >= ESQUIVE.vuelve) { j.vuelve = 0; j.cargas++; }
	if (j.derribo > 0) { j.vx = j.vz = 0; j.accion = 0; empujon(p, j); return; }
	if (j.congela > 0) { j.congela--; return; }
	if (e.cargar && !p.sombra && !pasarFarol(p, j)) prender(p, j);
	const d = OFICIOS[j.oficio], ocupa = carga(p, j);
	if (ocupa) { if (e.habilidad && !p.sombra) alzar(p, j); e = conManos(e); }
	// Los clavos se recargan aunque esquives.
	if (j.recarga > 0 && --j.recarga === 0) j.balas = cargador(j);
	if (e.obra && !p.sombra) poner(p, j, LISTA_OBRAS[e.obra - 1], e.ox, e.oz, e.og);

	if (e.esquivar && j.cargas > 0 && j.esquive <= 0 && j.accion !== 5) {
		const l = Math.hypot(e.x, e.z);
		j.ex = l > 0.2 ? e.x / l : -Math.sin(e.giro) * -1; j.ez = l > 0.2 ? e.z / l : Math.cos(e.giro);
		j.cargas--; j.esquive = ESQUIVE.dura; j.limpio = Math.max(j.limpio, ESQUIVE.limpio); j.accion = 0; j.at = 0;
		avisar(p, 'esquiva', j.id, 0, j.x, 0, j.z);
	}
	if (j.esquive > 0) {
		const k = j.esquive / ESQUIVE.dura, v = ESQUIVE.v * (0.45 + 0.75 * k);
		if (--j.esquive === 0) j.salto = 34; j.vx = j.ex * v; j.vz = j.ez * v; j.giro = e.giro; j.alza = e.alza;
		caminar(p, j); return;
	}

	j.giro = e.giro; j.alza = e.alza;
	// Un poder puede cortar el final de un golpe que ya cayó: así responde de una vez.
	if (j.accion === 0 || (j.accion < 4 && j.at > golpesDe(j)[j.accion - 1].pega + 3)) {
		if (e.segundo && j.e2 <= 0) empezar2(p, j);
		else if (e.habilidad && j.e3 <= 0) empezar3(p, j);
	}
	let lento = usarArma(p, j, e);
	if (j.accion === 4) lento = Math.min(lento, segundo(p, j));
	if (j.accion === 5) { habilidad(p, j); if (j.oficio === 'herrera' && j.accion === 5) { caminar(p, j); return; } lento = 0.3; }

	const l = Math.max(1, Math.hypot(e.x, e.z)), v = d.paso * (1 + 0.09 * tiene(j, 'pies')) * lento * (j.sazon > 0 ? SAZON.paso : 1) * (ocupa ? MARCHA.carga : 1), k = 1 - Math.exp(-(e.x || e.z ? 17 : 21) * DT);
	j.vx += ((e.x / l) * v - j.vx) * k; j.vz += ((e.z / l) * v - j.vz) * k;
	caminar(p, j);
}
function empujon(p: Partida, j: Jugador) { const k = Math.exp(-8 * DT); j.x += j.ix * DT; j.z += j.iz * DT; j.ix *= k; j.iz *= k; p.mundo.empujar(j, CUERPO.radio, true); }
function caminar(p: Partida, j: Jugador) {
	j.x += j.vx * DT; j.z += j.vz * DT;
	empujon(p, j); chocarAltares(p, j, CUERPO.radio);
	for (const o of p.obras) if (chica(o.clase)) sacar(j, CUERPO.radio, { x0: o.x - 0.4, x1: o.x + 0.4, z0: o.z - 0.4, z1: o.z + 0.4 });
}
export function morir(p: Partida, z: Muerto, j: Jugador | null, tipo: number) {
	const i = p.muertos.indexOf(z);
	if (i < 0) return;
	p.muertos.splice(i, 1);
	const m = MUERTOS[z.clase], n = p.jugadores.length;
	avisar(p, 'muere', z.id, LISTA_CLASE[z.clase], z.x, tipo, z.z, z.ix * m.peso, z.iz * m.peso);
	if (j) { j.bajas++; const s = tiene(j, 'sed'); if (s && dePie(j)) j.vida = Math.min(j.vidaMax, j.vida + 2 * s); }
	if (j && conRama(j, 'k8') && j.bajas % 10 === 0) p.ollas.push({ id: p.sigue++, x: z.x, z: z.z, t: OLLA.dura });
	if (j && dePie(j) && j.sazon > 0 && p.jugadores.some((q) => conRama(q, 'k3'))) j.vida = Math.min(j.vidaMax, j.vida + 3);
	const doble = (oleadaDe(p).sena === 'cosecha' ? 2 : 1) * (z.red > 0 && p.jugadores.some((q) => conRama(q, 'p7')) ? 2 : 1); for (const q of p.jugadores) q.clavos += Math.round(m.paga * doble * (n > 1 ? 0.75 : 1) * (1 + 0.3 * tiene(q, 'ahorro'))) + (q === j ? tiene(q, 'propina') : 0);
	if (p.azar.n() < OLLA.sale * (p.jugadores.some((q) => conRama(q, 'c7')) ? 2 : 1) && !esJefe(z.clase) && p.ollas.length < 3) p.ollas.push({ id: p.sigue++, x: z.x, z: z.z, t: OLLA.dura });
	// Cuando cae Don Pala, los demás vuelven a su sitio.
	if (esJefe(z.clase)) { p.cola = []; p.avisos = []; for (const q of [...p.muertos]) { q.vida = 0; morir(p, q, null, 2); } }
}
const LISTA_CLASE: Record<ClaseMuerto, number> = { tieso: 0, apurao: 1, soplon: 2, lapidao: 3, pala: 4, capitan: 5, matojo: 6, toldero: 7, tuli: 8, globero: 9, tamborero: 10, diablico: 11 };

export function lastimar(p: Partida, j: Jugador, dano: number, x: number, z: number, empuja = 0) {
	if (!dePie(j) || j.limpio > 0 || j.dolor > 0) return;
	dano *= rigor(p) * 0.86 ** tiene(j, 'coraza') * 0.88 ** tiene(j, 'casco') * (j.vida < j.vidaMax * 0.5 ? 0.85 ** tiene(j, 'terco') : 1) * (j.escudo > 0 ? SIRENA.duele - (conRama(j, 'b1') ? 0.25 : 0) : 1) * (conRama(j, 'h4') ? 0.85 : 1) * (j.firme > 0 ? 0.5 : 1) * (conRama(j, 'p8') && p.muertos.some((q) => q.red > 0 && Math.hypot(q.x - j.x, q.z - j.z) < 6) ? 0.7 : 1);
	j.vida -= dano; j.dolor = 16;
	const dx = j.x - x, dz = j.z - z, d = Math.hypot(dx, dz) || 1;
	if (empuja) { j.ix += (dx / d) * empuja; j.iz += (dz / d) * empuja; }
	avisar(p, 'duele', j.id, Math.round(dano), x, 0, z);
	if (j.vida > 0 && j.vida < j.vidaMax * 0.35 && j.terca <= 0 && conRama(j, 'h5')) { j.terca = 1200; j.limpio = 40; avisar(p, 'terca', j.id, 0, j.x, 0, j.z, 5); golpear(p, j, j.x, j.z, 5, 24, 13, 60, 2); }
	if (j.vida > 0) return;
	j.vida = 0; j.derribo = TUMBADO.aguanta; j.ayuda = 0; j.accion = 0; j.recarga = 0; j.esquive = 0;
	avisar(p, 'tumba', j.id, 0, j.x, 0, j.z);
	for (const q of p.jugadores) if (q !== j && dePie(q) && conRama(q, 'b3')) q.e2 = 0;
}
function tumbados(p: Partida) {
	for (const j of p.jugadores) {
		if (j.derribo <= 0 || j.fuera) continue;
		const o = p.jugadores.find((q) => q !== j && dePie(q) && Math.hypot(q.x - j.x, q.z - j.z) < TUMBADO.cerca * (conRama(q, 'c2') ? 1.8 : 1)), nadie = !p.jugadores.some((q) => q !== j && dePie(q));
		// Dentro de un Corro se levanta de una vez, sin gastar la vela.
		const corro = p.nubes.some((n) => n.clase === 5 && Math.hypot(n.x - j.x, n.z - j.z) < n.r + 0.3);
		if (corro) j.ayuda = 1;
		else if (o) j.ayuda += (conRama(o, 'c2') ? 2 : 1) / TUMBADO.levanta;
		// La vela: solo se gasta si no hay quien te levante.
		else if ((nadie || j.velas > 1) && j.velas > 0) j.ayuda += 1 / TUMBADO.vela;
		else { j.ayuda = Math.max(0, j.ayuda - 0.004); if (--j.derribo <= 0) { j.fuera = true; j.derribo = 0; } }
		if (j.ayuda < 1) continue;
		if (!o && !corro) { j.velas--; golpear(p, j, j.x, j.z, 5.5, 30, 14, 80, 2); }
		Object.assign(j, { derribo: 0, ayuda: 0, vida: Math.round(j.vidaMax * (o && conRama(o, 'b2') ? 1 : TUMBADO.vida)), limpio: 90, balas: cargador(j) });
		avisar(p, 'levanta', j.id, o || corro ? 0 : 1, j.x, 0, j.z);
	}
}

// ── Lo que se construye ───────────────────────────────────────────────────────────────────────────
/** Las que ocupan un solo cuadro. */
export const chica = (c: ClaseObra) => c === 'torreta' || c === 'barril' || c === 'reflector' || c === 'puchero';
/** Las que van en el piso y no estorban. */
export const plana = (c: ClaseObra) => c === 'abrojos' || c === 'trampa';
/** La acomoda en la cuadrícula. */
export function cuadrar(c: ClaseObra, x: number, z: number, g: number): [number, number] {
	const medio = (v: number) => Math.floor(v) + 0.5, entero = (v: number) => Math.round(v);
	return chica(c) ? [medio(x), medio(z)] : plana(c) ? [entero(x), entero(z)] : g ? [medio(x), entero(z)] : [entero(x), medio(z)];
}
export function celdasDe(c: ClaseObra, x: number, z: number, g: number): number[] {
	return chica(c) ? [celda(x, z)] : plana(c) ? [celda(x - 0.5, z - 0.5), celda(x + 0.5, z - 0.5), celda(x - 0.5, z + 0.5), celda(x + 0.5, z + 0.5)] : g ? [celda(x, z - 0.5), celda(x, z + 0.5)] : [celda(x - 0.5, z), celda(x + 0.5, z)];
}
/** Por qué no se puede poner, o vacío si sí. */
export function noPone(p: Partida, j: Jugador, c: ClaseObra, x: number, z: number, g: number): string {
	const L = p.mundo.datos.lado - 0.4;
	if (j.clavos < precio(j, c)) return 'Te faltan clavos';
	if (p.obras.filter((o) => o.clase === c).length >= topeObra(p, c)) return 'Ya no caben más';
	if (Math.abs(x) > L || Math.abs(z) > L || Math.hypot(x - j.x, z - j.z) > 5.5) return 'Ahí no';
	const l = celdasDe(c, x, z, g);
	if (l.some((q) => p.mundo.tapada[q]) || p.obras.some((o) => celdasDe(o.clase, o.x, o.z, o.g).some((q) => l.includes(q)))) return 'Ahí no cabe';
	if (!plana(c) && p.muertos.some((q) => Math.abs(q.x - x) < 1.3 && Math.abs(q.z - z) < 1.3)) return 'Hay alguien ahí';
	return '';
}
export function poner(p: Partida, j: Jugador, c: ClaseObra, x: number, z: number, g: number): boolean {
	g = g ? 1 : 0; [x, z] = cuadrar(c, x, z, g);
	if (noPone(p, j, c, x, z, g)) { avisar(p, 'nope', j.id); return false; }
	j.clavos -= precio(j, c);
	const v = Math.round(OBRAS[c].vida * (1 + 0.4 * tiene(j, 'carpinteria')) * (c === 'barricada' && j.oficio === 'herrera' ? 1.25 : 1) * (c === 'barricada' && conRama(j, 'h7') ? 1.5 : 1));
	p.obras.push({ id: p.sigue++, clase: c, x, z, g, vida: v, vidaMax: v, de: j.id, enfria: 20, giro: j.giro, carga: 0, pua: tiene(j, 'pua') + (conRama(j, 'h8') ? 1 : 0), rapida: 1 + 0.35 * tiene(j, 'aceite') });
	p.sucio = true;
	avisar(p, 'pone', p.sigue - 1, LISTA_OBRAS.indexOf(c), x, 0, z);
	return true;
}
function taparObras(p: Partida) { p.tapa.fill(0); for (const o of p.obras) if (!plana(o.clase)) for (const c of celdasDe(o.clase, o.x, o.z, o.g)) p.tapa[c] = 1; }
export function danarObra(p: Partida, o: Obra, dano: number, j: Jugador | null = null) {
	o.vida -= dano; avisar(p, 'golpeobra', o.id, 0, o.x, 0.7, o.z);
	if (o.vida > 0) return;
	p.obras = p.obras.filter((q) => q !== o); p.sucio = true;
	avisar(p, 'rota', o.id, TODAS_OBRAS.indexOf(o.clase), o.x, 0, o.z);
	if (o.clase !== 'barril') return;
	// Se lleva a los que tenga cerca, prende el piso y enciende a los otros barriles.
	const de = j ?? p.jugadores[0], r = BARRIL.radio; avisar(p, 'revienta', de?.id ?? 0, 3, o.x, 0.6, o.z, r);
	for (const z of p.muertos) if (Math.hypot(z.x - o.x, z.z - o.z) < r) { z.quema = Math.max(z.quema, BARRIL.quema); z.mal = de?.id ?? 0; }
	if (de) dejar(p, 2, o.x, o.z, 2, 200, de, 0.8);
	golpear(p, j, o.x, o.z, r, BARRIL.dano, 12, 40, 2);
	for (const q of p.jugadores) if (Math.hypot(q.x - o.x, q.z - o.z) < 2.4) lastimar(p, q, BARRIL.duele, o.x, o.z, 8);
}
function obras(p: Partida) {
	for (const o of [...p.obras]) {
		if (o.carga > 0) o.carga--;
		if (o.enfria > 0) o.enfria--;
		if (o.clase === 'abrojos') {
			if (o.enfria > 0) { for (const z of p.muertos) if (Math.abs(z.x - o.x) < 1.15 && Math.abs(z.z - o.z) < 1.15) z.lento = 6; continue; }
			const j = p.jugadores.find((q) => q.id === o.de) ?? null;
			let n = 0;
			for (const z of [...p.muertos]) if (Math.abs(z.x - o.x) < 1.15 && Math.abs(z.z - o.z) < 1.15) { n++; z.lento = 30; herir(p, z, ABROJOS.dano * (j ? fuerza(j) : 1), j, { ix: 0, iz: 0, aturde: 0, congela: 0, tipo: 8, y: 0.3 }); }
			if (n) { o.enfria = ABROJOS.cada; o.vida -= n; if (o.vida <= 0) { p.obras = p.obras.filter((q) => q !== o); avisar(p, 'rota', o.id, 1, o.x, 0, o.z); } }
		} else if (o.clase === 'puchero') {
			if ((p.t + o.id) % PUCHERO.cada) continue; const de = p.jugadores.find((q) => q.id === o.de) ?? null; let n = 0;
			for (const q of p.jugadores) if (dePie(q) && q.vida < q.vidaMax && Math.hypot(q.x - o.x, q.z - o.z) < PUCHERO.radio) { n++; curar(p, q, PUCHERO.cura, de, (p.t + o.id) % 60 !== 0); }
			if (n) { o.vida -= n * PUCHERO.gasta; if (o.vida <= 0) { p.obras = p.obras.filter((q) => q !== o); p.sucio = true; avisar(p, 'rota', o.id, TODAS_OBRAS.indexOf(o.clase), o.x, 0, o.z); } }
		} else if (o.clase === 'trampa') {
			const de = p.jugadores.find((q) => q.id === o.de) ?? p.jugadores[0]; if (o.enfria > 0 || !de) continue;
			const l = p.muertos.filter((z) => z.sale <= 0 && z.red <= 0 && Math.hypot(z.x - o.x, z.z - o.z) < TRAMPA.radio); if (!l.some((z) => Math.abs(z.x - o.x) < 0.95 && Math.abs(z.z - o.z) < 0.95)) continue;
			avisar(p, 'red', de.id, 0, o.x, 0, o.z, TRAMPA.radio); for (const z of l) { llevar(z, o.x, o.z, 0.6); amarrar(p, z, TRAMPA.amarra, de); }
			o.enfria = TRAMPA.vuelve; o.vida -= 10; if (o.vida <= 0) { p.obras = p.obras.filter((q) => q !== o); avisar(p, 'rota', o.id, TODAS_OBRAS.indexOf(o.clase), o.x, 0, o.z); }
		} else if (o.clase === 'reflector') {
			if ((p.t + o.id) % 6) continue; const fx = -Math.sin(o.giro), fz = -Math.cos(o.giro);
			for (const z of p.muertos) { const dx = z.x - o.x, dz = z.z - o.z, d = Math.hypot(dx, dz) || 1; if (d < REFLECTOR.largo && (d < 1.4 || (dx * fx + dz * fz) / d > Math.cos(REFLECTOR.arco)) && p.mundo.rayo(o.x, 1.5, o.z, dx / d, 0, dz / d, d).caja === null) z.alumbra = 12; }
		} else if (o.clase === 'torreta') {
			const j = p.jugadores.find((q) => q.id === o.de) ?? null;
			let m: Muerto | null = null, d: number = TORRETA.alcance * (j && conRama(j, 'e7') ? 1.3 : 1);
			for (const z of p.muertos) { const l = Math.hypot(z.x - o.x, z.z - o.z); if (l < d && z.sale <= 20 && p.mundo.ve(o.x, o.z, z.x, z.z, 1.1)) { d = l; m = z; } }
			if (!m) { o.giro += 0.004; continue; }
			const meta = Math.atan2(-(m.x - o.x), -(m.z - o.z)), dg = Math.atan2(Math.sin(meta - o.giro), Math.cos(meta - o.giro));
			o.giro += Math.max(-TORRETA.gira, Math.min(TORRETA.gira, dg));
			if (o.enfria > 0 || Math.abs(dg) > 0.2) continue;
			const elec = j?.oficio === 'electricista'; o.tiros = (o.tiros ?? 0) + 1;
			o.enfria = Math.round(TORRETA.cada / o.rapida / (o.carga > 0 ? 2.2 : 1));
			const l = d || 1, dx = (m.x - o.x) / l, dz = (m.z - o.z) / l;
			herir(p, m, TORRETA.dano * (elec ? 1.3 : 1) * (j ? 1 + 0.1 * tiene(j, 'filo') : 1), j, { ix: dx * 0.8, iz: dz * 0.8, aturde: 2, congela: 0, tipo: 7, dx, dz });
			avisar(p, 'torreta', o.id, o.carga > 0 ? 1 : 0, m.x, MUERTOS[m.clase].alto * 0.6, m.z);
			if (j && conRama(j, 'e9') && o.tiros % 12 === 0) saltar(p, j, m, 4, 20, 20, o.x, o.z);
		}
	}
}
function vuelos(p: Partida) {
	for (const v of [...p.vuelos]) {
		v.vive--; v.x += v.vx * DT; v.y += v.vy * DT; v.z += v.vz * DT;
		let fin = v.vive <= 0;
		if (v.clase === 1) {
			v.vy -= 16 * DT;
			if (v.y <= 0.1) { fin = true; avisar(p, 'cae', 0, 0, v.x, 0, v.z, 1.9); for (const j of p.jugadores) if (Math.hypot(j.x - v.x, j.z - v.z) < 1.9) lastimar(p, j, v.dano, v.x, v.z, 7); for (const o of [...p.obras]) if (Math.hypot(o.x - v.x, o.z - v.z) < 1.9) danarObra(p, o, 60); }
		} else if (v.clase === 2 || v.clase === 3) fin = volarFrasco(p, v);
		else if (v.clase === 4) fin = correrOla(p, v);
		else if (v.clase === 5) fin = correrFilo(p, v);
		else {
			const j = p.jugadores.find((q) => q.id === v.de) ?? null, z = p.muertos.find((q) => !v.ya.includes(q.id) && q.sale <= 20 && Math.hypot(q.x - v.x, q.z - v.z) < MUERTOS[q.clase].radio + 0.45);
			if (z) {
				v.ya.push(z.id);
				const l = Math.hypot(v.vx, v.vz) || 1;
				herir(p, z, v.dano, j, { ix: (v.vx / l) * 5, iz: (v.vz / l) * 5, aturde: HERRADURA.aturde, congela: 5, tipo: 6 });
				if (j && conRama(j, 'h2')) { z.quema = 150; z.mal = j.id; }
				let d = HERRADURA.salto, s: Muerto | undefined;
				if (v.rebota-- > 0) for (const o of p.muertos) { const q = Math.hypot(o.x - v.x, o.z - v.z); if (q < d && !v.ya.includes(o.id) && o.sale <= 20) { d = q; s = o; } }
				if (s) { v.vx = ((s.x - v.x) / (d || 1)) * HERRADURA.v; v.vz = ((s.z - v.z) / (d || 1)) * HERRADURA.v; v.vive = 40; } else fin = true;
			} else if (p.mundo.rayo(v.x, v.y, v.z, v.vx / HERRADURA.v, 0, v.vz / HERRADURA.v, 0.35).caja) { fin = true; avisar(p, 'clan', 0, 0, v.x, v.y, v.z); }
		}
		if (fin) p.vuelos = p.vuelos.filter((q) => q !== v);
	}
}
function ollas(p: Partida) {
	for (const o of [...p.ollas]) {
		o.t--;
		const j = p.jugadores.find((q) => dePie(q) && q.vida < q.vidaMax && Math.hypot(q.x - o.x, q.z - o.z) < OLLA.cerca);
		if (j) { if (p.jugadores.some((q) => conRama(q, 'c8'))) { for (const q of p.jugadores) curar(p, q, OLLA.cura * (1 + 0.5 * tiene(j, 'cuchara')), null, q === j); } else j.vida = Math.min(j.vidaMax, j.vida + OLLA.cura * (1 + 0.5 * tiene(j, 'cuchara'))); avisar(p, 'olla', j.id, 0, o.x, 0, o.z); }
		if (j || o.t <= 0) p.ollas = p.ollas.filter((q) => q !== o);
	}
}
function avisos(p: Partida) { for (const a of p.avisos) a.t--; p.avisos = p.avisos.filter((a) => a.t > -8); }
