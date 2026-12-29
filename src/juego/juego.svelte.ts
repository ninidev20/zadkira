// Junta todo: lee los controles, avanza la partida, mueve la cámara, dibuja, suena y le cuenta a la interfaz.
import { empezoPartida } from './latido';
import { huesosNuevos, enArma, enHueso, posarMuerto, posarPersona } from '../motor/animar';
import { altar, ancla, escudo, farolito, frasco, H, herradura, malla, matojo, MOLDES, muerto, ola, pala, plato, paletaMuerto, persona, piedra, vecino } from '../motor/figuras';
import { obra as moldeObra } from '../motor/obras';
import { escala, giroXYZ, hacia, mezclar, topar } from '../motor/mates';
import { HUESOS, Pintor, Quads, type Escena, type Figura, type Finura, type Luz, type Malla } from '../motor/pintor';
import { DIBUJO } from '../motor/pixeles';
import { vestirPlaza, type Vestido } from '../motor/plaza';
import { vestirCafetal } from '../motor/cafetal';
import { MAR, vestirPuerto } from '../motor/puerto';
import { vestirFeria } from '../motor/feria';
import { espalda, paletaDe } from '../motor/ropa';
import { LISTA_ESPALDAS, type ClaveEspalda, type Ropa } from '../nucleo/ropa';
import { LISTA_ARMAS, type ClaveArma, type Equipo } from '../nucleo/armas';
import { Bot, completar, equipoBot, MANOS, nombreBot } from '../nucleo/bot';
import { CUERPO, ESQUIVE, GLOBOS, PREPARA, PUCHERO, REFLECTOR, TOLDO, LISTA_MUERTOS, OBRAS_DE, GARFIO, BOBINA, HIDRANTE, MARTINETE, MUNECO, PANAL, TANQUE, TORRETA, RECOGE, INCENSARIO, CATRE, LISTA_OFICIOS, OFICIOS, MUERTOS, OBRAS, TODAS_OBRAS, esJefe, TICS, TUMBADO, GENEROS, generoDe, nombreDe, type ClaseMuerto, type ClaseObra, type Genero, type Oficio } from '../nucleo/datos';
import { mejora, type ClaveMejora } from '../nucleo/mejoras';
import { MAPAS, Mundo, type ClaveMapa, type DatosMapa } from '../nucleo/mundo';
import { SENAS, type ClaveModo, type Dureza, type Reglas } from '../nucleo/modos';
import { carga, enProcesion } from '../nucleo/procesion';
import { cerca, fechaDe, nocheDelDia, type ClaveLogro } from '../nucleo/logros';
import { llevaDe, tocaFinal, anotar, cerrarNoche, equipoDe, marcaDe, nivelClase, paga, progresoLleno, progresoNuevo, vestirse, type Marca, type Progreso } from '../nucleo/progreso';
import { armaDe, avanzar, cargador, cargas, crearPartida, dePie, enAbanico, espera2, espera3, golpesDe, jefeDeOleada, meter, oleadaDe, puertasDe, quedan, QUIETO, recarga, tocados, total, type Entrada, type Evento, type Jugador, type Nube, type Obra, type Partida } from '../nucleo/partida';
import { cuadrar, cuantasTiene, estalla, miraObra, noPone, plana, precio, topeObra } from '../nucleo/obras';
import { aRitmo, sacarMuerto, type Muerto } from '../nucleo/muertos';
import { JUEGOS, LISTA_JUEGOS } from '../nucleo/juegos';
import { SALTO } from '../nucleo/jefe';
import { codigoNuevo, esCodigo, SENAS_RAPIDAS, type DeAlla } from '../red/cable';
import { Linea } from '../red/linea';
import { type Ajustes, guardarAjustes, guardarProgreso, leerAjustes, leerCopia, leerProgreso, sacarCopia } from './ajustes';
import { Anota } from './anota';
import { t } from '../idioma/idioma';
import { CASA, CUENTA, DEMO, ENTRAR, enSitio, type Noticia, preguntar, recordar, sincronizar, subir } from './tienda';
import { apretarEnfoque, colores, moverEnfoque, otraPestana, unaMano, volver } from './comodo';
import { nuevoCadaver, pasoCadaver, type Cadaver } from './cadaveres';
import { Controles, type Aparato, type Pedido } from './controles';
import { COLOR, Efectos, marcar, plano, sprite, uv } from './efectos';
import { Marcha, type HudMarcha, type Mallas } from './marcha';
import { juntas, NADA, PARA, PASOS, SIN_PRISA, toca, type Hecho } from './guia';
import { desempacar, empacar, guardarNoche, leerNoche, type Guardada } from './noche';
import { cambiarTecla, letraDe, nombreTecla, teclaDe, type Accion } from './teclas';
import { LLAVE } from '../nombre';
import { queToca, type ClaveJefe } from './musica';
import { COLORES, Ruedo, type HudJuego } from './ruedo';
import { ambientar, despertar, dormir, oir, ponerVolumen, sonar, tocar } from './sonido';

export type Pantalla = 'menu' | 'sala' | 'jugando' | 'pausa' | 'fin';
export interface Hud {
	arma: ClaveArma; tiro: boolean;
	vida: number; vidaMax: number; tumbado: number; ayuda: number; velas: number;
	farol: number; oleada: number; de: number; fase: Partida['fase']; reloj: number; quedan: number; puertas: { nombre: string; ang: number }[];
	clavos: number; balas: number; cargador: number; recarga: number; e2: number; e3: number; cargas: number; tope: number;
	ofrece: { k: ClaveMejora; nombre: string; que: string; tiene: number; max: number }[]; mias: { nombre: string; n: number }[];
	obra: number; obras: { clase: Exclude<ClaseObra, 'barril'> | 'recoger'; nombre: string; precio: number; hay: number; tope: number; no: boolean }[]; noObra: string;
	jefe: { nombre: string; vida: number; rendido: boolean } | null; peligros: number[]; mira: boolean; listo: boolean; consejo: string; /** Por cuál paso de la guía va, o -1. */ paso: number; pasos: number; sinPrisa: boolean; soplan: boolean;
	gente: { nombre: string; oficio: Oficio; vida: number; caido: boolean; bot: boolean; /** Lo que acaba de decir. */ sena: string }[]; /** Hacia dónde está quien llama. */ llaman: number[]; /** Solo en Procesión. */ marcha: HudMarcha | null; /** Solo en la Feria, con uno al lado. */ juego: HudJuego | null;
}
export interface Final { gana: boolean; oleada: number; bajas: number; tiempo: number; porque: 'farol' | 'gente' | 'sueno' | ''; de: number; donde: string; como: Reglas; mejor: boolean; /** Lo que te llevas de esta noche. */ hierro: number; xp: number; nivel: number; subio: boolean; logros: ClaveLogro[]; /** El que falta más poco. */ cerca: { k: ClaveLogro; va: number; pide: number } | null; /** Acaba de completar los cuatro mapas. */ final: boolean; /** Era la noche del día. */ dia: boolean; gente: { nombre: string; clase: string; bajas: number; yo: boolean }[] }
interface Actor { x: number; z: number; giro: number; mira: number; fase: number; corre: number; dx: number; dz: number; b: Float32Array; arma: Float32Array; duele: number; golpe: number; tras: number; tiro: number; visto: number; tumba: number; atacando: number; paso: number }
export const FINURAS: Record<'minima' | 'baja' | 'media' | 'alta', Finura & { dpr: number; chispas: number }> = { minima: { luces: 4, sombras: 0, dpr: 0.55, chispas: 0.3 }, baja: { luces: 4, sombras: 0, dpr: 0.85, chispas: 0.5 }, media: { luces: 8, sombras: 1024, dpr: 1.3, chispas: 0.8 }, alta: { luces: 8, sombras: 2048, dpr: 2, chispas: 1 } };
const VACIO: Hud = { arma: 'mazo', tiro: false, vida: 1, vidaMax: 1, tumbado: 0, ayuda: 0, velas: 1, farol: 1, oleada: 1, de: 8, fase: 'prepara', reloj: 0, quedan: 0, puertas: [], clavos: 0, balas: 0, cargador: 1, recarga: 0, e2: 0, e3: 0, cargas: 2, tope: 2, ofrece: [], mias: [], obra: 0, obras: [], noObra: '', jefe: null, peligros: [], mira: false, listo: false, consejo: '', paso: -1, pasos: PASOS.length, sinPrisa: false, soplan: false, gente: [], llaman: [], marcha: null, juego: null };

export class Juego {
	pantalla = $state<Pantalla>('menu');
	hud = $state.raw<Hud>(VACIO);
	fin = $state.raw<Final | null>(null);
	ajustes = $state(leerAjustes());
	aparato = $state<Aparato>('teclado');
	/** Lo que se queda contigo entre noches, y uno aparte con todo abierto para probar. */
	progreso = $state<Progreso>(leerProgreso()); private lleno = $state<Progreso>(progresoLleno()); taller = $state(false);
	/** Lo que dice la cuenta: si el juego se vende y si esta persona ya lo tiene. */
	private noticia = $state<Noticia>(recordar()); /** Se está mostrando lo que trae el juego completo. */ ofrece = $state(false);
	get tienda() { return this.noticia.tienda; }
	get cuenta() { return this.noticia.cuenta; }
	/** Si el sitio tiene cuentas, aunque aquí nadie haya entrado. */
	get hayCuenta() { return this.noticia.hay; }
	/** Si se abrió en ninidev20.dev, de donde se puede salir a los demás juegos. */
	readonly sitio = enSitio();
	/** Cómo se va a la cuenta: desde el menú en la misma pestaña, y a media noche en otra, para no perderla. */
	get puerta() { return this.pantalla === 'menu' ? { href: ENTRAR } : { href: CUENTA, target: '_blank', rel: 'noopener' }; }
	get demo() { return !!this.noticia.tienda && !this.noticia.cuenta?.comprado; }
	/** Si algo se puede escoger. En la sala de alguien que lo compró se juega con todo lo de esa sala. */
	abierto(q: { mapa?: ClaveMapa; oficio?: Oficio; modo?: ClaveModo; dureza?: Dureza }) { return !this.demo || ((!q.mapa || DEMO.mapas.includes(q.mapa)) && (!q.oficio || DEMO.oficios.includes(q.oficio)) && (!q.modo || DEMO.modos.includes(q.modo)) && (!q.dureza || DEMO.durezas.includes(q.dureza))); }
	private async enterarse() {
		const n = await preguntar(); if (!n) return; const era = this.demo, entra = n.cuenta && !this.noticia.cuenta; this.noticia = n; if (era && !this.demo) this.ofrece = false; if (this.quieta) this.acomodarDemo();
		if (n.cuenta && (entra || !this.junto)) { this.junto = true; this.recibir(await sincronizar($state.snapshot(this.progreso) as Progreso)); }
	}
	private junto = false; private sube = 0;
	private recibir(p: Progreso | null) { if (p) { this.progreso = p; this.vestir(); } }
	/** Lo ganado sube a la cuenta un rato después del último cambio, para no mandar uno por toque. */
	private guardarLejos() { if (!this.cuenta || !this.junto) return; clearTimeout(this.sube); this.sube = window.setTimeout(() => void this.subeYa(), 4000); }
	/** Lo que esté por subir se manda de una vez: quien se va no espera los cuatro segundos. */
	private async subeYa() { if (!this.sube) return; clearTimeout(this.sube); this.sube = 0; this.recibir(await subir($state.snapshot(this.progreso) as Progreso)); }
	/** Lo escogido antes que no va en la demo vuelve a lo que sí. */
	private acomodarDemo() { if (!this.demo || this.linea) return; const a = this.ajustes; if (!this.abierto({ oficio: a.oficio })) a.oficio = DEMO.oficios[0]; this.elegir({ mapa: this.abierto({ mapa: a.mapa }) ? a.mapa : 'plaza', modo: this.abierto({ modo: a.modo }) ? a.modo : 'noche', dureza: this.abierto({ dureza: a.dureza }) ? a.dureza : 'normal' }); }
	get mio(): Progreso { return this.ajustes.prueba ? this.lleno : this.progreso; }
	equipo(o: Oficio = this.ajustes.oficio): Equipo { return equipoDe($state.snapshot(this.mio) as Progreso, o); }
	/** La noche que quedó a medias, si hay. */
	guardada = $state.raw<Guardada | null>(leerNoche());
	/** Letrero grande que sale y se va. */
	letrero = $state.raw<{ t: string; s: string; n: number }>({ t: '', s: '', n: 0 });
	falla = $state('');
	/** Rojo de la orilla cuando te pegan. */
	dolor = $state(0);
	listo = $state(false);

	// ── En línea ──
	/** Dónde está el servidor; vacío si sigue apagado. */
	servidor = '';
	sala = $state.raw<(DeAlla & { q: 'sala' }) | null>(null);
	/** Lo que pasa con la conexión, si hay algo que contar. */
	red = $state('');
	enLinea = $state(false);
	private linea: Linea | null = null;

	p!: Partida; yo!: Jugador; controles!: Controles;
	mundo = new Mundo(MAPAS.plaza());
	private bots: Bot[] = [];
	private pintor!: Pintor; private lienzo!: HTMLCanvasElement;
	private mallas = {} as { plaza: Malla; persona: Record<Oficio, Record<Genero, Malla>>; espalda: Record<ClaveEspalda, Malla>; arma: Record<ClaveArma, Malla>; frasco: Malla; malla: Malla; ola: Malla; plato: Malla; muerto: Record<ClaseMuerto, Malla>; pala: Malla; ancla: Malla; mata: Malla; escudo: Malla; obra: Malla[]; herradura: Malla; piedra: Malla } & Mallas;
	private faroles: { x: number; y: number; z: number }[] = [];
	readonly efectos = new Efectos(); private marcha = new Marcha(); private anota = new Anota(); private ruedo = new Ruedo(); private carga = false;
	private actores = new Map<number, Actor>(); private antes = new Map<number, { x: number; z: number }>();
	private cuerpos: Cadaver[] = []; private sueltas: Float32Array[] = [];
	private piso = new Quads(2600); private chispas = new Quads(3800);
	private reloj = 0; private debe = 0; private t = 0; private cuadro = 0;
	private cam = { x: 0, y: 2.4, z: 10, giro: 0, alza: -0.1, ladeo: 0, fov: 1.05 }; private susto = 0; private patada = 0; private lejos = 4.6;
	private pedido: Pedido | null = null; private puntoY = 0; private apuntado: Muerto | null = null; private tarda = 0;
	/** Obra que está por poner: 0 ninguna. */
	private construye = 0; private volteo = 0; private plano = { x: 0, z: 0, g: 0, no: '' }; /** La obra que se levantaría y los clavos que devuelve. */ private recoge = 0; private devuelve = 0; private mazos = new Map<number, number>(); private repite = 0;
	private elige = -1; private quiereListo = false;
	private alba = 0; private llama = 1; private sonado = new Map<string, number>(); private aviso = 0; private sopla = 0;
	private anduvo = 0; private puso = 0; private pego = 0;
	private medida = { n: 0, suma: 0, nivel: 'alta' as 'minima' | 'baja' | 'media' | 'alta' };
	/** Para medir y contar: milisegundos hasta poder jugar. */
	arranque = 0;

	// ── Montar ────────────────────────────────────────────────────────────────────────────────────
	montar(lienzo: HTMLCanvasElement) {
		this.lienzo = lienzo;
		try { this.armar(); } catch (e) { this.falla = 'Este navegador no pudo abrir los gráficos 3D. Prueba con otro, o actualiza el que tienes.'; console.error(e); return () => {}; }
		lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.perdido = true; });
		lienzo.addEventListener('webglcontextrestored', () => { this.perdido = false; try { this.armar(); } catch (e) { console.error(e); } });
		this.controles = new Controles(lienzo, () => this.ajustes, { pausa: () => this.pausar(), aparato: (a) => { this.aparato = a; }, tecla: (e) => this.aprenderLetra(e) });
		// Chrome cuenta de una vez qué dice cada tecla; en los demás se aprende al apretarla.
		const teclado = (navigator as Navigator & { keyboard?: { getLayoutMap?(): Promise<Iterable<[string, string]>> } }).keyboard; try { teclado?.getLayoutMap?.().then((m) => { for (const [code, key] of m) this.aprenderLetra({ code, key }); }, () => {}); } catch { /* se aprende al apretar */ }
		if (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches) this.controles.usa('tactil');
		void this.enterarse();
		const oculto = () => { if (!document.hidden) { /* Quien fue a comprar o a entrar a su cuenta vuelve por aquí. */ if (this.demo || this.cuenta || this.pantalla === 'menu') void this.enterarse(); } else { this.pausar(); if (this.p.fase === 'prepara') this.dejarGuardada(); void this.subeYa(); } };
		document.addEventListener('visibilitychange', oculto);
		ponerVolumen(this.ajustes.sonido, this.ajustes.musica, this.ajustes.ambiente); colores(this.ajustes.claros);
		// Mientras no haya servidor, esto va vacío y el menú lo dice. En la máquina de uno se puede apuntar al local.
		const lugar = document.querySelector('meta[name="zadkira:servidor"]')?.getAttribute('content') ?? '', local = location.hash.match(/^#local-(\d{2,5})(?:-sala-(\w+))?$/);
		this.servidor = local && /^(localhost|127\.0\.0\.1|juego\.prueba)$/.test(location.hostname) ? `http://localhost:${local[1]}` : lugar && new URL(lugar, location.href).href;
		this.vitrina(); this.acomodarDemo();
		const invita = location.hash.match(/^#sala-(\w+)$/)?.[1] ?? local?.[2]; if (invita && this.servidor && esCodigo(invita)) void this.entrar(invita);
		let viva = true; const gira = (t: number) => { if (!viva) return; requestAnimationFrame(gira); this.vuelta(t); };
		requestAnimationFrame(gira);
		this.listo = true; this.arranque = performance.now();
		return () => { viva = false; document.removeEventListener('visibilitychange', oculto); this.controles.cerrar(); };
	}
	private perdido = false;
	// ── Salas ─────────────────────────────────────────────────────────────────────────────────────
	/** Entra a una sala: con código, a la de los amigos; sin código, hace una; `gente` busca la fila. */
	async entrar(a: string, veces = 0) {
		// En la demo también se juega con amigos y con gente, con lo que trae la demo. En la sala de quien tiene el juego completo se juega lo que esa persona escoja.
		this.acomodarDemo(); if (!this.abierto({ oficio: this.ajustes.oficio })) this.ajustes.oficio = DEMO.oficios[0];
		despertar(); this.guardar(); this.red = 'Conectando'; this.sala = null; this.pantalla = 'sala';
		try {
			const codigo = a === 'gente' ? ((await (await fetch(`${this.servidor}/fila`, { method: 'POST' })).json()) as { sala: string }).sala : esCodigo(a) ? a : codigoNuevo();
			let llave = ''; try { llave = sessionStorage.getItem(LLAVE + ':llave') ?? ''; if (!llave) sessionStorage.setItem(LLAVE + ':llave', (llave = codigoNuevo() + codigoNuevo() + codigoNuevo())); } catch { llave = codigoNuevo() + codigoNuevo() + codigoNuevo(); }
			this.linea?.cerrar(); if (this.pantalla !== 'sala') return;
			this.linea = new Linea(`${this.servidor.replace(/^http/, 'ws')}/sala/${codigo}`, { nombre: this.ajustes.nombre, oficio: this.ajustes.oficio, equipo: this.equipo(), llave }, {
				sala: (m) => { this.red = ''; this.sala = m; if (m.estado === 'espera' && this.pantalla === 'sala' && this.mundo.datos.id !== m.mapa) { this.ajustes.mapa = m.mapa; this.vitrina(); } if (m.estado === 'espera' && this.pantalla === 'fin' && !this.fin) this.pantalla = 'sala'; },
				empieza: (m) => this.empezarEnLinea(m),
				cambia: (m) => this.cambiar(m), sena: (de, n) => this.oirSena(de, n),
				no: (q) => { if (a === 'gente' && q !== 'vieja' && veces < 3) { void this.entrar(a, veces + 1); return; } this.red = q === 'llena' ? 'Esa sala ya tiene cuatro' : q === 'empezada' ? 'Esa partida ya empezó' : 'Hay una versión nueva: recarga la página'; },
				cae: (v) => { this.red = v ? 'Se cayó la conexión. Volviendo' : 'No se pudo volver a conectar'; }
			});
		} catch { this.red = 'No se pudo llegar al servidor'; }
	}
	/** Cada clase es de mujer o de hombre, y se llama así. */
	cuerpo(o: Oficio = this.ajustes.oficio) { return generoDe(o, this.mio.hoja.ropa[o]); }
	clase(o: Oficio = this.ajustes.oficio) { return nombreDe(o, this.mio.hoja.ropa[o]); }
	cambiarCuerpo(g: Genero) { vestirse(this.mio, this.ajustes.oficio, { cuerpo: g }); this.vestir(); }
	cambiarOficio(o: Oficio) { if (!this.abierto({ oficio: o })) { this.ofrece = true; return; } this.ajustes.oficio = o; this.guardar(); this.linea?.oficio(o, this.equipo(), this.ajustes.nombre); }
	/** Cambia tu nombre estando ya en la sala. */
	llamarse() { this.cambiarOficio(this.ajustes.oficio); }
	/** Algo cambió en el taller: se guarda, se ve en la vitrina y se le cuenta a la sala. */
	vestir() { if (!this.ajustes.prueba) { guardarProgreso($state.snapshot(this.progreso) as Progreso); this.guardarLejos(); } this.guardar(); if (this.quieta) for (const j of this.p.jugadores) j.equipo = this.equipo(j.oficio); this.linea?.oficio(this.ajustes.oficio, this.equipo(), this.ajustes.nombre); }
	/** Vuelve a empezar desde cero lo guardado. */
	borrarProgreso() { this.progreso = progresoNuevo(); this.vestir(); }
	/** Llegar a los demás no se pudo: se juega igual, con compañeros del juego. */
	conCompaneros() { this.salir(); this.ajustes.con = 'solo'; this.ajustes.companeros = 3; this.jugar(); }
	arrancarSala() { this.linea?.di({ q: 'empezar' }); }
	enlace() { return `${location.href.split('#')[0]}#sala-${this.sala?.codigo ?? ''}`; }
	/** Cómo se juega la próxima noche. */
	get reglas(): Reglas { return { modo: this.ajustes.modo, dureza: this.ajustes.dureza }; }
	/** La marca del mapa, el modo y la dificultad escogidos. */
	get marca(): Marca | undefined { return this.progreso.marcas[marcaDe(this.ajustes.mapa, this.reglas)]; }
	private empezarEnLinea(m: DeAlla & { q: 'empieza' }) {
		this.ponerMapa(m.mapa); const p = (this.p = crearPartida(this.mundo, m.semilla, m.reglas)); this.limpiar(); this.bots = [];
		for (const g of m.gente) { const j = meter(p, g.nombre, g.oficio, g.bot, g.equipo); j.id = g.id; if (g.id === m.yo) this.yo = j; }
		this.ajustes.oficio = this.yo.oficio; this.enLinea = true; this.entrarAPlaza(); this.anota.empieza(p, this.yo, '', m.va > 0);
		const l = m.gente.filter((g) => !g.bot && g.id !== m.yo).map((g) => g.nombre); if (m.va) this.avisarGrande('Llegaste a tiempo', `Van por ${m.reglas.modo === 'procesion' ? 'el altar' : 'la campanada'} ${m.va}`); else if (l.length) this.avisarGrande('Que no se apague el farol', `Con ${lista(l)}`);
	}
	/** Alguien tomó un puesto a mitad de la noche. */
	private cambiar(m: DeAlla & { q: 'cambia' }) {
		const p = this.p; if (!this.enLinea) return; p.jugadores = p.jugadores.filter((j) => j === this.yo || m.gente.some((g) => g.id === j.id));
		for (const g of m.gente) if (!p.jugadores.some((j) => j.id === g.id)) { const j = meter(p, g.nombre, g.oficio, g.bot, g.equipo); j.id = g.id; }
		const g = m.gente.find((q) => q.id === m.llega); if (g) { this.avisarGrande(`Llegó ${g.nombre}`, nombreDe(g.oficio, g.equipo.ropa)); this.suena('campanita', 0.6); }
	}
	/** Panel de señas abierto, y lo último que dijo cada quien. */
	senando = $state(false); private dichas = new Map<number, { n: number; hasta: number }>();
	abrirSenas() { if (!this.enLinea) return; this.senando = !this.senando; this.senaHasta = this.t + 4; if (this.senando) this.construye = 0; }
	private senaHasta = 0;
	hacerSena(n: number) { this.senando = false; if (this.linea && n >= 0 && n < SENAS_RAPIDAS.length) this.linea.di({ q: 'sena', n }); }
	private oirSena(de: number, n: number) {
		if (!SENAS_RAPIDAS[n]) return; this.dichas.set(de, { n, hasta: this.t + 3.5 }); const j = this.p.jugadores.find((q) => q.id === de); if (!j) return;
		if (j === this.yo) { sonar('boton', 0.5); this.efectos.onda(j.x, j.z, 1.6, COLOR.violeta, 0.5); return; } sonar(n === 1 ? 'campana' : 'campanita', n === 1 ? 0.5 : 0.7, { x: j.x, y: 1.6, z: j.z }, [1, 0.9, 1.2, 1.35][n]); this.efectos.onda(j.x, j.z, 2.2, n === 1 ? COLOR.rojo : COLOR.oro, 0.6);
	}
	private armar() {
		const o = { antialias: true, alpha: false, powerPreference: 'high-performance' as const, stencil: false };
		const gl = this.lienzo.getContext('webgl', o) as WebGLRenderingContext | null;
		if (!gl) throw new Error('Sin WebGL');
		this.pintor = new Pintor(gl);
		const p = this.pintor, m = this.mallas; this.vestido = ''; this.ponerMapa(this.mundo.datos.id);
		m.persona = Object.fromEntries(LISTA_OFICIOS.map((o) => [o, Object.fromEntries(GENEROS.map((g) => [g, p.malla(persona(o, g))]))])) as Record<Oficio, Record<Genero, Malla>>; m.espalda = Object.fromEntries(LISTA_ESPALDAS.map((k) => [k, p.malla(espalda(k))])) as Record<ClaveEspalda, Malla>; m.arma = Object.fromEntries(LISTA_ARMAS.map((k) => [k, p.malla(MOLDES[k]())])) as Record<ClaveArma, Malla>; m.frasco = p.malla(frasco()); m.malla = p.malla(malla()); m.plato = p.malla(plato()); m.ola = p.malla(ola());
		m.muerto = Object.fromEntries(LISTA_MUERTOS.map((c) => [c, p.malla(muerto(c))])) as Record<ClaseMuerto, Malla>;
		m.pala = p.malla(pala()); m.ancla = p.malla(ancla()); m.mata = p.malla(matojo()); m.escudo = p.malla(escudo()); m.obra = TODAS_OBRAS.map((c) => p.malla(moldeObra(c))); m.herradura = p.malla(herradura()); m.piedra = p.malla(piedra()); m.vecino = p.malla(vecino()); m.farolito = p.malla(farolito()); m.altar = p.malla(altar());
		this.ruedo.armar((f) => p.malla(f)); this.medida.nivel = this.ajustes.calidad === 'auto' ? (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches ? 'media' : 'alta') : this.ajustes.calidad;
		this.afinar();
	}
	private vestido = '';
	/** Cambia de mapa: el suelo que se pisa y lo que se ve. */
	private ponerMapa(id: ClaveMapa) {
		if (this.mundo.datos.id !== id) this.mundo = new Mundo(MAPAS[id]()); if (this.vestido === id) return; this.vestido = id;
		const p = this.pintor, v = VESTIR[id](this.mundo.datos); p.ponerPlaza(v.tablero); p.soltar(this.mallas.plaza); this.mallas.plaza = p.malla(v.cosas); this.faroles = v.faroles;
	}
	/** El mapa que escoge quien juega, a la vista detrás del menú. */
	mapa(id: ClaveMapa) { this.elegir({ mapa: id }); }
	/** Dónde y cómo se juega: en una sala, lo escoge quien la hizo y se le cuenta a los demás. */
	elegir(q: { mapa?: ClaveMapa; llenar?: boolean } & Partial<Reglas>) { if (!this.abierto(q)) { this.ofrece = true; return; } const era = this.ajustes.mapa; Object.assign(this.ajustes, q); this.guardar(); if (this.linea) this.linea.di({ q: 'reglas', mapa: this.ajustes.mapa, reglas: this.reglas, llenar: this.ajustes.llenar }); else if (this.quieta && era !== this.ajustes.mapa) this.vitrina(); }
	private afinar() { const f = FINURAS[this.medida.nivel]; this.lienzo.style.imageRendering = this.medida.nivel === 'minima' ? 'pixelated' : ''; this.pintor.afinar(f); this.efectos.cuanto = f.chispas; }
	guardar() { colores(this.ajustes.claros); guardarAjustes($state.snapshot(this.ajustes)); ponerVolumen(this.ajustes.sonido, this.ajustes.musica, this.ajustes.ambiente); const q = this.ajustes.calidad; if (q !== 'auto' && q !== this.medida.nivel) { this.medida.nivel = q; this.afinar(); } }

	// ── Partida ───────────────────────────────────────────────────────────────────────────────────
	private vitrina() {
		this.ponerMapa(this.ajustes.mapa); this.p = crearPartida(this.mundo, 5); this.p.obras = []; this.limpiar();
		for (const o of LISTA_OFICIOS) Object.assign(meter(this.p, '', o, false, this.equipo(o)), { x: VITRINA[o], z: o === 'curandera' || o === 'electricista' ? 5.1 : 5.4, giro: Math.PI - VITRINA[o] * 0.2 });
		this.yo = this.p.jugadores[0]; this.alba = 0;
	}
	/** Lo que se enseña de cerca: la ropa de tu clase, un muerto del cuaderno o el final con las seis clases. */
	muestra = $state<'' | 'ropa' | 'final' | ClaseMuerto>(''); private expuesta = false; private sombra = false; /** La ventana donde se ve, de 0 a 1 de la pantalla. */ private marco = { x: 0, y: 0, w: 1, h: 0.45 };
	/** `sombra`: todavía no lo has visto y sale su pura silueta. `atras`: enseña la espalda. */
	mostrar(q: '' | 'ropa' | 'final' | ClaseMuerto, o: { sombra?: boolean; atras?: boolean } = {}) {
		if (q === this.muestra && !q) return; if (this.pantalla === 'jugando' || this.pantalla === 'pausa') return; if (q && !this.quieta) { this.vitrina(); this.expuesta = true; }
		this.muestra = q; this.sombra = !!o.sombra; this.atras = !!o.atras; this.p.muertos = []; if (q && q !== 'ropa' && q !== 'final') Object.assign(sacarMuerto(this.p, q, 0, 0, 5.4), { sale: 0, giro: Math.PI, globos: 0 });
	}
	/** Enseña una prenda sin que todavía sea tuya. */
	probar(ropa: Ropa) { if (this.quieta) for (const j of this.p.jugadores) if (j.oficio === this.ajustes.oficio) j.equipo = { ...j.equipo, ropa }; }
	private atras = false; private gira = Math.PI;
	enmarcar(x: number, y: number, w: number, h: number) { if (w > 0 && h > 0) this.marco = { x, y, w, h }; }
	/** Deja la cámara donde lo que se muestra llene su ventana. */
	private retratar(dt: number) {
		const c = this.cam, q = this.marco, m = this.muestra, jefe = m !== 'ropa' && m !== 'final' && m ? MUERTOS[m].alto : 0, globos = m === 'ropa' && this.p.jugadores.some((g) => g.oficio === this.ajustes.oficio && g.equipo.ropa?.espalda === 'globos'), H = m === 'final' ? 2.3 : globos ? 2.9 : m === 'ropa' ? 2.25 : jefe * (m === 'toldero' ? 1.55 : m && esJefe(m as ClaseMuerto) ? 1.28 : 1.14), W = m === 'final' ? 7.6 : m === 'ropa' ? 1.7 : jefe * 0.95, as = this.pintor.ancho / this.pintor.alto, f = 0.8, t = 2 * Math.tan(f / 2);
		const d = Math.max(H / (t * q.h * 0.92), W / (t * as * q.w * 0.92)), cx = 0.5 - (q.x + q.w / 2), cy = 0.5 - (q.y + q.h / 2), k = this.muestra === this.eraMuestra ? 7 : 99; this.eraMuestra = m;
		c.fov = f; c.ladeo = 0; c.giro = hacia(c.giro, 0, k, dt); c.x = hacia(c.x, (m === 'ropa' ? VITRINA[this.ajustes.oficio] : 0) + cx * t * as * d, k, dt); c.alza = hacia(c.alza, -Math.atan(cy * t), k, dt); c.y = hacia(c.y, H * 0.47, k, dt); c.z = hacia(c.z, 5.3 + d, k, dt);
		this.gira = hacia(this.gira, (this.atras ? 0.35 : Math.PI) + Math.sin(this.t * 0.8) * (this.ajustes.temblor ? 0.45 : 0.2), 5, dt);
		for (const z of this.p.muertos) { z.giro = this.gira; z.vx = z.vz = 0; const n = Math.floor(this.t * TICS) % 260; z.ataca = n < MUERTOS[z.clase].avisa && !esJefe(z.clase) ? MUERTOS[z.clase].avisa - n : 0; }
	}
	private eraMuestra = '';
	private limpiar() { this.dichas.clear(); this.senando = false; this.actores.clear(); this.antes.clear(); this.cuerpos = []; this.efectos.limpiar(); this.marcha.limpiar(); this.debe = 0; this.construye = 0; this.elige = -1; this.quiereListo = false; this.llama = 1; this.sopla = 0; this.cierra = 0; }
	/** Guarda la noche para seguirla otro día. Solo si nadie más depende de ella. */
	private dejarGuardada() { if (this.linea || this.quieta || this.p.fase !== 'prepara' || (this.p.oleada < 2 && !this.p.obras.some((o) => o.de === this.yo.id))) return; const g = empacar(this.p, this.yo); guardarNoche(g); this.guardada = JSON.parse(JSON.stringify(g)) as Guardada; this.esLaGuardada = true; }
	private esLaGuardada = false;
	private olvidarGuardada() { if (!this.esLaGuardada) return; guardarNoche(null); this.guardada = null; this.esLaGuardada = false; }
	/** Vuelve a la noche que quedó a medias. */
	seguirNoche() {
		despertar(); const g = this.guardada, r = g && desempacar(g, (m) => { this.ponerMapa(m); return this.mundo; }); if (!r) { guardarNoche(null); this.guardada = null; this.vitrina(); return; }
		this.p = r.p; this.yo = r.yo; this.limpiar(); this.bots = r.p.jugadores.filter((j) => j.bot).map((j, i) => new Bot(j.id, MANOS.normal, r.p.semilla + i)); Object.assign(this.ajustes, { oficio: r.yo.oficio, mapa: r.p.mundo.datos.id, ...r.p.reglas }); this.guardar();
		this.linea = null; this.enLinea = false; this.entrarAPlaza(); this.esLaGuardada = true; this.anota.empieza(r.p, r.yo, '', true);
	}
	/** Sale al menú y deja la noche donde empezó esta campanada. */
	guardarYSalir() { this.dejarGuardada(); this.salir(); }
	/** De la pausa a los demás juegos. La noche queda para seguirla; si no se puede, por lo menos se cobra lo ganado. */
	irACasa() {
		if (this.linea) this.salir(); else if (this.sePuedeGuardar) this.dejarGuardada(); else if (this.yo.bajas) { this.p.fase = 'pierde'; this.acabar(true); }
		this.dejarDia(); void this.subeYa(); location.assign(CASA);
	}
	get sePuedeGuardar() { return !this.linea && (this.esLaGuardada || (this.p.fase === 'prepara' && this.p.oleada > 1)); }
	/** Fecha si se está jugando la noche del día. Al salir vuelve todo a como lo tenías escogido. */
	private dia = ''; private antesDelDia: Partial<Ajustes> | null = null;
	get hoy() { return fechaDe(new Date()); }
	jugarDia() {
		if (this.demo) { this.ofrece = true; return; }
		const a = this.ajustes, f = this.hoy, q = nocheDelDia(f); this.antesDelDia ??= { oficio: a.oficio, mapa: a.mapa, modo: a.modo, dureza: a.dureza, companeros: a.companeros };
		Object.assign(a, { oficio: q.oficio, mapa: q.mapa, ...q.reglas, companeros: 1 }); this.dia = f; this.jugar(q.semilla);
	}
	private dejarDia() { this.dia = ''; if (this.antesDelDia) { Object.assign(this.ajustes, this.antesDelDia); this.antesDelDia = null; this.guardar(); } }
	jugar(semilla = (Math.random() * 2 ** 31) | 0) {
		despertar(); this.acomodarDemo(); this.guardar();
		this.ponerMapa(this.ajustes.mapa); const o = this.ajustes.oficio, p = (this.p = crearPartida(this.mundo, semilla, this.reglas)); this.limpiar();
		this.yo = meter(p, this.ajustes.nombre || 'Tú', o, false, this.equipo(o)); this.bots = [];
		completar([o], 1 + this.ajustes.companeros, semilla % 4).forEach((q, i) => this.bots.push(new Bot(meter(p, nombreBot(q, i), q, true, equipoBot(q, i)).id, MANOS.normal, semilla + i)));
		this.linea?.cerrar(); this.linea = null; this.enLinea = false; this.entrarAPlaza(); this.anota.empieza(p, this.yo, this.dia);
		if (!this.ajustes.guiada) { this.guia = 0; this.hecho = { ...NADA }; }
	}
	private get guiaViene() { return !this.linea && !this.ajustes.guiada; }
	/** Por cuál paso de la guía va; -1 si no hace falta. */
	private guia = -1; private hecho: Hecho = { ...NADA };
	get guiando() { return this.guia >= 0; }
	saltarGuia() { this.guia = -1; this.ajustes.guiada = true; this.guardar(); }
	repetirGuia() { this.ajustes.guiada = false; this.elegir({ modo: 'noche', mapa: 'plaza', dureza: 'tranquila' }); this.jugar(); }
	private guiar(x: number, z: number, giro: number, tumbo: number) {
		const p = this.p, j = this.yo, h = this.hecho; h.anduvo += Math.hypot(j.x - x, j.z - z); h.miro += Math.abs(this.controles.giro - giro); h.puso = p.obras.filter((o) => o.de === j.id).length; h.suena ||= p.fase === 'pelea' || p.reloj < PREPARA.antes; h.tumbo += j.bajas - tumbo; h.segundo ||= j.e2 > 0; h.habilidad ||= j.e3 > 0; h.esquivo ||= j.esquive > 0; h.aguanto ||= p.oleada > 1;
		// Mientras se aprende a caminar y a construir, la campana espera.
		if (this.guia < SIN_PRISA && p.fase === 'prepara' && p.reloj > PREPARA.antes) p.reloj = PREPARA.primera;
		const i = toca(h, this.guia); if (i === this.guia) return; this.guia = i; sonar('campanita', 0.45); if (i >= PASOS.length) this.saltarGuia(); this.contar();
	}
	private entrarAPlaza() {
		empezoPartida();
		this.esLaGuardada = this.expuesta = false; this.muestra = ''; this.guia = -1;
		this.controles.giro = 0; this.controles.alza = -0.1; this.anduvo = this.puso = this.pego = 0; this.alba = 0; this.fin = null;
		this.pantalla = 'jugando'; this.controles.activo = true; this.controles.soltarTodo(); this.controles.atrapar();
		this.avisarGrande(this.p.oleada > 1 ? 'Seguimos' : 'Que no se apague el farol', this.p.oleada > 1 ? enProcesion(this.p) ? (this.p.oleada > 7 ? 'Falta traerlo de vuelta' : `Vamos por el altar ${this.p.oleada}`) : `Viene la campanada ${this.p.oleada}` : this.guiaViene ? 'Primero, a lo básico' : enProcesion(this.p) ? 'Acompañen al vecino hasta el primer altar' : `Prepárate: la primera viene por ${lista(puertasDe(this.p).map((n) => this.mundo.datos.puertas[n].nombre))}`); this.contar();
	}
	pausar() { if (this.pantalla !== 'jugando') return; this.pantalla = 'pausa'; this.controles.activo = false; this.controles.soltarTodo(); this.controles.soltar(); if (!this.linea) dormir(); }
	seguir() { if (this.pantalla !== 'pausa') return; this.pantalla = 'jugando'; this.controles.activo = true; this.controles.atrapar(); despertar(); }
	/** Otra partida: solo, de una vez; en línea, de vuelta a la sala. */
	/** Un texto con todo lo guardado, y al revés. */
	copia() { return sacarCopia($state.snapshot(this.progreso) as Progreso); }
	meterCopia(t: string) { const p = leerCopia(t); if (p) { this.progreso = p; this.vestir(); } return !!p; }
	/** Pone una tecla para algo. */
	tecla(a: Accion, c: string) { this.ajustes.teclas = cambiarTecla($state.snapshot(this.ajustes.teclas), a, c); this.guardar(); this.controles.aprender(); }
	teclasDeFabrica() { this.ajustes.teclas = {}; this.guardar(); this.controles.aprender(); }
	/** Las cuatro de caminar, como se leen. */
	get paso4() { return juntas((['arriba', 'izq', 'abajo', 'der'] as Accion[]).map(this.nombreTecla)); }
	nombreTecla = (a: Accion) => nombreTecla(teclaDe(this.ajustes.teclas, a), this.ajustes.letras);
	/** Lo que dice la tecla en este teclado: se aprende al apretarla. */
	aprenderLetra(e: { code: string; key: string; shiftKey?: boolean; altKey?: boolean; ctrlKey?: boolean; metaKey?: boolean }) { const l = letraDe(e); if (l && l !== nombreTecla(e.code, this.ajustes.letras)) { this.ajustes.letras = { ...$state.snapshot(this.ajustes.letras), [e.code]: l }; this.guardar(); } }
	otra() { if (this.linea) { this.fin = null; this.pantalla = 'sala'; this.linea.di({ q: 'otra' }); this.vitrina(); } else if (this.dia) this.jugarDia(); else this.jugar(); }
	salir() { this.dejarDia(); this.linea?.cerrar(); this.linea = null; this.enLinea = false; this.sala = null; this.red = ''; this.pantalla = 'menu'; this.controles.activo = false; this.controles.soltar(); this.acomodarDemo(); this.vitrina(); despertar(); }
	escoger(i: number) { this.elige = i; }
	sonarCampana() { this.quiereListo = true; }
	/** El humo, las abejas, el agua y lo que haga ver que una obra está trabajando. */
	private animarObra(o: Obra) {
		const f = this.efectos, c = this.cuadro + o.id, z = () => Math.random() - 0.5, aro = (r: number, k: [number, number, number]) => plano(this.piso, o.x, 0.024, o.z, r, r, this.t * 0.25, DIBUJO.aro, k, 0.3, 0.8);
		if (o.clase === 'puchero') { if (c % 9 === 0) f.chispa(o.x + z() * 0.4, 0.95, o.z + z() * 0.4, 0, 0.7, 0, [0.95, 0.9, 0.8], { dib: DIBUJO.humo, a: 0.2, b: 0.7, cae: -0.5, vive: 1.1, fuerza: 0.35 }); aro(PUCHERO.radio, COLOR.verde); }
		else if (o.clase === 'catre') aro(CATRE.radio, COLOR.verde);
		else if (o.clase === 'incensario') { if (c % 11 === 0) f.chispa(o.x + z() * 0.3, 1.15, o.z + z() * 0.3, z() * 0.3, 0.6, z() * 0.3, [0.78, 0.6, 1], { dib: DIBUJO.humo, a: 0.18, b: 0.8, cae: -0.4, vive: 1.4, fuerza: 0.4 }); aro(INCENSARIO.radio, COLOR.violeta); }
		else if (o.clase === 'panal') for (let i = 0; i < 3; i++) { const a = this.t * (2.4 + i * 0.7) + i * 2 + o.id, r = 0.5 + 0.12 * Math.sin(this.t * 3 + i); sprite(this.chispas, o.x + Math.cos(a) * r, 0.95 + 0.25 * Math.sin(this.t * 4 + i * 2), o.z + Math.sin(a) * r, 0.07, DIBUJO.bola, this.cam, [1, 0.78, 0.2], 1, 0.3); }
		else if (o.clase === 'aceite') { if (c % 14 === 0) f.chispa(o.x + z() * 1.3, 0.12, o.z + z() * 1.3, 0, 0.8, 0, COLOR.naranja, { dib: DIBUJO.llama, a: 0.17, b: 0.04, cae: -1.4, suma: 0.8, vive: 0.5, gira: 0 }); }
		else if (o.clase === 'espuma') { if (c % 26 === 0) f.chispa(o.x + z() * 1.3, 0.2, o.z + z() * 1.3, 0, 0.3, 0, [0.9, 0.97, 1], { dib: DIBUJO.humo, a: 0.16, b: 0.5, cae: -0.2, vive: 0.9, fuerza: 0.35 }); }
		else if (o.clase === 'bobina') { if (c % 40 === 0) f.chispa(o.x, 1.66, o.z, 0, 0, 0, COLOR.cian, { dib: DIBUJO.estrella, a: 0.4, b: 0.1, suma: 1, vive: 0.12, cae: 0 }); }
		else if (o.clase === 'hidrante' && o.carga > 0) { const x = -Math.sin(o.giro), w = -Math.cos(o.giro); for (let i = 0; i < 2; i++) f.chispa(o.x + x * 0.55, 0.95, o.z + w * 0.55, x * 11 + z() * 3, 1.6 + z(), w * 11 + z() * 3, i ? [0.85, 0.96, 1] : [0.5, 0.82, 1], { dib: i ? DIBUJO.humo : DIBUJO.bola, a: 0.2, b: 0.5, cae: 4, vive: 0.55, fuerza: 0.6 }); if (c % 14 === 0) this.suena('chorro', 0.3, o.x, o.z, 0.8, 0.12); }
	}
	/** Del 1 al 4, lo que construye su clase; el 5 es recoger. */
	obrar(n: number) { if (n > RECOGE) return; this.construye = this.construye === n ? 0 : n; this.volteo = 0; sonar('boton', 0.5); }
	voltear() { this.volteo ^= 1; }
	/** Tomar el farol o devolvérselo al vecino. */
	cargar() { this.carga = true; }
	obrando() { return this.construye; }
	/** Terminar por hoy: se guarda lo ganado hasta aquí. Solo si nadie más depende de la partida. */
	dormir() { if (this.linea || this.pantalla !== 'pausa') { this.salir(); return; } if (this.p.oleada < 2 && !this.yo.bajas) { this.salir(); return; } this.p.fase = 'pierde'; this.acabar(true); this.cierra = 0; this.pantalla = 'fin'; despertar(); }
	private avisarGrande(t: string, s = '') { this.letrero = { t, s, n: this.letrero.n + 1 }; }

	private cierra = 0;
	private acabar(sueno = false) {
		const p = this.p, g = p.fase === 'gana', a = this.ajustes, llego = p.oleada; this.olvidarGuardada(); if (this.guia >= 0 && p.oleada > 1) a.guiada = true; this.guia = -1;
		a.jugadas++; if (g) a.ganadas++; a.mejor = Math.max(a.mejor, llego); this.guardar();
		// Lo ganado se guarda siempre en lo de verdad, no en lo de prueba.
		const o = this.yo.oficio, w = this.progreso, d = paga(llego, g, this.yo.bajas, p.reglas), mejor = anotar(w, marcaDe(this.mundo.datos.id, p.reglas), llego, g), era = nivelClase(w.xp[o]).nivel; w.hierro += d.hierro; w.xp[o] += d.xp; const n = this.anota.cierra(p, this.yo), logros = cerrarNoche(w, n), final = tocaFinal(w); if (final) w.hoja.final = true; const nivel = nivelClase(w.xp[o]).nivel; guardarProgreso($state.snapshot(w) as Progreso);
		this.fin = { gana: g, oleada: llego, bajas: this.yo.bajas, tiempo: Math.round(p.t / TICS), porque: g ? '' : sueno ? 'sueno' : p.farol.vida <= 0 ? 'farol' : 'gente', de: total(p), donde: this.mundo.datos.nombre, como: p.reglas, mejor, ...d, nivel, subio: nivel > era, logros, cerca: cerca(llevaDe(w), n), final, dia: !!this.dia, gente: p.jugadores.map((j) => ({ nombre: j.nombre, clase: nombreDe(j.oficio, j.equipo.ropa), bajas: j.bajas, yo: j === this.yo })) };
		sonar(g || sueno ? 'gana' : 'pierde', 0.9);
		this.cierra = g ? 4.2 : 2.6;
	}

	// ── Cada cuadro ───────────────────────────────────────────────────────────────────────────────
	private vuelta(ms: number) {
		if (this.perdido) return;
		// En los menús del teléfono, o si se pidió ahorrar, basta con dibujar un cuadro de cada dos.
		if (this.reloj && ms - this.reloj < 30 && ms > this.reloj && (this.ajustes.ahorra || (this.quieta && this.aparato === 'tactil'))) return;
		const crudo = this.reloj ? (ms - this.reloj) / 1000 : 0.016, dt = Math.min(0.1, Math.max(0.001, crudo)); this.reloj = ms; this.cuadro++;
		this.medir(crudo); this.tamano(); if (this.pantalla !== 'jugando' && !this.cierra) this.controles.navegar(dt, this.enMenus);
		if (this.pantalla === 'pausa' && !this.linea) return;
		this.t += dt;
		if (this.cierra > 0 && (this.cierra -= dt) <= 0) { this.pantalla = 'fin'; this.controles.activo = false; this.controles.soltarTodo(); this.controles.soltar(); }
		let k = 1;
		if (!this.quieta) {
			const acabo = this.p.fase === 'gana' || this.p.fase === 'pierde';
			this.leer(dt); this.debe += dt * TICS; let n = 0;
			while (this.debe >= 1 && n++ < 7) { this.debe--; if (!acabo) this.tic(); }
			if (this.debe > 7) this.debe = 0; k = this.debe;
		}
		this.efectos.paso(dt); this.cuerpos = this.cuerpos.filter((c) => { const v = pasoCadaver(c, dt); if (!v) this.deshacer(c); return v; });
		this.camara(dt, k); this.dibujar(dt, k);
		if (this.pantalla === 'jugando') { if (this.cuadro % 5 === 0) this.contar(); }
		this.oirse(dt);
		if (this.dolor > 0) this.dolor = Math.max(0, this.dolor - dt * 1.6);
	}
	private enMenus = { mueve: moverEnfoque, aprieta: apretarEnfoque, pestana: otraPestana, vuelve: () => { if (this.pantalla === 'pausa') this.seguir(); else volver(); }, sigue: () => { if (this.pantalla === 'pausa') this.seguir(); } };
	private vocea = 0; private arde = 0; private late = 0; private dijo = new Map<number, number>();
	/** Música, fondo, las voces de los que andan cerca y cómo está el farol. */
	private oirse(dt: number) {
		const p = this.p, jugando = this.pantalla === 'jugando' || (this.pantalla === 'pausa' && !!this.linea), mapa = this.mundo.datos.id;
		if (!jugando) { ambientar(mapa, dt, 0); if (this.pantalla !== 'fin') tocar(mapa, 0.1); return; }
		const j = this.yo, l = p.muertos.filter((z) => z.sale <= 0).map((z) => ({ z, d: Math.hypot(z.x - j.x, z.z - j.z) })).sort((a, b) => a.d - b.d), jefe = p.muertos.find((z) => esJefe(z.clase));
		const q = queToca(p, mapa, (jefe?.clase as ClaveJefe | undefined) ?? null, l.filter((o) => o.d < 5).length); if (p.fase === 'prepara' || p.fase === 'pelea') tocar(q.tema, q.fuerza); ambientar(mapa, dt, p.fase === 'pelea' ? 1 : 0);
		if (p.fase !== 'pelea') return;
		// Habla uno a la vez, casi siempre de los más cercanos, y nadie se repite muy seguido.
		if ((this.vocea -= dt) <= 0) {
			this.vocea = 0.3 + Math.random() * 0.35; const o = l.filter(({ z, d }) => d < 18 && this.t - (this.dijo.get(z.id) ?? -9) > (esJefe(z.clase) ? 3 : 3.5) && z.aturde <= 0).slice(0, 5); const e = o.find((x) => esJefe(x.z.clase)) ?? o[Math.floor(Math.random() ** 1.6 * o.length)];
			if (e) { this.dijo.set(e.z.id, this.t); if (this.dijo.size > 90) this.dijo.clear(); const [n, v, t] = VOCES[e.z.clase]; sonar(n, v, { x: e.z.x, y: 1.5, z: e.z.z }, t * (0.92 + (e.z.id % 5) * 0.04)); }
		}
		const f = p.farol, k = f.vida / f.max, en = { x: f.x, y: 2, z: f.z };
		if ((this.arde -= dt) <= 0) { this.arde = 0.8; sonar('arde', 0.3, en, 0.85 + 0.3 * k); }
		if (k < 0.4 && (this.late -= dt) <= 0) { this.late = 0.65 + k; sonar('latido', 0.75 - k); }
	}
	private medir(s: number) {
		if (this.ajustes.calidad !== 'auto' || this.pantalla !== 'jugando' || s > 0.25) return;
		const m = this.medida; m.n++; m.suma += s;
		if (m.n < 100) return;
		// Si le cuesta, baja un escalón. Nunca sube solo: subir y bajar marea más que verse sencillo.
		const va = m.suma / m.n, corto = this.ajustes.ahorra ? 1 / 25 : 1 / 42; if (va > corto && m.nivel !== 'minima' && (m.nivel !== 'baja' || va > 1 / 34)) { m.nivel = m.nivel === 'alta' ? 'media' : m.nivel === 'media' ? 'baja' : 'minima'; this.afinar(); }
		m.n = 0; m.suma = 0;
	}
	private tamano() {
		const c = this.lienzo, w = c.clientWidth, h = c.clientHeight, d = Math.min(globalThis.devicePixelRatio || 1, FINURAS[this.medida.nivel].dpr), a = Math.max(1, Math.round(w * d)), b = Math.max(1, Math.round(h * d));
		if (c.width !== a || c.height !== b) { c.width = a; c.height = b; } this.pintor.ancho = a; this.pintor.alto = b;
	}
	/** En el menú y en la sala la plaza solo se mira. */
	private get quieta() { return this.pantalla === 'menu' || this.pantalla === 'sala' || (this.pantalla === 'fin' && this.expuesta); }
	private leer(dt: number) {
		const e = this.controles.leer(dt), h = this.hud;
		if (e.senas) this.abrirSenas(); if (this.senando && this.t > this.senaHasta) this.senando = false;
		if (e.numero && this.senando) this.hacerSena(e.numero - 1); else if (e.numero) { if (this.yo.ofrece.length) { if (e.numero < 4) this.elige = e.numero - 1; } else this.obrar(e.numero); }
		if (e.construir) this.obrar(this.construye || 1); else if (this.construye && e.recargar && this.aparato === 'control') { e.recargar = false; this.obrar(RECOGE); } if (e.voltear) this.voltear(); if (e.cargar && !this.construye) this.cargar(); if (e.listo) this.quiereListo = true;
		if (this.construye && (e.cancelar || (e.segundo && this.aparato === 'teclado'))) { this.construye = 0; e.segundo = false; this.repite = 12; }
		if (this.construye && this.construye < RECOGE && h.obras[this.construye - 1]?.no && this.repite <= 0 && this.puso > 0 && this.yo.clavos < h.obras[this.construye - 1].precio) this.construye = 0;
		if (this.ajustes.unaMano && !this.construye && !carga(this.p, this.yo) && dePie(this.yo)) { const q = unaMano(this.p, this.yo, this.controles.giro, e.mx, dt); this.controles.giro = q.giro; e.atacar ||= q.ataca; this.controles.alza = hacia(this.controles.alza, -0.14, 1.5, dt); }
		this.pedido = e; this.apuntar();
	}
	/** Convierte el centro de la pantalla en hacia dónde salen los clavos y los golpes. */
	private apuntar() {
		const c = this.cam, g = this.controles.giro, a = this.controles.alza, j = this.yo, dx = -Math.sin(g) * Math.cos(a), dy = Math.sin(a), dz = -Math.cos(g) * Math.cos(a);
		// Lo que quede entre la cámara y el cuerpo no cuenta.
		const s = Math.max(0, (j.x - c.x) * dx + (j.z - c.z) * dz) + 0.4, x = c.x + dx * s, y = c.y + dy * s, z = c.z + dz * s;
		const d = y > 0 ? this.mundo.rayo(x, y, z, dx, dy, dz, 40).d : 20, q = tocados(this.p, x, y, z, dx, dy, dz, d, this.aparato === 'teclado' ? 0.08 : 0.2)[0], l = q ? q.d + 0.25 : d;
		let px = x + dx * l, py = Math.max(0.05, y + dy * l), pz = z + dz * l; this.apuntado = q?.z ?? null;
		const ayuda = this.aparato !== 'teclado' || this.ajustes.unaMano, cerca = armaDe(j).tipo === 'golpe';
		if (ayuda && !this.construye) {
			// Con dedos o control la puntería se va hacia quien esté más cerca de la cruz.
			if (cerca) { const m = enAbanico(this.p, j, g, 3.6, 2) ?? null; if (m) { px = m.x; pz = m.z; py = 1; } }
			else if (!q) { let mejor = 0.16, m: Muerto | null = null; for (const o of this.p.muertos) { if (o.sale > 10) continue; const ux = o.x - j.x, uz = o.z - j.z, r = Math.hypot(ux, uz), f = Math.abs(Math.atan2(Math.sin(Math.atan2(-ux, -uz) - g), Math.cos(Math.atan2(-ux, -uz) - g))); if (r < 24 && f < mejor + MUERTOS[o.clase].radio / Math.max(2, r) && this.mundo.ve(j.x, j.z, o.x, o.z)) { mejor = f; m = o; } } if (m) { px = m.x; pz = m.z; py = MUERTOS[m.clase].alto * 0.68; this.apuntado = m; } }
		}
		this.controles.freno = ayuda && this.apuntado && !cerca ? 0.6 : 1;
		const ux = px - j.x, uz = pz - j.z, r = Math.hypot(ux, uz);
		this.puntoY = r < 1.1 ? a : Math.atan2(py - CUERPO.hombro, r); this.miraA = r < 1.1 ? g : Math.atan2(-ux, -uz);
		if (this.construye) {
			// El plano va donde mira la cruz, sin alejarse de la mano.
			const f = Math.min(4.4, Math.max(2, dy < -0.02 ? Math.hypot(c.x + dx * (c.y / -dy) - j.x, c.z + dz * (c.y / -dy) - j.z) : 4.4)), cl = OBRAS_DE[j.oficio][this.construye - 1] ?? 'barril', og = (Math.abs(Math.sin(g)) > Math.abs(Math.cos(g)) ? 1 : 0) ^ this.volteo, [ox, oz] = cuadrar(cl, j.x - Math.sin(g) * f, j.z - Math.cos(g) * f, og);
			if (this.construye === RECOGE) { const x = j.x - Math.sin(g) * f, z = j.z - Math.cos(g) * f, q = miraObra(this.p, j, x, z); this.recoge = q.no ? 0 : q.o!.id; this.plano = { x, z, g: 0, no: q.no }; this.devuelve = q.da; }
			else this.plano = { x: ox, z: oz, g: og, no: noPone(this.p, j, cl, ox, oz, og) };
		}
	}
	private miraA = 0; private giroAntes = 0; private pide2 = 0; private pide3 = 0;
	private entrada(): Entrada {
		const q = this.pedido!, g = this.controles.giro, s = Math.sin(g), c = Math.cos(g), e: Entrada = { ...QUIETO, giro: this.miraA, alza: this.puntoY };
		e.x = q.mx * c - q.mz * s; e.z = -q.mx * s - q.mz * c; const l = Math.hypot(e.x, e.z); if (l > 1) { e.x /= l; e.z /= l; }
		e.esquivar = q.esquivar; e.recargar = q.recargar; e.elige = this.elige; e.listo = this.quiereListo; e.cargar = this.carga;
		// Con el farol en las manos, cualquier golpe es alzarlo.
		if (carga(this.p, this.yo)) { this.construye = 0; e.habilidad = q.atacar || q.segundo || q.habilidad; return e; }
		if (this.repite > 0) this.repite--;
		if (this.construye) { if (q.atacar && this.repite <= 0) { this.repite = 14; e.obra = this.construye; e.ox = this.plano.x; e.oz = this.plano.z; e.og = this.plano.g; if (!this.plano.no && e.obra !== RECOGE) this.puso++; } }
		else if (this.repite <= 0 || this.puso === 0) { e.atacar = q.atacar; if (q.atacar) this.pego++; if (q.segundo) this.pide2 = 16; if (q.habilidad) this.pide3 = 16; }
		// Un toque corto a un poder se recuerda un momento, por si el cuerpo iba a medio golpe.
		if (this.yo.e2 > 0) this.pide2 = 0; if (this.yo.e3 > 0) this.pide3 = 0; e.segundo = this.pide2 > 0 && this.pide2-- > 0; e.habilidad = this.pide3 > 0 && this.pide3-- > 0;
		return e;
	}
	private tic() {
		const p = this.p, m = new Map<number, Entrada>();
		this.antes.clear(); for (const j of p.jugadores) this.antes.set(j.id, { x: j.x, z: j.z }); for (const z of p.muertos) this.antes.set(z.id, { x: z.x, z: z.z }); for (const v of p.vuelos) this.antes.set(v.id, { x: v.x, z: v.z });
		const f = p.fase, x = this.yo.x, z = this.yo.z, tumbo = this.yo.bajas, e = this.entrada(); let eventos: Evento[];
		if (this.linea) eventos = this.linea.tic(p, this.yo, this.pantalla === 'jugando' ? e : { ...QUIETO, giro: this.yo.giro });
		else { m.set(this.yo.id, e); for (const b of this.bots) m.set(b.id, b.decidir(p)); avanzar(p, m); eventos = p.eventos; }
		this.anduvo += Math.hypot(this.yo.x - x, this.yo.z - z); if (this.guia >= 0) this.guiar(x, z, this.giroAntes, tumbo); this.giroAntes = this.controles.giro;
		this.controles.usado(); if (this.pedido) { this.pedido.esquivar = this.pedido.recargar = false; } this.elige = -1; this.quiereListo = this.carga = false;
		if (this.sopla > 0) this.sopla--; if (this.aviso > 0) this.aviso--;
		for (const q of eventos) { this.anota.evento(p, this.yo, q); this.suceder(q); } this.anota.tic(p);
		if (f !== p.fase) { if (p.fase === 'pelea') this.construye = 0; if (p.fase === 'prepara') this.dejarGuardada(); if (p.fase === 'gana' || p.fase === 'pierde') this.acabar(); this.contar(); }
	}

	// ── Lo que pasó ───────────────────────────────────────────────────────────────────────────────
	private suena(n: string, v: number, x?: number, z?: number, tono = 1, cada = 0.045) { if (this.t - (this.sonado.get(n) ?? -9) < cada) return; this.sonado.set(n, this.t); sonar(n, v, x === undefined ? undefined : { x, y: 1.2, z: z! }, tono); }
	private sacudir(k: number, x?: number, z?: number) { if (x !== undefined) k *= Math.max(0, 1 - Math.hypot(x - this.yo.x, z! - this.yo.z) / 14); this.susto = Math.min(1, this.susto + k); }
	private suceder(e: Evento) {
		const f = this.efectos, yo = e.a === this.yo.id, z = this.p.muertos.find((q) => q.id === e.a), a = this.actores.get(e.a);
		switch (e.q) {
			case 'pega': {
				const t = e.u; if (a) { a.golpe = t === 9 || t === 10 || t === 12 ? 0.18 : t === 3 || t === 7 || t === 8 ? 0.55 : 1; a.duele = Math.min(1, a.duele + (t <= 2 ? 1 : 0.45)); }
				if (t === 1 || t === 2) { f.estallar(t === 1 ? 7 : 4, e.x, e.y, e.z, 4.5, COLOR.polvo, { dib: DIBUJO.humo, a: 0.22, b: 0.5, cae: 0, roce: 5, vive: 0.35, fuerza: 0.5 }); f.estallar(5, e.x, e.y, e.z, 7, COLOR.oro, { a: 0.09, suma: 0.7, dib: DIBUJO.estrella, vive: 0.28, cae: 5 }); if (t === 1) { const k = LISTA_ARMAS[e.w]; if (k === 'machete') this.suena('tajo', 0.8, e.x, e.z, 1, 0.02); else if (k === 'sarten') this.suena('sarten', 0.9, e.x, e.z, 0.96 + Math.random() * 0.1, 0.02); else if (k === 'hacha') { this.suena('tajo', 0.7, e.x, e.z, 0.75, 0.02); this.suena('madera', 0.6, e.x, e.z, 0.9, 0.02); } else this.suena('mazazo', 0.95, e.x, e.z, k === 'pison' ? 0.75 : k === 'sahumerio' ? 1.3 : 1, 0.02); this.sacudir(k === 'pison' ? 0.3 : k === 'machete' ? 0.08 : 0.16, e.x, e.z); f.luz(e.x, e.y, e.z, COLOR.oro, 4, 0.12); } }
				else if (t === 3 || t === 4) { f.estallar(t === 4 ? 6 : 3, e.x, e.y, e.z, 3.6, t === 4 ? COLOR.oro : COLOR.polvo, { a: 0.07, vive: 0.3 }); this.suena(t === 4 ? 'cabeza' : 'pica', t === 4 ? 0.6 : 0.5, e.x, e.z); }
				else if (t === 5) { f.estallar(6, e.x, e.y, e.z, 5, COLOR.cian, { a: 0.07, suma: 0.9, vive: 0.35 }); }
				else if (t === 6) { f.estallar(7, e.x, e.y, e.z, 5, COLOR.oro, { a: 0.08, suma: 0.8, dib: DIBUJO.estrella, vive: 0.3 }); this.suena('clan', 0.8, e.x, e.z, 1.2); this.suena('mazazo', 0.6, e.x, e.z, 1.3); }
				else if (t === 9) f.estallar(2, e.x, e.y, e.z, 1.6, COLOR.naranja, { dib: DIBUJO.llama, a: 0.2, b: 0.05, cae: -2.4, suma: 0.9, vive: 0.45, gira: 0 });
				else if (t === 10) f.estallar(2, e.x, e.y, e.z, 1.2, COLOR.verde, { dib: DIBUJO.bola, a: 0.14, b: 0.04, cae: -1, suma: 0.5, vive: 0.5 });
				else if (t === 13) f.estallar(4, e.x, e.y, e.z, 3, AGUA, { dib: DIBUJO.bola, a: 0.12, b: 0.03, vive: 0.45, cae: 9 });
				else if (t === 12) f.estallar(3, e.x, e.y, e.z, 2.2, COLOR.rojo, { a: 0.07, vive: 0.35 });
				if (e.b > 0 && t !== 8 && !(t === 7 && Math.random() < 0.5)) f.numero(e.x, e.y + 0.5, e.z, e.b, t === 4 ? COLOR.oro : t === 13 ? AGUA : t === 5 ? COLOR.cian : t === 9 ? COLOR.naranja : t === 10 || t === 11 ? COLOR.verde : t === 12 ? COLOR.rojo : t <= 2 || t === 6 ? [1, 0.88, 0.6] : COLOR.blanco, t === 4 ? 1.05 : t <= 2 ? 1.2 + Math.min(0.5, e.b / 200) : t === 7 || t === 9 || t === 10 || t === 12 ? 0.62 : 0.78);
				break;
			}
			case 'muere': {
				const c = LISTA_MUERTOS[e.b], t = e.y, fuerte = t <= 2 || t === 6; this.cuerpos.push(nuevoCadaver(c, e.a, e.x, e.z, e.u, e.w, a?.giro ?? 0, fuerte)); if (this.cuerpos.length > 24) this.deshacer(this.cuerpos.shift()!);
				this.actores.delete(e.a); f.estallar(6, e.x, 1, e.z, 3.4, COLOR.naranja, { dib: DIBUJO.petalo, a: 0.16, b: 0.1, cae: 3, roce: 2.4, vive: 0.9 }); this.suena('muere', esJefe(c) ? 1 : 0.7, e.x, e.z, c === 'apurao' ? 1.5 : esJefe(c) ? 0.5 : 0.85 + (e.a % 5) * 0.08);
				if (esJefe(c)) { this.sacudir(0.9); this.suena('yunque', 1); this.avisarGrande(`${MUERTOS[c].nombre} ya descansa`, total(this.p) ? 'Y los demás con él' : 'Te deja una vela nueva'); }
				break;
			}
			case 'clavo': { const o = this.actores.get(e.a), j = this.p.jugadores.find((q) => q.id === e.a); if (!o || !j) break; const k = j.equipo.arma, b = enArma(o.b, ...BOCA[k]); o.tiro = 1;
				if (k === 'cerbatana') { f.trazo(b, [e.x, e.y, e.z], 0.03, COLOR.verde, 0.12, 0.3); f.estallar(2, b[0], b[1], b[2], 1, COLOR.polvo, { dib: DIBUJO.humo, a: 0.1, b: 0.2, cae: 0, vive: 0.25, fuerza: 0.4 }); this.suena('dardo', yo ? 0.6 : 0.35, yo ? undefined : j.x, j.z, 1, 0.03); break; }
				if (k === 'manguera') {
					// Un chorro: gotas que corren por la línea, no una raya.
					const l = Math.hypot(e.x - b[0], e.y - b[1], e.z - b[2]) || 1, v = [(e.x - b[0]) / l, (e.y - b[1]) / l, (e.z - b[2]) / l]; f.trazo(b, [e.x, e.y, e.z], 0.13, [0.72, 0.92, 1], 0.09); for (let i = 0; i < 4; i++) { const q = Math.random(); f.chispa(b[0] + v[0] * l * q, b[1] + v[1] * l * q, b[2] + v[2] * l * q, v[0] * 9 + Math.random() - 0.5, v[1] * 9 + Math.random() * 0.8, v[2] * 9 + Math.random() - 0.5, i ? AGUA : COLOR.blanco, { dib: DIBUJO.bola, a: 0.13, b: 0.04, cae: 9, vive: 0.32, suma: 0.3 }); }
					if (this.p.t % 8 < 4) f.estallar(3, e.x, e.y, e.z, 2.4, AGUA, { dib: DIBUJO.humo, a: 0.22, b: 0.6, cae: 2, vive: 0.35, fuerza: 0.45 }); if (yo) this.patada = Math.min(0.5, this.patada + 0.12); this.suena('chorro', yo ? 0.4 : 0.25, yo ? undefined : j.x, j.z, 1, 0.09); break;
				}
				if (k === 'extintor') { const l = Math.hypot(e.x - b[0], e.y - b[1], e.z - b[2]) || 1, v = [(e.x - b[0]) / l, (e.y - b[1]) / l, (e.z - b[2]) / l]; for (let i = 0; i < 2; i++) f.chispa(b[0], b[1], b[2], v[0] * 11 + (Math.random() - 0.5) * 2, v[1] * 11 + (Math.random() - 0.5) * 2, v[2] * 11 + (Math.random() - 0.5) * 2, i ? [0.86, 0.97, 1] : COLOR.blanco, { dib: DIBUJO.humo, a: 0.16, b: 1.1, cae: -0.2, roce: 1.8, vive: 0.6, fuerza: 0.5 }); if (yo) this.patada = Math.min(0.4, this.patada + 0.06); this.suena('escarcha', yo ? 0.5 : 0.3, yo ? undefined : j.x, j.z, 1, 0.12); break; }
				if (k === 'cuchillos') { f.trazo(b, [e.x, e.y, e.z], 0.045, [0.9, 0.95, 1], 0.12, 0.5); f.chispa(e.x, e.y, e.z, 0, 0, 0, COLOR.blanco, { dib: DIBUJO.estrella, a: 0.26, b: 0.05, suma: 1, vive: 0.1, cae: 0 }); if (yo) this.patada = Math.min(1, this.patada + 0.35); this.suena('zumba', yo ? 0.45 : 0.3, yo ? undefined : j.x, j.z, 2, 0.03); this.suena(e.b ? 'tajo' : 'clan', 0.35, e.x, e.z, 1.6, 0.03); break; }
				if (k === 'arpon') { f.trazo(b, [e.x, e.y, e.z], 0.05, [0.93, 0.87, 0.7], 0.26); f.estallar(4, e.x, e.y, e.z, 3, COLOR.polvo, { a: 0.07, vive: 0.3 }); if (yo) { this.patada = Math.min(1, this.patada + 0.6); this.susto = Math.min(0.36, this.susto + 0.12); } this.suena('arponazo', yo ? 0.8 : 0.5, yo ? undefined : j.x, j.z, 1, 0.03); break; }
				if (k === 'bujia') { f.rayo(b, [e.x, e.y, e.z], COLOR.cian, 0.06, 0.18); f.trazo(b, [e.x, e.y, e.z], 0.07, [0.8, 0.97, 1], 0.16); f.luz(b[0], b[1], b[2], COLOR.cian, 8, 0.14); f.luz(e.x, e.y, e.z, COLOR.cian, 5, 0.18); if (yo) { this.patada = 1; this.susto = Math.min(0.4, this.susto + 0.22); } this.suena('chispazo', yo ? 0.8 : 0.5, yo ? undefined : j.x, j.z, 1, 0.03); f.estallar(4, e.x, e.y, e.z, 4, COLOR.cian, { a: 0.07, suma: 0.9, vive: 0.3 }); break; }
				f.trazo(b, [e.x, e.y, e.z], 0.035, [1, 0.86, 0.5], 0.07, 0.45); f.chispa(b[0], b[1], b[2], 0, 0, 0, [1, 0.8, 0.4], { dib: DIBUJO.estrella, a: 0.34, b: 0.1, suma: 1, vive: 0.05, cae: 0 }); f.luz(b[0], b[1], b[2], COLOR.oro, 5, 0.07); if (yo) { this.patada = Math.min(1, this.patada + 0.3); this.susto = Math.min(0.32, this.susto + 0.045); } this.suena(k === 'grapadora' ? 'grapas' : 'clavo', yo ? 0.6 : 0.45, yo ? undefined : j.x, j.z, 1, 0.03); if (!e.b) f.estallar(3, e.x, e.y, e.z, 2.6, COLOR.piedra, { a: 0.05, vive: 0.3 }); break; }
			case 'torreta': { const o = this.p.obras.find((q) => q.id === e.a); if (!o) break; const s = [o.x - Math.sin(o.giro) * 0.66, 0.95, o.z - Math.cos(o.giro) * 0.66]; f.trazo(s, [e.x, e.y, e.z], 0.03, e.b ? COLOR.cian : [1, 0.86, 0.5], 0.07, 0.5); f.chispa(s[0], s[1], s[2], 0, 0, 0, e.b ? COLOR.cian : COLOR.oro, { dib: DIBUJO.estrella, a: 0.26, suma: 1, vive: 0.05, cae: 0 }); this.suena('torreta', 0.4, o.x, o.z); break; }
			case 'rayo': f.rayo([e.x, e.y, e.z], [e.u, 1.1, e.w]); f.luz(e.u, 1.4, e.w, COLOR.cian, 7, 0.22); f.onda(e.u, e.w, 1, COLOR.cian, 0.25); this.suena('rayo', 0.8, e.u, e.w, 1, 0.07); this.sacudir(0.05, e.u, e.w); break;
			case 'yunque': { const g = e.b === 1; f.onda(e.x, e.z, e.u * 1.15, COLOR.oro, 0.45); f.onda(e.x, e.z, e.u * 0.8, COLOR.violeta, 0.6); if (g) f.mancha(e.x, e.z, e.u * 0.7, [0.12, 0.08, 0.16], 6); f.estallar(g ? 26 : 12, e.x, 0.2, e.z, 7, COLOR.piedra, { a: 0.14, dib: DIBUJO.tierra, vive: 0.7, cae: 14 }, 0, 0, 0.9); f.estallar(g ? 14 : 6, e.x, 0.2, e.z, 6, COLOR.polvo, { dib: DIBUJO.humo, a: 0.4, b: 1.2, cae: -0.4, roce: 4, vive: 0.6, fuerza: 0.45 }); f.luz(e.x, 1, e.z, COLOR.oro, 9, 0.3); this.suena(g ? 'yunque' : 'mazote', g ? 1 : 0.8, e.x, e.z); this.sacudir(g ? 0.75 : 0.3, e.x, e.z); break; }
			case 'corriente': { const x = e.x - Math.sin(e.u) * 1.5, w = e.z - Math.cos(e.u) * 1.5; setTimeout(() => { for (let i = 0; i < 7; i++) { const g = e.u + (Math.random() - 0.5) * 1.9, r = 2 + Math.random() * 1.4; f.rayo([e.x - Math.sin(e.u) * 0.5, 1.15, e.z - Math.cos(e.u) * 0.5], [e.x - Math.sin(g) * r, 0.5 + Math.random(), e.z - Math.cos(g) * r], COLOR.cian, 0.07, 0.16); } f.luz(x, 1.2, w, COLOR.cian, 7, 0.2); f.onda(x, w, 2.4, COLOR.cian, 0.3); }, 90); this.suena('corriente', 0.85, yo ? undefined : e.x, e.z); if (yo) this.sacudir(0.22); break; }
			case 'zumba': { const o = this.p.jugadores.find((q) => q.id === e.a); this.suena(e.b === 3 || e.b === 5 ? 'zumbon' : 'zumba', 0.55, yo ? undefined : e.x, e.z, o?.equipo.arma === 'pison' || o?.equipo.arma === 'hacha' ? 0.75 : o?.equipo.arma === 'sarten' ? 1.2 : o?.equipo.arma === 'machete' ? 1.45 : o?.oficio === 'herrera' ? 0.9 + e.b * 0.06 : 1.3); break; }
			case 'herradura': this.suena('herradura', 0.7, e.x, e.z); break;
			case 'duele': { const o = this.actores.get(e.a); if (o) { o.duele = 1; o.golpe = 0.7; } const j = this.p.jugadores.find((q) => q.id === e.a); if (j) f.estallar(6, j.x, 1.1, j.z, 3.5, COLOR.rojo, { a: 0.08, vive: 0.35 }); if (yo) { this.dolor = Math.min(1, this.dolor + 0.35 + e.b / 90); this.sacudir(0.34); this.suena('duele', 0.9); try { navigator.vibrate?.(28); } catch { /* sin vibrar */ } } else this.suena('duele', 0.35, j?.x, j?.z); break; }
			case 'tumba': this.suena('tumba', yo ? 1 : 0.6, yo ? undefined : e.x, e.z); if (yo) { this.sacudir(0.6); this.construye = 0; this.avisarGrande('Te tumbaron', this.p.jugadores.length < 2 ? (this.yo.velas > 0 ? 'La vela te levanta: solo tienes una' : '') : 'Aguanta, que vienen por ti'); } break;
			case 'levanta': f.onda(e.x, e.z, e.b ? 6 : 2.4, COLOR.violeta, 0.7); f.luz(e.x, 1, e.z, COLOR.violeta, 10, 0.6); f.estallar(18, e.x, 0.6, e.z, 5, COLOR.violeta, { dib: DIBUJO.llama, a: 0.22, b: 0.05, cae: -2.5, suma: 0.9, vive: 0.8, gira: 0 }); this.suena('levanta', 0.9, e.x, e.z); break;
			case 'pone': f.estallar(10, e.x, 0.2, e.z, 2.8, COLOR.polvo, { dib: DIBUJO.humo, a: 0.3, b: 0.6, cae: -0.3, roce: 4, vive: 0.45, fuerza: 0.5 }); this.suena('pone', 0.8, e.x, e.z, 1, 0.02); break;
			case 'recoge': f.estallar(8, e.x, 0.4, e.z, 2.6, COLOR.polvo, { dib: DIBUJO.humo, a: 0.3, b: 0.6, cae: -0.4, roce: 4, vive: 0.4, fuerza: 0.45 }); f.estallar(5, e.x, 0.7, e.z, 3, COLOR.oro, { a: 0.08, suma: 0.9, dib: DIBUJO.estrella, vive: 0.35 }); if (yo && e.b) f.numero(e.x, 1.2, e.z, e.b, COLOR.oro, 1); this.suena('recarga', 0.7, e.x, e.z, 1.1, 0.03); break;
			case 'martinete': this.mazos.set(e.a, this.t); f.onda(e.x, e.z, e.u, COLOR.oro, 0.35); f.estallar(12, e.x, 0.2, e.z, 5.5, COLOR.piedra, { a: 0.13, dib: DIBUJO.tierra, vive: 0.6, cae: 14 }, 0, 0, 0.6); this.suena('mazote', 0.7, e.x, e.z, 0.85); this.sacudir(0.18, e.x, e.z); break;
			case 'pica': { const o = this.p.obras.find((q) => q.id === e.a); if (o) { f.trazo([o.x, 0.75, o.z], [e.x, e.y, e.z], 0.03, [1, 0.8, 0.25], 0.16); for (let i = 0; i < 3; i++) { const k = Math.random(); f.chispa(o.x + (e.x - o.x) * k, 0.8 + (e.y - 0.8) * k + Math.random() * 0.2, o.z + (e.z - o.z) * k, 0, 0.4, 0, [1, 0.75, 0.2], { a: 0.08, vive: 0.3, cae: 0 }); } this.suena('dardo', 0.22, o.x, o.z, 1.7, 0.08); } break; }
			case 'gancho': { const o = this.p.obras.find((q) => q.id === e.a); if (o) { f.trazo([o.x - Math.sin(o.giro) * 0.8, 0.98, o.z - Math.cos(o.giro) * 0.8], [e.x, e.y, e.z], 0.05, [0.93, 0.87, 0.7], 0.3); f.estallar(4, e.x, e.y, e.z, 3, COLOR.polvo, { a: 0.07, vive: 0.3 }); this.suena('arponazo', 0.5, o.x, o.z); } break; }
			case 'patina': f.estallar(7, e.x, 0.1, e.z, 3, [0.85, 0.96, 1], { dib: DIBUJO.bola, a: 0.14, b: 0.05, vive: 0.6, cae: 5, suma: 0.4 }); this.suena('esquiva', 0.6, e.x, e.z, 1.3, 0.05); break;
			case 'golpeobra': f.estallar(3, e.x, e.y, e.z, 3, COLOR.madera, { a: 0.09, vive: 0.4, cae: 12 }); this.suena('madera', 0.5, e.x, e.z); break;
			case 'rota': f.estallar(plana(TODAS_OBRAS[e.b]) ? 8 : 18, e.x, 0.6, e.z, 5, e.b === 0 ? COLOR.madera : estalla(TODAS_OBRAS[e.b]) ? COLOR.rojo : COLOR.piedra, { a: 0.17, vive: 0.8, cae: 14 }); this.suena('rota', 0.9, e.x, e.z); this.sacudir(0.12, e.x, e.z); break;
			case 'arregla': f.estallar(7, e.x, e.y, e.z, 3.4, COLOR.oro, { a: 0.07, suma: 0.9, dib: DIBUJO.estrella, vive: 0.35 }); this.suena('arregla', 0.8, e.x, e.z); break;
			case 'farol': this.llama = 0.45; f.estallar(8, (e.x + this.p.farol.x) / 2, 1.2, (e.z + this.p.farol.z) / 2, 4, COLOR.violeta, { a: 0.09, suma: 0.9, vive: 0.4 }); this.suena('farol', 0.8, this.p.farol.x, this.p.farol.z, 1, 0.12); this.sacudir(0.1, this.p.farol.x, this.p.farol.z); this.alarma(); break;
			case 'sopla': { this.sopla = 50; this.llama = Math.min(this.llama, 0.6); const dx = e.u - e.x, dz = e.w - e.z, l = Math.hypot(dx, dz) || 1; for (let i = 0; i < 5; i++) f.chispa(e.x + (dx / l) * 0.5, 1.5 + Math.random() * 0.2, e.z + (dz / l) * 0.5, (dx / l) * (6 + Math.random() * 3), 0.5 + Math.random(), (dz / l) * (6 + Math.random() * 3), [0.7, 0.95, 1], { dib: DIBUJO.humo, a: 0.16, b: 0.6, cae: 0, roce: 1.2, vive: 0.55, fuerza: 0.4 }); if (z && a) a.tras = 0; this.suena('sopla', 0.6, e.x, e.z, 1, 0.3); this.alarma(); break; }
			case 'oleada': if (enProcesion(this.p)) { const n = e.a, jefe = jefeDeOleada(this.p, n), por = lista(oleadaDe(this.p, n).puertas.map((q) => this.mundo.datos.puertas[q].nombre)); if (e.b) this.avisarGrande(n > 7 ? 'De vuelta a su sitio' : n === 1 ? 'Sale la procesión' : `Al altar ${n}`, jefe ? `Viene ${MUERTOS[jefe].nombre}` : `Vienen por ${por}`); else if (n <= 7) { this.avisarGrande(`Altar ${n} prendido`, n === 7 ? 'Ahora hay que llevarlo de vuelta' : 'Escoge una mejora y prepárate'); this.suena('campanita', 0.9); } break; }
				if (e.b) { const n = e.a, o = oleadaDe(this.p, n), jefe = jefeDeOleada(this.p, n); this.avisarGrande(n === total(this.p) ? 'Última campanada' : `Campanada ${n}`, jefe ? `Viene ${MUERTOS[jefe].nombre}` : o.sena ? `${SENAS[o.sena].nombre}: ${bajar(SENAS[o.sena].que)}` : `Vienen por ${lista(o.puertas.map((q) => this.mundo.datos.puertas[q].nombre))}`); } else if (e.a !== total(this.p)) { this.avisarGrande('Aguantaron', 'Escoge una mejora y prepárate'); if (this.p.jugadores.length < 2) this.letrero = { ...this.letrero, t: '¡Aguantaste!' }; this.suena('campanita', 0.9); } break;
			case 'campana': this.suena('campana', 0.95, 0, -20); this.sacudir(0.12); break;
			case 'olla': f.estallar(10, e.x, 0.8, e.z, 2.6, COLOR.verde, { a: 0.1, cae: -2, suma: 0.6, dib: DIBUJO.cruz, vive: 0.8, gira: 0 }); this.suena('olla', yo ? 0.8 : 0.4, e.x, e.z); break;
			case 'clan': f.estallar(5, e.x, e.y, e.z, 4, COLOR.oro, { a: 0.06, suma: 1, dib: DIBUJO.estrella, vive: 0.22 }); this.suena('clan', 0.55, e.x, e.z, 1, 0.06); break;
			case 'lapida': f.estallar(18, e.x, e.y, e.z, 5.5, COLOR.piedra, { a: 0.2, cae: 14, vive: 0.9 }); this.suena('rota', 0.9, e.x, e.z, 0.7); this.suena('clan', 0.8, e.x, e.z, 0.6, 0); break;
			case 'sale': f.estallar(8, e.x, 0.1, e.z, 2.6, COLOR.tierra, { a: 0.16, dib: DIBUJO.tierra, vive: 0.8, cae: 10 }, 0, 0, 1.2); f.mancha(e.x, e.z, 0.8, COLOR.tierra, 9); this.suena('sale', 0.55, e.x, e.z, 1, 0.12); break;
			case 'ruge': this.suena('ruge', 1, e.x, e.z, e.b ? 0.85 : 1, 0); this.sacudir(e.b ? 0.8 : 0.5); if (e.b) { this.llama = 0.25; this.avisarGrande(`${this.jefe} se enojó`, ''); f.onda(e.x, e.z, 7, COLOR.rojo, 0.8); } break;
			case 'suena': this.suena('suena', 0.9, e.x, e.z, 0.7, 0); break;
			case 'aturdido': this.avisarGrande(`${this.jefe} se cansó`, '¡Dale ahora!'); this.suena('mazote', 1, e.x, e.z); f.onda(e.x, e.z, 3, COLOR.oro, 0.6); break;
			case 'cae': if (e.b === 3) { f.onda(e.x, e.z, e.u * 1.15, COLOR.naranja, 0.35); f.estallar(12, e.x, 0.3, e.z, 5, COLOR.naranja, { dib: DIBUJO.llama, a: 0.4, b: 0.06, suma: 0.9, vive: 0.5, cae: 2 }); f.luz(e.x, 0.9, e.z, COLOR.naranja, 8, 0.25); this.suena('fuego', 0.7, e.x, e.z, 1.3, 0.05); this.suena('cae', 0.45, e.x, e.z, 1.5, 0.08); this.sacudir(0.16, e.x, e.z); break; }
				if (z?.clase === 'capitan') { f.onda(e.x, e.z, e.u * 1.3, COLOR.cian, 0.45); f.estallar(e.b === 2 ? 9 : 20, e.x, 0.15, e.z, 6.5, [0.6, 0.85, 1], { dib: DIBUJO.bola, a: 0.2, b: 0.06, vive: 0.7, cae: 15 }, 0, 0, 1); f.estallar(4, e.x, 0.3, e.z, 3, [0.7, 0.85, 1], { dib: DIBUJO.humo, a: 0.5, b: 1.2, cae: 0, roce: 3, vive: 0.5, fuerza: 0.35 }); this.suena(e.b === 2 ? 'ola' : 'cae', 0.95, e.x, e.z, 1, 0.05); this.sacudir(0.4, e.x, e.z); break; }
				f.onda(e.x, e.z, e.u * 1.2, COLOR.naranja, 0.4); f.mancha(e.x, e.z, e.u * 0.8, [0.1, 0.07, 0.14], 7); f.estallar(e.b === 2 ? 8 : 18, e.x, 0.15, e.z, 6.5, COLOR.piedra, { a: 0.17, dib: DIBUJO.tierra, vive: 0.8, cae: 15 }, 0, 0, 1); f.estallar(5, e.x, 0.2, e.z, 3, COLOR.polvo, { dib: DIBUJO.humo, a: 0.5, b: 1.4, cae: -0.3, roce: 3, vive: 0.6, fuerza: 0.45 }); this.suena('cae', 0.95, e.x, e.z, 1, 0.05); this.sacudir(0.5, e.x, e.z); break;
			case 'globo': { const c = COLORES[(e.a + e.b) % 6]; f.estallar(9, e.x, e.y, e.z, 5, c, { a: 0.11, b: 0.03, cae: 8, vive: 0.45 }); f.onda(e.x, e.z, 0.9, c, 0.25); this.suena('globo', 0.75, e.x, e.z, 0.9 + e.b * 0.12, 0.03); if (!e.b) { f.estallar(8, e.x, 0.2, e.z, 3, COLOR.polvo, { dib: DIBUJO.humo, a: 0.3, b: 0.7, cae: 0, roce: 4, vive: 0.5, fuerza: 0.45 }); this.suena('mazazo', 0.5, e.x, e.z, 0.8, 0.05); } break; }
			case 'prende': { const g = JUEGOS[LISTA_JUEGOS[e.b]]; for (let i = 0; i < 4; i++) setTimeout(() => f.onda(e.x, e.z, Math.min(6, e.u) * (0.4 + i * 0.2), COLORES[i], 0.6), i * 110); f.estallar(36, e.x, 2, e.z, 7, COLOR.oro, { dib: DIBUJO.estrella, a: 0.15, suma: 0.9, cae: 3, vive: 1 }); f.luz(e.x, 2.2, e.z, COLOR.oro, 13, 0.6); this.suena('prende', yo ? 0.95 : 0.8, e.x, e.z, 1, 0); if (yo) this.avisarGrande(g.nombre, g.que); break; }
			case 'apaga': this.suena('apaga', 0.7, e.x, e.z, 1, 0); break;
			case 'juegolisto': f.estallar(10, e.x, 2.4, e.z, 2.4, COLOR.oro, { dib: DIBUJO.estrella, a: 0.12, suma: 0.9, cae: 1, vive: 0.8 }); this.suena('campanita', 0.45, e.x, e.z, 1.2); break;
			case 'corcho': f.trazo([e.x, e.y, e.z], [e.u, 1.1, e.w], 0.05, [1, 0.86, 0.62], 0.1, 0.5); f.chispa(e.x, e.y, e.z, 0, 0, 0, COLOR.oro, { dib: DIBUJO.estrella, a: 0.36, suma: 1, vive: 0.06, cae: 0 }); this.suena('corcho', 0.5, e.x, e.z, 0.9 + Math.random() * 0.2, 0.05); break;
			case 'llora': f.onda(e.x, e.z, e.u * 1.1, [1, 0.36, 0.62], 0.7); f.onda(e.x, e.z, e.u * 0.7, [0.6, 0.88, 1], 0.55); f.estallar(34, e.x, 2.6, e.z, 11, [0.6, 0.88, 1], { dib: DIBUJO.bola, a: 0.13, b: 0.04, suma: 0.6, cae: 5, vive: 0.9 }); f.luz(e.x, 2, e.z, [1, 0.36, 0.62], 15, 0.5); this.suena('llanto', 1, e.x, e.z, 1, 0); this.sacudir(0.55, e.x, e.z); break;
			case 'zarpa': this.suena(e.b ? 'chilla' : 'zarpa', 0.42, e.x, e.z, e.b ? 1 : 0.85 + (e.a % 5) * 0.08, 0.09); break;
			case 'mejora': if (yo) { this.suena('mejora', 0.8); f.estallar(14, this.yo.x, 1, this.yo.z, 3.4, COLOR.violeta, { a: 0.12, suma: 0.9, cae: -3, vive: 0.8, dib: DIBUJO.estrella }); } break;
			case 'vacio': if (yo) this.suena('vacio', 0.6); break;
			case 'recarga': this.suena('recarga', yo ? 0.7 : 0.3, yo ? undefined : this.p.jugadores.find((q) => q.id === e.a)?.x, 0); break;
			case 'nope': if (yo) this.suena('nope', 0.6); break;
			case 'nube': { const [c, s, v, t] = NUBES[e.b]; f.onda(e.x, e.z, e.u * 1.1, c, 0.5); if (e.b !== 3) f.luz(e.x, 0.8, e.z, c, 6, 0.4); this.suena(s, v, e.x, e.z, t, 0.12); break; }
			case 'red': f.onda(e.x, e.z, e.u * 1.05, [0.95, 0.88, 0.68], 0.45); f.onda(e.x, e.z, e.u * 0.6, AGUA, 0.55); f.estallar(12, e.x, 0.3, e.z, 4, COLOR.polvo, { dib: DIBUJO.humo, a: 0.25, b: 0.6, cae: 0, roce: 4, vive: 0.4, fuerza: 0.4 }); this.redes.push({ x: e.x, z: e.z, r: e.u, t: 0 }); this.suena('red', 0.8, e.x, e.z, 1, 0.05); this.sacudir(0.12, e.x, e.z); break;
			case 'ola': f.onda(e.x, e.z, 3, AGUA, 0.4); this.suena('ola', yo ? 1 : 0.7, e.x, e.z, e.b ? 1.15 : 0.85, 0.05); this.sacudir(0.3, e.x, e.z); break;
			case 'sirena': {
				for (let i = 0; i < 3; i++) setTimeout(() => f.onda(e.x, e.z, e.u * (0.5 + i * 0.25), i % 2 ? COLOR.oro : COLOR.rojo, 0.6), i * 140); f.luz(e.x, 1.6, e.z, COLOR.rojo, 13, 0.7); f.estallar(12, e.x, 1.5, e.z, 5, COLOR.rojo, { dib: DIBUJO.estrella, a: 0.13, suma: 0.9, cae: 0, vive: 0.5 }); this.suena('sirena', yo ? 0.8 : 0.65, yo ? undefined : e.x, e.z, 1, 0); if (yo) this.sacudir(0.12); break;
			}
			case 'sazon': f.onda(e.x, e.z, e.u, COLOR.naranja, 0.6); f.onda(e.x, e.z, e.u * 0.6, COLOR.oro, 0.7); f.luz(e.x, 1.4, e.z, COLOR.naranja, 11, 0.5); f.estallar(30, e.x, 1.3, e.z, 6, COLOR.naranja, { a: 0.1, b: 0.04, suma: 0.7, cae: 4, vive: 0.9 }); f.estallar(16, e.x, 1.6, e.z, 4, COLOR.verde, { dib: DIBUJO.petalo, a: 0.14, cae: 3, vive: 1 }); this.suena('sazon', yo ? 0.9 : 0.7, yo ? undefined : e.x, e.z, 1, 0); break;
			case 'hielo': f.estallar(10, e.x, e.y, e.z, 4, [0.75, 0.95, 1], { dib: DIBUJO.tierra, a: 0.12, b: 0.05, suma: 0.5, cae: 8, vive: 0.6 }); f.onda(e.x, e.z, 1.3, [0.75, 0.95, 1], 0.35); this.suena('vidrio', 0.55, e.x, e.z, 1.35, 0.05); break;
			case 'frasco': this.suena('zumba', yo ? 0.5 : 0.3, yo ? undefined : e.x, e.z, 1.5); break;
			case 'revienta': { if (e.b === 3) { f.onda(e.x, e.z, e.u * 1.2, COLOR.naranja, 0.45); f.mancha(e.x, e.z, 2.4, [0.08, 0.05, 0.1], 9); f.estallar(26, e.x, 0.6, e.z, 9, COLOR.naranja, { dib: DIBUJO.llama, a: 0.6, b: 0.1, suma: 0.9, vive: 0.6, cae: -1 }); f.estallar(14, e.x, 0.8, e.z, 5, COLOR.polvo, { dib: DIBUJO.humo, a: 0.8, b: 2, cae: -1, roce: 3, vive: 1.1, fuerza: 0.5 }); f.luz(e.x, 1.2, e.z, COLOR.naranja, 13, 0.45); this.suena('yunque', 1, e.x, e.z, 1.25, 0); this.sacudir(0.8, e.x, e.z); break; }
				if (e.b === 4) { f.onda(e.x, e.z, e.u * 1.15, COLOR.naranja, 0.45); f.mancha(e.x, e.z, 1.6, [0.3, 0.16, 0.08], 7); f.estallar(24, e.x, 0.4, e.z, 7.5, COLOR.naranja, { a: 0.14, cae: 12, vive: 0.8, dib: DIBUJO.tierra }); f.estallar(12, e.x, 0.5, e.z, 6, COLOR.oro, { a: 0.12, suma: 0.8, dib: DIBUJO.estrella, vive: 0.5 }); f.luz(e.x, 1, e.z, COLOR.naranja, 11, 0.35); this.suena('mazote', 0.9, e.x, e.z, 1.2, 0.04); this.suena('rota', 0.6, e.x, e.z, 1.5, 0.04); this.sacudir(0.3, e.x, e.z); break; }
				const c = e.b === 2 ? COLOR.oro : e.b === 5 ? COLOR.naranja : COLOR.verde; f.onda(e.x, e.z, e.u * 1.1, c, 0.35); f.estallar(e.b === 2 ? 12 : 10, e.x, e.y + 0.2, e.z, 5.5, c, { a: 0.11, suma: 0.8, vive: 0.45, dib: e.b === 2 ? DIBUJO.estrella : DIBUJO.bola }); f.estallar(6, e.x, e.y + 0.2, e.z, 3, e.b === 2 ? COLOR.polvo : COLOR.verde, { dib: DIBUJO.humo, a: 0.3, b: 1, cae: -0.3, roce: 4, vive: 0.5, fuerza: 0.35 }); f.luz(e.x, 0.9, e.z, c, 7, 0.25); this.suena(e.b === 2 ? 'mazote' : e.b === 5 ? 'sazon' : 'vidrio', e.b === 5 ? 0.5 : 0.7, e.x, e.z, e.b === 2 ? 1.4 : e.b === 5 ? 1.3 : 1, 0.04); this.sacudir(0.12, e.x, e.z); break; }
			case 'cura': { const q = this.p.jugadores.find((o) => o.id === e.a); if (!q) break; f.numero(q.x, 1.9, q.z, e.b, COLOR.verde, 0.8); f.estallar(4, q.x, 0.9, q.z, 1.8, COLOR.verde, { dib: DIBUJO.cruz, a: 0.13, b: 0.08, cae: -2, suma: 0.6, vive: 0.7, gira: 0, ang: 0 }); this.suena('cura', yo ? 0.45 : 0.25, yo ? undefined : q.x, q.z, 1, 0.3); break; }
			case 'brinca': f.trazo([e.x, e.y, e.z], [e.u, 1.1, e.w], 0.04, armaDe(this.p.jugadores.find((o) => o.id === e.a) ?? this.yo).tipo === 'lanza' ? COLOR.verde : COLOR.oro, 0.14, 0.4); this.suena('clan', 0.35, e.u, e.w, 1.6, 0.06); break;
			case 'eco': f.onda(e.x, e.z, 2.6, COLOR.violeta, 0.3); for (let i = 0; i < 5; i++) { const g = e.u + (i - 2) * 0.35; f.chispa(e.x - Math.sin(g) * 1.6, 1.1, e.z - Math.cos(g) * 1.6, -Math.sin(g) * 2, 0, -Math.cos(g) * 2, COLOR.violeta, { dib: DIBUJO.petalo, a: 0.36, b: 0.1, suma: 0.8, cae: 0, vive: 0.28 }); } this.suena('zumbon', 0.35, e.x, e.z, 1.4); break;
			case 'aviva': this.llama = 1.25; f.estallar(5, e.x, 2.3, e.z, 1.6, COLOR.violeta, { dib: DIBUJO.llama, a: 0.24, b: 0.05, cae: -2.4, suma: 0.9, vive: 0.6, gira: 0 }); break;
			case 'terca': f.onda(e.x, e.z, 5.5, COLOR.oro, 0.5); f.luz(e.x, 1.2, e.z, COLOR.oro, 9, 0.3); this.suena('mazote', 0.9, e.x, e.z, 1.2); this.sacudir(0.35, e.x, e.z); if (yo) this.avisarGrande('¡Terca!', ''); break;
			case 'altar': if (e.b) { f.onda(e.x, e.z, 9, COLOR.violeta, 0.9); f.onda(e.x, e.z, 5, COLOR.oro, 0.6); f.luz(e.x, 2, e.z, COLOR.violeta, 16, 0.8); f.estallar(40, e.x, 1.4, e.z, 6, COLOR.oro, { dib: DIBUJO.petalo, a: 0.18, b: 0.1, cae: 2, roce: 2, vive: 1.6 }); this.suena('levanta', 1); this.sacudir(0.25, e.x, e.z); if (e.a > 7) this.avisarGrande('El farol está en su sitio', this.p.muertos.some((q) => esJefe(q.clase)) ? `Falta ${this.jefe}` : ''); } else this.suena('campanita', 0.6, e.x, e.z); break;
			case 'toma': f.onda(e.x, e.z, 1.8, COLOR.violeta, 0.4); this.suena('mejora', yo ? 0.7 : 0.4, e.x, e.z, e.b === 1 ? 1.2 : 0.8); if (yo && e.b === 1) this.avisarGrande('Llevas el farol', 'No puedes pelear, pero sí alzarlo'); else if (yo && !e.b) this.avisarGrande('Lo lleva el vecino', ''); break;
			case 'fogon': this.marcha.alzar(); f.onda(e.x, e.z, e.u * 1.15, COLOR.violeta, 0.5); f.luz(e.x, 2, e.z, COLOR.violeta, 15, 0.45); f.estallar(22, e.x, 1.9, e.z, 8, COLOR.violeta, { dib: DIBUJO.llama, a: 0.3, b: 0.06, suma: 0.9, vive: 0.5, cae: -1 }); this.suena('levanta', 0.9, e.x, e.z, 1.3); this.sacudir(0.3, e.x, e.z); break;
			case 'esquiva': this.suena('esquiva', yo ? 0.7 : 0.4, e.x, e.z); f.estallar(6, e.x, 0.2, e.z, 2, COLOR.polvo, { dib: DIBUJO.humo, a: 0.25, b: 0.6, cae: 0, roce: 4, vive: 0.4, fuerza: 0.45 }); break;
		}
	}
	private alarma() { if (this.aviso > 0) return; this.aviso = 9 * TICS; if (Math.hypot(this.yo.x - this.p.farol.x, this.yo.z - this.p.farol.z) > 7) this.avisarGrande('¡El farol!', 'Le están apagando la llama'); }
	/** Se vuelve pétalos, y la lucecita sube. */
	private deshacer(c: Cadaver) {
		const f = this.efectos, g = esJefe(c.clase), b = enHueso(c.huesos, H.torso, 0, 0.2, 0);
		f.estallar(g ? 60 : 11, b[0], b[1] + 0.1, b[2], g ? 5 : 2.6, COLOR.naranja, { dib: DIBUJO.petalo, a: 0.17, b: 0.12, cae: 1.6, roce: 2.6, vive: 1.3 }, 0, 0, 0.8); f.estallar(g ? 30 : 4, b[0], b[1] + 0.1, b[2], 2.2, COLOR.violeta, { dib: DIBUJO.petalo, a: 0.15, b: 0.1, cae: 1.2, roce: 2.6, vive: 1.4 }, 0, 0, 0.8);
		f.chispa(b[0], b[1] + 0.2, b[2], 0, 1.4, 0, COLOR.violeta, { dib: DIBUJO.llama, a: g ? 1 : 0.34, b: 0.1, suma: 1, cae: -1.4, vive: 1.3, gira: 0, ang: 0 });
	}

	// ── Cámara ────────────────────────────────────────────────────────────────────────────────────
	private camara(dt: number, k: number) {
		const c = this.cam;
		if (this.quieta && this.muestra) { this.retratar(dt); return; }
		if (this.quieta) {
			const parado = this.pintor.alto > this.pintor.ancho, s = VITRINA[this.ajustes.oficio], d = parado ? 5.4 : 3.9, r = this.ajustes.temblor ? Math.sin(this.t * 0.22) * 0.05 : 0;
			c.x = hacia(c.x, (parado ? topar(s * 0.72, s - 0.45, s + 0.45) : topar(s * 0.6 - 1.05, s - 1.7, s - 0.5)) + r * 6, 3, dt); c.y = hacia(c.y, parado ? 1.5 : 1.42, 3, dt); c.z = hacia(c.z, 5.4 + d, 3, dt); c.giro = hacia(c.giro, r, 3, dt); c.alza = hacia(c.alza, parado ? -0.13 : -0.03, 3, dt); c.fov = parado ? 1.15 : 0.92; c.ladeo = 0; return;
		}
		const j = this.yo, a = this.antes.get(j.id), e = this.linea?.desvio, x = (a ? mezclar(a.x, j.x, k) : j.x) + (e?.x ?? 0), z = (a ? mezclar(a.z, j.z, k) : j.z) + (e?.z ?? 0), g = this.controles.giro, al = this.controles.alza, parado = this.pintor.alto > this.pintor.ancho;
		const lejos = (parado ? 5.4 : 4.5) + (this.p.fase === 'pelea' && this.p.muertos.some((q) => esJefe(q.clase)) ? 1 : 0) + (this.construye ? 0.8 : 0), lado = parado ? 0.3 : 0.62;
		// La altura sigue a la mirada: hacia abajo sube la cámara, hacia arriba se acuesta.
		const ox = x + Math.cos(g) * lado, oz = z - Math.sin(g) * lado, oy = 1.72, ca = Math.cos(al - 0.1), sa = Math.sin(al - 0.1), dx = Math.sin(g) * ca, dy = -sa, dz = Math.cos(g) * ca;
		let d = lejos; const q = this.mundo.rayo(x, oy, z, (ox - x) / lado, 0, (oz - z) / lado, lado + 0.2).caja ? 0.05 : 1, bx = mezclar(x, ox, q), bz = mezclar(z, oz, q);
		const t = this.mundo.rayo(bx, oy, bz, dx, dy, dz, lejos + 0.3); if (t.d < lejos + 0.3) d = Math.max(0.7, t.d - 0.3);
		this.lejos = d < this.lejos ? hacia(this.lejos, d, 26, dt) : hacia(this.lejos, d, 5, dt);
		c.x = bx + dx * this.lejos; c.y = Math.max(0.25, oy + dy * this.lejos + 0.12); c.z = bz + dz * this.lejos;
		this.susto = Math.max(0, this.susto - dt * 2.1); this.patada = hacia(this.patada, 0, 14, dt);
		const s = this.ajustes.temblor ? this.susto ** 2 : 0, n = (v: number) => Math.sin(this.t * 47 + v * 9) * 0.6 + Math.sin(this.t * 83 + v * 5) * 0.4;
		c.giro = g + n(1) * s * 0.05; c.alza = al + n(2) * s * 0.05 + this.patada * 0.006; c.ladeo = n(3) * s * 0.06; c.x += n(4) * s * 0.16; c.y += n(5) * s * 0.14;
		c.fov = (parado ? 1.24 : 1.08) + (this.ajustes.temblor ? this.patada * 0.012 : 0) + (j.esquive > 0 ? 0.03 : 0); oir(x, 1.5, z, g);
	}

	// ── Dibujo ────────────────────────────────────────────────────────────────────────────────────
	private actor(id: number, x: number, z: number, giro: number): Actor { let a = this.actores.get(id); if (!a) { a = { x, z, giro, mira: giro, fase: (id * 1.7) % 6, corre: 0, dx: 0, dz: -1, b: huesosNuevos(), arma: new Float32Array(6), duele: 0, golpe: 0, tras: 0, tiro: 0, visto: 0, tumba: 0, atacando: 0, paso: 0 }; this.actores.set(id, a); } a.visto = this.cuadro; return a; }
	/** Acerca el muñeco a donde está de verdad y saca de ahí cómo camina. */
	private seguir2(a: Actor, id: number, x: number, z: number, vx: number, vz: number, k: number, dt: number, zancada: number, tope: number) {
		const q = this.antes.get(id); if (q && Math.hypot(q.x - x, q.z - z) < 2 && !this.quieta) { a.x = mezclar(q.x, x, k); a.z = mezclar(q.z, z, k); } else { a.x = x; a.z = z; }
		if (this.linea && id === this.yo.id) { a.x += this.linea.desvio.x; a.z += this.linea.desvio.z; }
		const v = Math.hypot(vx, vz); a.corre = hacia(a.corre, topar(v / tope, 0, 1), 12, dt); a.fase += v * dt * zancada;
		if (v > 0.3) { const s = Math.sin(a.giro), c = Math.cos(a.giro), lx = (vx * c - vz * s) / v, lz = (vx * s + vz * c) / v; a.dx = hacia(a.dx, lx, 12, dt); a.dz = hacia(a.dz, lz, 12, dt); }
		a.duele = Math.max(0, a.duele - dt * 5); a.golpe = Math.max(0, a.golpe - dt * 9); a.tiro = Math.max(0, a.tiro - dt * 11); if (a.tras > 0) a.tras = Math.min(1, a.tras + dt * 3.4); if (a.tras >= 1) a.tras = 0;
	}
	/** Las redes que acaban de caer: se abren, tocan el piso y se cierran. */
	private rumbo = new Map<number, number>(); private redes: { x: number; z: number; r: number; t: number }[] = [];
	private poner(m: Float32Array, i: number) { const b = this.suelta(i); for (let n = 0; n < HUESOS; n++) b.set(m, n * 16); return b; }
	private suelta(i: number) { let b = this.sueltas[i]; if (!b) { b = new Float32Array(HUESOS * 16); this.sueltas[i] = b; } return b; }
	private figuras: Figura[] = [];
	private dibujar(dt: number, k: number) {
		const p = this.p, l = this.figuras, m = this.mallas, f = this.efectos, menu = this.quieta; l.length = 0; this.piso.n = this.chispas.n = 0; let sueltas = 0;
		l.push({ malla: m.plaza, huesos: this.pintor.quieta, paleta: BLANCA, x: 0, z: 0, r: 999 });
		for (const j of p.jugadores) {
			if (j.fuera || (menu && this.muestra && this.muestra !== 'final' && (this.muestra !== 'ropa' || j.oficio !== this.ajustes.oficio))) continue;
			const a = this.actor(j.id, j.x, j.z, j.giro); this.seguir2(a, j.id, j.x, j.z, j.vx, j.vz, k, dt, 1.75, 5);
			if (j.accion || j.enfria > 0 || a.tiro > 0) a.atacando = 0.5; else a.atacando = Math.max(0, a.atacando - dt);
			// Al andar mira por donde va; al pelear, hacia donde apunta.
			const v = Math.hypot(j.vx, j.vz), w = armaDe(j), libre = !a.atacando && v > 0.8 && (w.tipo !== 'tiro' || j.recarga > 0 || v > 4), meta = menu || !libre ? j.giro : Math.atan2(-j.vx, -j.vz), dg = Math.atan2(Math.sin(meta - a.giro), Math.cos(meta - a.giro)); a.giro += dg * (1 - Math.exp(-(a.atacando ? 30 : 13) * dt)); if (menu) a.giro = this.muestra === 'ropa' ? this.gira : j.giro;
			a.tumba = hacia(a.tumba, j.derribo > 0 ? 1 : 0, 9, dt);
			const g = j.accion >= 1 && j.accion <= 3 ? golpesDe(j)[Math.min(j.accion, golpesDe(j).length) - 1] : null;
			posarPersona({ oficio: j.oficio, lleva: j.equipo.arma, x: a.x, y: 0, z: a.z, giro: a.giro, alza: menu ? 0 : j.alza, t: this.t + j.id * 3, fase: a.fase, corre: a.corre, dx: a.dx, dz: a.dz, accion: j.accion, at: j.at + (j.congela ? 0 : k), pega: g?.pega ?? 0, dura: g?.dura ?? 0, esquive: j.esquive / ESQUIVE.dura, ex: j.ex, ez: j.ez, tumbado: a.tumba > 0.02 ? a.tumba : 0, tiro: a.tiro, recarga: j.recarga > 0 ? 1 - j.recarga / recarga(j) : 0, duele: a.duele, arma: a.arma, dt, vitrina: menu, carga: carga(p, j) ? this.marcha.alto() : undefined }, a.b);
			const cerca = j === this.yo && !menu && this.lejos < 1.5 ? 0.35 : 1;
			const cuerpo = generoDe(j.oficio, j.equipo.ropa), fig = { huesos: a.b, paleta: paletaDe(j.oficio, cuerpo, j.equipo.ropa?.traje), x: a.x, z: a.z, golpe: a.golpe, entera: cerca, tinte: menu && !this.muestra && j.oficio !== this.ajustes.oficio ? ([0.02, 0.015, 0.06, 0.62] as const) : undefined };
			l.push({ malla: m.persona[j.oficio][cuerpo], ...fig }); if (j.equipo.ropa?.espalda) l.push({ malla: m.espalda[j.equipo.ropa.espalda], ...fig }); if (!carga(p, j)) l.push({ malla: m.arma[j.equipo.arma], ...fig }); plano(this.piso, a.x, 0.02, a.z, 0.62, 0.62, 0, DIBUJO.sombra, NEGRO, 0.55, 0);
			if (!menu) { this.estela(j, a); if (a.corre > 0.5 && j.esquive <= 0) { const n = Math.floor(a.fase / Math.PI); if (n !== a.paso) { a.paso = n; sonar('paso', j === this.yo ? 0.16 : 0.1, j === this.yo ? undefined : { x: a.x, y: 0, z: a.z }); } } if (j !== this.yo) plano(this.piso, a.x, 0.025, a.z, 0.7, 0.7, this.t, DIBUJO.aro, j.oficio === 'herrera' ? COLOR.oro : j.oficio === 'curandera' ? COLOR.verde : j.oficio === 'pescador' ? AGUA : j.oficio === 'bombera' ? COLOR.rojo : j.oficio === 'cocinero' ? COLOR.naranja : COLOR.cian, 0.4, 1); if (j.escudo > 0) { plano(this.piso, a.x, 0.03, a.z, 1.15, 1.15, -this.t * 3, DIBUJO.aro, COLOR.rojo, 0.75, 1); if (this.cuadro % 26 === 0) f.onda(a.x, a.z, 3, COLOR.rojo, 0.55); } if (j.sazon > 0 && this.cuadro % 5 === 0) f.chispa(a.x + (Math.random() - 0.5) * 0.7, 0.4 + Math.random() * 1.2, a.z + (Math.random() - 0.5) * 0.7, 0, 0.8, 0, COLOR.naranja, { a: 0.1, b: 0.03, suma: 0.9, cae: -0.8, vive: 0.6 }); if (j.derribo > 0) plano(this.piso, a.x, 0.03, a.z, 1.9, 1.9, this.t * 0.5, DIBUJO.aro, COLOR.violeta, 0.4 + 0.3 * Math.sin(this.t * 6), 1); }
		}
		for (const z of p.muertos) {
			const d = MUERTOS[z.clase], a = this.actor(z.id, z.x, z.z, z.giro), quieto = z.aturde > 0 || z.congela > 0 || z.sale > 0; this.seguir2(a, z.id, z.x, z.z, quieto ? 0 : z.vx, quieto ? 0 : z.vz, k, dt, esJefe(z.clase) ? 1.15 : z.clase === 'apurao' ? 1.9 : 2.15, d.paso * 0.8);
			const dg = Math.atan2(Math.sin(z.giro - a.giro), Math.cos(z.giro - a.giro)); a.giro += dg * (1 - Math.exp(-16 * dt));
			if (z.ataca > 0) a.atacando = 1; else if (a.atacando) { a.atacando = 0; a.tras = 0.01; }
			const v = Math.hypot(z.vx, z.vz) || 1, s = Math.sin(a.giro), c = Math.cos(a.giro), talla = d.alto / (z.clase === 'apurao' ? 1.5 : esJefe(z.clase) ? 1.86 : 1.75) * (esJefe(z.clase) ? 1 : 0.95 + (z.id % 7) * 0.017), sopla = z.clase === 'soplon' && v < 0.2 && Math.hypot(z.x - p.farol.x, z.z - p.farol.z) < 6.5 && !quieto && z.ataca <= 0 ? ((z.brinca % 24) + k) / 24 : undefined;
			const pr = z.furia ? 1.28 : 1, avisa = z.plan === 1 ? 44 : z.plan === 2 ? 56 : z.plan === 3 ? 40 : 58;
			posarMuerto({ clase: z.clase, x: a.x, z: a.z, giro: a.giro, t: this.t, id: z.id, talla, fase: a.fase, corre: a.corre, sale: z.sale > 0 ? topar((z.sale - k) / (esJefe(z.clase) ? 110 : 42), 0, 1) : 0, ataca: z.ataca > 0 ? topar(1 - (z.ataca - k) / d.avisa, 0, 1) : 0, tras: a.tras, aturde: z.aturde, duele: a.duele, dirX: (z.vx * c - z.vz * s) / v, dirZ: (z.vx * s + z.vz * c) / v, cae: 0, flota: a.tumba > 0.5, alto: z.clase === 'globero' ? a.tumba * (GLOBOS.alto + Math.sin(this.t * 1.7 + z.id) * 0.1) : z.clase === 'tuli' && z.plan === 2 ? Math.sin(topar(((z.pt + k) / (avisa / pr) - SALTO.sube) / (1 - SALTO.sube), 0, 1) * Math.PI) * 4.5 : 0, rueda: 0, sopla, plan: z.plan, pt: z.plan ? (z.pt + k) / (avisa / pr) : 0, rendido: z.rendido }, a.b);
			if (z.clase === 'globero') { a.tumba = hacia(a.tumba, z.globos > 0 && z.sale <= 0 ? 1 : 0, z.globos > 0 ? 3 : 9, dt); if (z.globos > 0 && z.sale <= 0) { const h = enHueso(a.b, H.manoD, 0, -0.3, 0); this.ruedo.racimo(l, { cam: this.cam, t: this.t, piso: this.piso, chispas: this.chispas, efectos: f, blanca: BLANCA, cuadro: this.cuadro }, z.id, z.globos, h[0], h[1], h[2], a.giro, a.golpe); } }
			const pal = paletaMuerto(z.clase, z.id), frio = menu && this.sombra ? ([0.03, 0.02, 0.08, 0.97] as const) : z.hielo > 0 ? ([0.72, 0.94, 1, 0.72] as const) : z.quema > 0 ? ([1, 0.42, 0.08, 0.3 + 0.12 * Math.sin(this.t * 19 + z.id)] as const) : z.dormido > 0 ? ([0.42, 0.3, 1, 0.45] as const) : z.veneno > 0 ? ([0.35, 1, 0.3, 0.28] as const) : z.moja > 0 && z.red <= 0 ? ([0.25, 0.6, 1, 0.26] as const) : z.aturde > 20 ? ([0.3, 0.8, 1, 0.12 + 0.1 * Math.sin(this.t * 30)] as const) : z.furia ? ([1, 0.2, 0.1, 0.1 + 0.05 * Math.sin(this.t * 7)] as const) : undefined, fig = { huesos: a.b, paleta: pal, x: a.x, z: a.z, golpe: a.golpe, tinte: frio, r: d.alto + 1 };
			if (z.oculto) { // Hecho mata: solo lo delatan los ojos y que a ratos se mueve.
				const q = Math.sin(this.t * 1.7 + z.id) > 0.75 ? Math.sin(this.t * 31) * 0.035 : 0; l.push({ malla: m.mata, huesos: this.poner(giroXYZ(a.x, 0, a.z, q, a.giro, q), sueltas++), paleta: BLANCA, x: a.x, z: a.z, golpe: a.golpe, r: 2 }); continue;
			}
			l.push({ malla: m.muerto[z.clase], ...fig }); if (z.clase === 'pala' || z.clase === 'capitan') l.push({ malla: z.clase === 'pala' ? m.pala : m.ancla, ...fig });
			if (z.clase === 'tamborero' && z.sale <= 0 && !quieto) { const q = (this.t * 1.5 + z.id * 0.3) % 1; plano(this.piso, a.x, 0.026, a.z, 0.7 + 2.2 * q, 0.7 + 2.2 * q, this.t * 0.3, DIBUJO.aro, COLOR.rojo, 0.8 * (1 - q), 0.8); if (this.cuadro % 11 === 0) f.chispa(a.x + (Math.random() - 0.5) * 0.6, 1.3, a.z + (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 1.2, 1.4, (Math.random() - 0.5) * 1.2, COLOR.oro, { dib: DIBUJO.estrella, a: 0.12, b: 0.04, suma: 0.8, cae: 1, vive: 0.6 }); } else if (z.sale <= 0 && !quieto && aRitmo(p, z)) plano(this.piso, a.x, 0.03, a.z, 0.62 + 0.12 * Math.sin(this.t * 13), 0.62 + 0.12 * Math.sin(this.t * 13), 0, DIBUJO.aro, COLOR.rojo, 0.75, 1);
			if (z.clase === 'toldero' && z.sale <= 0 && !quieto) plano(this.piso, a.x, 0.026, a.z, TOLDO.radio, TOLDO.radio, this.t * 0.2, DIBUJO.aro, COLOR.oro, 0.32, 0.8); if (z.lapida > 0) l.push({ malla: m.escudo, ...fig });
			if (z.sale <= 0) plano(this.piso, a.x, 0.02, a.z, d.radio * 1.7, d.radio * 1.7, 0, DIBUJO.sombra, NEGRO, 0.5, 0);
			if (z.red > 0) { const j = d.radio * 1.45 + 0.06 * Math.sin(this.t * 14 + z.id); l.push({ malla: m.malla, huesos: this.poner(escala(giroXYZ(a.x, 0.05, a.z, 0, z.id, 0), j, d.alto * 0.98, j), sueltas++), paleta: BLANCA, x: a.x, z: a.z, r: 3 }); }
			if (z.moja > 0 && (this.cuadro + z.id) % 16 === 0) f.chispa(a.x + (Math.random() - 0.5) * 0.5, 0.5 + Math.random() * d.alto * 0.6, a.z + (Math.random() - 0.5) * 0.5, 0, 0, 0, AGUA, { dib: DIBUJO.bola, a: 0.07, b: 0.03, cae: 8, vive: 0.4 });
			if (z.hielo > 0 && (this.cuadro + z.id) % 9 === 0) f.chispa(a.x + (Math.random() - 0.5) * 0.7, 0.4 + Math.random() * d.alto * 0.7, a.z + (Math.random() - 0.5) * 0.7, 0, -0.2, 0, [0.85, 0.97, 1], { dib: DIBUJO.humo, a: 0.16, b: 0.4, cae: 0.3, vive: 0.7, fuerza: 0.4 });
			// A quién va detrás: de la Sirena, una marca roja; de la Carnada, una naranja.
			if (z.llama > 0 && z.hielo <= 0) sprite(this.chispas, a.x, d.alto + 0.32 + Math.sin(this.t * 7 + z.id) * 0.05, a.z, 0.17, z.tras < 0 ? DIBUJO.bola : DIBUJO.estrella, this.cam, z.tras < 0 ? COLOR.naranja : COLOR.rojo, 0.95, 0.6);
			if (z.quema > 0 && (this.cuadro + z.id) % 7 === 0) f.chispa(a.x + (Math.random() - 0.5) * 0.4, 0.6 + Math.random() * d.alto * 0.5, a.z + (Math.random() - 0.5) * 0.4, 0, 0.8, 0, COLOR.naranja, { dib: DIBUJO.llama, a: 0.26, b: 0.05, cae: -1.6, suma: 0.9, vive: 0.5, gira: 0, ang: 0 });
			if (z.dormido > 0) for (let i = 0; i < 2; i++) { const q = (this.t * 0.6 + i * 0.5 + z.id * 0.3) % 1; sprite(this.chispas, a.x + 0.2 + q * 0.25, d.alto + 0.1 + q * 0.6, a.z, 0.1 + q * 0.09, DIBUJO.bola, this.cam, [0.7, 0.62, 1], 0.8 * (1 - q), 0.6); }
			if (z.rendido > 0) for (let i = 0; i < 3; i++) sprite(this.chispas, a.x + Math.cos(this.t * 3 + i * 2.1) * 0.8, 2.6, a.z + Math.sin(this.t * 3 + i * 2.1) * 0.8, 0.2, DIBUJO.estrella, this.cam, COLOR.oro, 1, 1);
			// Solo quien ya recibió algo lleva barrita, y no el jefe, que tiene la suya arriba.
			if (z.vida < z.vidaMax && !esJefe(z.clase) && p.t - z.dolio < 130) this.barrita(a.x, d.alto + 0.28, a.z, z.vida / z.vidaMax, 0.36, [1, 0.42, 0.42]);
		}
		for (const c of this.cuerpos) {
			const d = MUERTOS[c.clase], fin = topar((c.dura - c.t) / 0.4, 0, 1);
			posarMuerto({ clase: c.clase, x: c.x, z: c.z, giro: c.giro, t: this.t, id: c.id, talla: d.alto / (c.clase === 'apurao' ? 1.5 : 1.8), fase: 0, corre: 0, sale: 0, ataca: 0, tras: 0, aturde: 0, duele: 0, dirX: 0, dirZ: 0, cae: c.cae, alto: c.y, rueda: c.rueda }, c.huesos);
			l.push({ malla: m.muerto[c.clase], huesos: c.huesos, paleta: paletaMuerto(c.clase, c.id), x: c.x, z: c.z, entera: fin, tinte: [0.8, 0.45, 1, (1 - fin) * 0.8], golpe: c.t < 0.07 ? 0.8 : 0 });
		}
		this.marcha.dibujar(p, l, m, { cam: this.cam, t: this.t, piso: this.piso, chispas: this.chispas, efectos: f, blanca: BLANCA }, dt, this.actores.get(p.farol.lleva)?.b ?? null);
		for (const o of p.obras) {
			const b = this.suelta(sueltas++), i = TODAS_OBRAS.indexOf(o.clase), q = o.vida / o.vidaMax, gira = GIRAN.has(o.clase), alto = ALTO_OBRA[o.clase], r = giroXYZ(o.x, 0, o.z, q < 0.5 && i === 0 ? 0.06 : 0, o.g ? Math.PI / 2 : 0, 0); for (let n = 0; n < HUESOS; n++) b.set(r, n * 16);
			if (o.clase === 'reflector') { this.haz(o.x, o.z, o.giro, 0.3); b.set(giroXYZ(o.x, 0, o.z, 0, o.giro, 0), 0); }
			if (gira) b.set(giroXYZ(o.x, 0, o.z, 0, o.giro, 0), 16);
			// El mazo del Martinete cae de golpe y sube despacio.
			if (o.clase === 'martinete') { const d = this.t - (this.mazos.get(o.id) ?? -9), k = d < 0.06 ? d / 0.06 : 1 - Math.min(1, Math.max(0, d - 0.25) / 1.1); b.set(giroXYZ(o.x, -0.82 * k, o.z, 0, 0, 0), 16); }
			const alza = this.construye === RECOGE && o.id === this.recoge;
			l.push({ malla: m.obra[i], huesos: b, paleta: BLANCA, x: o.x, z: o.z, tinte: alza ? [1, 0.85, 0.3, 0.45 + 0.2 * Math.sin(this.t * 9)] : o.carga > 0 && o.clase !== 'hidrante' ? [0.4, 0.9, 1, 0.25 + 0.15 * Math.sin(this.t * 24)] : o.clase === 'trampa' && o.enfria > 0 ? [0.05, 0.03, 0.1, 0.6] : undefined });
			this.animarObra(o);
			if (alto && (q < 0.98 || alza)) this.barrita(o.x, alto, o.z, q, 0.4, [0.55, 0.95, 0.7]);
		}
		this.redes = this.redes.filter((q) => (q.t += dt) < 0.5); for (const q of this.redes) { const a = q.t < 0.12 ? q.t / 0.12 : 1 - (q.t - 0.12) / 0.38, r = q.r * (0.35 + 0.65 * a); l.push({ malla: m.malla, huesos: this.poner(escala(giroXYZ(q.x, 0.02, q.z, 0, q.t * 2, 0), r, 0.35 + 1.1 * (1 - Math.min(1, q.t / 0.2)), r), sueltas++), paleta: BLANCA, x: q.x, z: q.z, r: q.r + 1, entera: Math.min(1, a * 1.6) }); }
		for (const v of p.vuelos) if (v.clase === 5) { // El filazo: una media luna que corre.
			const a = this.antes.get(v.id), x = a ? mezclar(a.x, v.x, k) : v.x, z = a ? mezclar(a.z, v.z, k) : v.z, dx = a ? v.x - a.x : 0, dz = a ? v.z - a.z : 0, g = Math.atan2(-dx, -dz), lx = Math.cos(g), lz = -Math.sin(g);
			for (let i = -4; i <= 4; i++) { const u = i * 0.2, c = Math.abs(i) * 0.09; sprite(this.chispas, x + lx * u + Math.sin(g) * c, 1 + i * 0.05, z + lz * u + Math.cos(g) * c, 0.36 - Math.abs(i) * 0.05, DIBUJO.bola, this.cam, i % 2 ? COLOR.oro : [1, 0.95, 0.8], 0.9 * Math.min(1, v.vive / 8), 1); } if (this.cuadro % 2 === 0) f.chispa(x, 0.9, z, 0, 0.4, 0, COLOR.oro, { a: 0.2, b: 0.04, suma: 0.9, cae: 0, vive: 0.25 });
		} else if (v.clase >= 3) {
			const a = this.antes.get(v.id), x = a ? mezclar(a.x, v.x, k) : v.x, z = a ? mezclar(a.z, v.z, k) : v.z, dx = a ? v.x - a.x : 0, dz = a ? v.z - a.z : 0; let g = this.rumbo.get(v.id) ?? 0; if (Math.hypot(dx, dz) > 0.01) { g = Math.atan2(-dx, -dz); this.rumbo.set(v.id, g); } if (this.rumbo.size > 40) this.rumbo.clear();
			if (v.clase === 3) { l.push({ malla: m.malla, huesos: this.poner(escala(giroXYZ(x, v.y - 0.2, z, -0.9, g + this.t * 9, 0), 0.95, 0.7, 0.95), sueltas++), paleta: BLANCA, x, z, r: 3 }); continue; }
			const s = 0.88 + 0.1 * Math.sin(this.t * 9 + v.id), fin = Math.min(1, v.vive / 9); l.push({ malla: m.ola, huesos: this.poner(escala(giroXYZ(x, -0.1 - 0.9 * (1 - fin), z, 0, g, 0), v.y, s * 1.05, 1.15), sueltas++), paleta: BLANCA, x, z, r: v.y + 1 });
			const lx = Math.cos(g), lz = -Math.sin(g); for (let i = 0; i < 3; i++) { const u = (Math.random() * 2 - 1) * v.y; f.chispa(x + lx * u, 0.9 + Math.random() * 0.5, z + lz * u, -Math.sin(g) * 5 + (Math.random() - 0.5) * 2, 1.5 + Math.random() * 2, -Math.cos(g) * 5 + (Math.random() - 0.5) * 2, [0.85, 0.97, 1], { dib: DIBUJO.bola, a: 0.13, b: 0.03, cae: 11, vive: 0.5 }); } if (this.cuadro % 5 === 0) f.onda(x, z, v.y * 1.1, AGUA, 0.7, DIBUJO.aro, 0.6);
		}
		for (const v of p.vuelos) if (v.clase === 2 && p.jugadores.some((j) => j.id === v.de && j.equipo.arma === 'paila')) {
			const a = this.antes.get(v.id), x = a ? mezclar(a.x, v.x, k) : v.x, z = a ? mezclar(a.z, v.z, k) : v.z; for (let i = 0; i < 4; i++) sprite(this.chispas, x + Math.sin(this.t * 13 + i * 1.7) * 0.14, v.y + Math.cos(this.t * 11 + i * 2.1) * 0.1, z + Math.cos(this.t * 12 + i * 1.3) * 0.14, 0.34 - i * 0.05, DIBUJO.bola, this.cam, i ? COLOR.naranja : COLOR.oro, 0.95, 0.35); f.chispa(x, v.y, z, (Math.random() - 0.5) * 1.5, 0.5, (Math.random() - 0.5) * 1.5, COLOR.naranja, { dib: DIBUJO.bola, a: 0.13, b: 0.03, suma: 0.6, cae: 9, vive: 0.45 });
		} else if (v.clase < 3) { const b = this.suelta(sueltas++), a = this.antes.get(v.id), x = a ? mezclar(a.x, v.x, k) : v.x, z = a ? mezclar(a.z, v.z, k) : v.z, r = v.clase === 2 ? giroXYZ(x, v.y, z, this.t * 14, v.id, 0) : v.clase ? giroXYZ(x, v.y, z, this.t * 7, v.id, 0) : giroXYZ(x, v.y, z, 0.2, this.t * 26, 0); for (let n = 0; n < HUESOS; n++) b.set(r, n * 16); l.push({ malla: v.clase === 2 ? m.frasco : v.clase ? m.piedra : m.herradura, huesos: b, paleta: BLANCA, x, z }); if (!v.clase) f.chispa(x, v.y, z, 0, 0, 0, COLOR.oro, { a: 0.12, suma: 0.9, cae: 0, vive: 0.2 }); else if (v.clase === 2) f.chispa(x, v.y, z, 0, 0, 0, COLOR.verde, { dib: DIBUJO.bola, a: 0.2, b: 0.04, suma: 0.7, cae: 0, vive: 0.28 }); }
		for (const n of p.nubes) this.nube(n);
		this.ruedo.dibujar(p, l, { cam: this.cam, t: this.t, piso: this.piso, chispas: this.chispas, efectos: f, blanca: BLANCA, cuadro: this.cuadro }, dt);
		if (this.mundo.datos.id === 'puerto') this.mar(); if (this.mundo.datos.id === 'cafetal') this.neblina();
		if (this.construye && this.construye < RECOGE && this.pantalla === 'jugando') {
			const q = this.plano, b = this.suelta(sueltas++), c = OBRAS_DE[this.yo.oficio][this.construye - 1], w = OBRAS[c], r = giroXYZ(q.x, 0.01, q.z, 0, GIRAN.has(c) ? this.controles.giro : q.g ? Math.PI / 2 : 0, 0); for (let n = 0; n < HUESOS; n++) b.set(r, n * 16);
			if (c === 'reflector') this.haz(q.x, q.z, this.controles.giro, 0.32); const radio = RADIO_OBRA[c]; if (radio) plano(this.piso, q.x, 0.024, q.z, radio, radio, this.t * 0.2, DIBUJO.aro, q.no ? COLOR.rojo : COLOR.verde, 0.3, 0.8);
			l.push({ malla: m.obra[TODAS_OBRAS.indexOf(c)], huesos: b, paleta: BLANCA, x: q.x, z: q.z, entera: 0.62, tinte: q.no ? [1, 0.2, 0.2, 0.75] : [0.5, 1, 0.8, 0.6], sinSombra: true }); plano(this.piso, q.x, 0.03, q.z, (q.g ? w.d : w.w) * 0.6 + 0.1, (q.g ? w.w : w.d) * 0.6 + 0.1, 0, DIBUJO.cuadro, q.no ? COLOR.rojo : COLOR.verde, 0.22, 0.6);
		}
		for (const o of p.ollas) { const y = 0.5 + Math.sin(this.t * 3 + o.id) * 0.08; sprite(this.chispas, o.x, y, o.z, 0.4, DIBUJO.olla, this.cam, COLOR.blanco, o.t < 180 && o.t % 20 < 8 ? 0.35 : 1, 0); plano(this.piso, o.x, 0.03, o.z, 0.7, 0.7, this.t, DIBUJO.aro, COLOR.verde, 0.5, 1); if (this.cuadro % 14 === 0) f.chispa(o.x, y + 0.4, o.z, 0, 0.5, 0, COLOR.blanco, { dib: DIBUJO.humo, a: 0.14, b: 0.4, cae: 0, vive: 0.8, fuerza: 0.3 }); }
		for (const a of p.avisos) if (a.t > 0) marcar(this.piso, a);
		if (!menu && p.fase === 'prepara') this.flechas();
		// El amanecer se acerca con cada campanada y revienta al ganar.
		const meta = menu ? (this.muestra === 'final' ? 1 : 0) : p.fase === 'gana' ? 1 : p.fase === 'pierde' ? 0 : !total(p) ? (this.sinLuna ? -0.93 : 0) : Math.max(0, (p.oleada - 4) * 0.035); this.alba = hacia(this.alba, meta, p.fase === 'gana' ? 0.7 : 0.4, dt);
		this.fuego(dt); f.dibujar(this.cam, this.piso, this.chispas);
		const e: Escena = { camara: this.cam, t: this.t, alba: this.alba, centro: menu ? { x: 0, z: 2 } : { x: this.yo.x - Math.sin(this.controles.giro) * 5, z: this.yo.z - Math.cos(this.controles.giro) * 5 }, figuras: l, luces: this.luces(), niebla: this.mundo.datos.id === 'cafetal' ? 0.034 * (1 - 0.6 * Math.max(0, this.alba)) : 0, piso: this.piso, chispas: this.chispas, gris: menu ? 0 : hacia(this.gris, p.fase === 'pierde' ? 0.85 : this.yo.derribo > 0 || this.yo.fuera ? 0.6 : 0, 4, dt) };
		this.gris = e.gris; this.pintor.pintar(e);
		if (this.cuadro % 240 === 0) for (const [id, a] of this.actores) if (this.cuadro - a.visto > 200) this.actores.delete(id);
	}
	/** Lo que alumbra un Reflector, dibujado en el piso, con polvo que cruza la luz. */
	private haz(x: number, z: number, g: number, f: number) {
		const n = 8, q = this.piso, [u, v] = uv(DIBUJO.cuadro), p = (i: number, r: number): [number, number] => { const a = g + (i / n - 0.5) * 2 * REFLECTOR.arco; return [x - Math.sin(a) * r, z - Math.cos(a) * r]; };
		for (let i = 0; i < n && !q.lleno; i++) for (const [r0, r1, a0, a1] of [[0.5, 5, f, f * 0.8], [5, REFLECTOR.largo, f * 0.8, 0]]) for (const [w, a] of [[p(i, r0), a0], [p(i + 1, r0), a0], [p(i + 1, r1), a1], [p(i, r1), a1]] as [[number, number], number][]) q.pon(w[0], 0.04, w[1], u + 0.05, v + 0.05, 1, 0.9, 0.62, a, 0.9);
		for (let i = 0; i < 5; i++) { const k = (i * 0.37 + this.t * 0.05) % 1, r = 1.2 + k * 7, a = g + Math.sin(i * 2.4 + this.t * 0.3) * REFLECTOR.arco * 0.8; sprite(this.chispas, x - Math.sin(a) * r, 1.2 + Math.sin(this.t * 0.7 + i * 2) * 0.5, z - Math.cos(a) * r, 0.05, DIBUJO.bola, this.cam, [1, 0.9, 0.62], Math.sin(k * 3.14) * 0.7, 0.9); }
	}
	/** Bancos de neblina bajita que se arrastran entre las matas. Donde alumbra un Reflector, se abre. */
	private neblina() {
		const n = this.medida.nivel === 'baja' ? 10 : 22;
		for (let i = 0; i < n; i++) { const s = (i * 0.618) % 1, u = (i * 0.755) % 1, x = ((s * 46 + this.t * (0.35 + u * 0.3)) % 46) - 23, z = -22 + u * 44 + Math.sin(this.t * 0.16 + i * 2) * 2, c = Math.min(1, (23 - Math.abs(x)) / 5) * topar((Math.hypot(x - this.cam.x, z - this.cam.z) - 4) / 5, 0, 1), luz = this.p.obras.some((o) => o.clase === 'reflector' && Math.hypot(o.x - x, o.z - z) < 8) ? 0.25 : 1; sprite(this.chispas, x, 0.7 + (i % 3) * 0.3, z, 2.6 + (i % 4) * 0.7, DIBUJO.humo, this.cam, [0.5, 0.58, 0.74], 0.2 * c * luz * (1 - Math.max(0, this.alba)), 0); }
	}
	/** Brillos de luna que se mecen en el agua, por los dos lados del muelle. */
	private mar() {
		for (let i = 0; i < 80; i++) { const s = (i * 0.618) % 1, u = (i * 0.755) % 1, b = 0.5 + 0.5 * Math.sin(this.t * (0.7 + s) + i * 2.4), e = i % 2, k = -22 + u * 44 + Math.sin(this.t * 0.3 + i) * 0.6, d = 23 + s * s * 26, x = e ? d : k, z = e ? k : d; plano(this.piso, x, MAR + 0.02, z, 0.6 + s * 2, 0.07 + s * 0.12, 0, DIBUJO.cuadro, i % 5 ? [0.62, 0.6, 1] : [1, 0.76, 0.5], b * 0.75, 0.8); }
	}
	private get jefe() { return MUERTOS[this.p.muertos.find((q) => esJefe(q.clase))?.clase ?? jefeDeOleada(this.p) ?? 'pala'].nombre; }
	private get sinLuna() { return this.p.fase === 'pelea' && oleadaDe(this.p).sena === 'nubarron'; }
	private gris = 0;
	/** Lo que queda en el piso un rato: humo, corro, fuego, miel o corriente. */
	private nube(n: Nube) {
		const f = this.efectos;
		// Candela que viene cayendo: una bola que baja y deja humo.
		if (n.clase === 9) { const q = n.t / n.dura, y = 0.3 + 11 * q; if (q < 0.9) { sprite(this.chispas, n.x, y, n.z, 0.5, DIBUJO.llama, this.cam, COLOR.naranja, 1, 0.9, 0.8); sprite(this.chispas, n.x, y - 0.1, n.z, 0.26, DIBUJO.bola, this.cam, [1, 0.95, 0.7], 1, 1); if (this.cuadro % 3 === 0) f.chispa(n.x, y + 0.4, n.z, 0, 0.5, 0, COLOR.naranja, { dib: DIBUJO.humo, a: 0.3, b: 0.7, cae: 0, vive: 0.6, fuerza: 0.4 }); } return; }
		const [c] = NUBES[n.clase], k = Math.min(1, n.t / 24, (n.dura - n.t) / 8 + 0.2), cada = n.clase === 2 ? 3 : n.clase === 8 ? 4 : n.clase === 3 ? 30 : n.clase === 6 ? 1 : 6, g = Math.random() * 6.28, r = Math.sqrt(Math.random()) * n.r * 0.9, x = n.x + Math.cos(g) * r, z = n.z + Math.sin(g) * r;
		plano(this.piso, n.x, 0.028, n.z, n.r, n.r, 0, n.clase === 3 ? DIBUJO.huella : DIBUJO.bola, c, (n.clase === 3 ? 0.75 : n.clase === 5 ? 0.13 : 0.3) * k, n.clase === 3 ? 0.1 : 0.7);
		if (n.clase !== 3) plano(this.piso, n.x, 0.032, n.z, n.r * 1.05, n.r * 1.05, this.t * (n.clase === 5 ? 0.8 : 0.3), DIBUJO.aro, c, (n.clase === 5 ? 0.9 : 0.4) * k, 1);
		if (n.clase === 5) for (let i = 0; i < 6; i++) { const a = this.t * 0.8 + i * 1.047; sprite(this.chispas, n.x + Math.cos(a) * n.r, 0.35 + Math.sin(this.t * 3 + i) * 0.08, n.z + Math.sin(a) * n.r, 0.2, DIBUJO.petalo, this.cam, c, k, 0.7); }
		if (n.clase === 7) { const q = n.k < 1 ? 0.75 : 1, tiembla = n.t < 45 ? Math.sin(this.t * 40) * 0.05 : 0; this.figuras.push({ malla: this.mallas.plato, huesos: this.poner(escala(giroXYZ(n.x, 0.02 + (n.t < 45 ? Math.abs(tiembla) : 0), n.z, tiembla, this.t * 0.4, 0), q * 1.35, q * 1.35, q * 1.35), 900 + (n.id % 40)), paleta: BLANCA, x: n.x, z: n.z, r: 2, tinte: n.t < 45 ? [1, 0.3, 0.1, 0.35 + tiembla * 5] : undefined }); }
		if (this.cuadro % cada) return;
		if (n.clase === 6) for (let i = 0; i < 3; i++) { // Una pared de agua que sube por la orilla y cae hacia afuera.
			const a = Math.random() * 6.28, R = n.r * (0.9 + Math.random() * 0.1); f.chispa(n.x + Math.cos(a) * R, 0.1, n.z + Math.sin(a) * R, Math.cos(a) * 0.9, 5 + Math.random() * 1.6, Math.sin(a) * 0.9, i ? AGUA : COLOR.blanco, { dib: DIBUJO.bola, a: 0.2, b: 0.07, cae: 11, vive: 0.85, suma: 0.25, fuerza: 0.8 * k }); if (!i && this.cuadro % 4 === 0) f.chispa(n.x + Math.cos(a) * R, 0.5, n.z + Math.sin(a) * R, 0, 0.6, 0, [0.75, 0.92, 1], { dib: DIBUJO.humo, a: 0.6, b: 1.4, cae: -0.2, vive: 0.9, fuerza: 0.22 * k });
		}
		else if (n.clase === 7) f.chispa(n.x + (Math.random() - 0.5) * 0.5, 0.4, n.z + (Math.random() - 0.5) * 0.5, 0, 0.9, 0, [1, 0.85, 0.6], { dib: DIBUJO.humo, a: 0.2, b: 0.8, cae: -0.6, vive: 1.1, fuerza: 0.4 });
		else if (n.clase === 2 || n.clase === 8) f.chispa(x, 0.1, z, 0, 0.6, 0, Math.random() < 0.3 ? COLOR.oro : COLOR.naranja, { dib: DIBUJO.llama, a: 0.42, b: 0.06, cae: -2, suma: 0.85, vive: 0.6, gira: 0, ang: 0 });
		else if (n.clase === 4) f.rayo([x, 0.06, z], [x + Math.random() - 0.5, 0.1 + Math.random() * 0.5, z + Math.random() - 0.5], COLOR.cian, 0.04, 0.14);
		else if (n.clase === 5 || n.clase === 1) f.chispa(x, 0.2, z, 0, 0.9, 0, c, { dib: n.clase === 5 ? DIBUJO.cruz : DIBUJO.humo, a: n.clase === 5 ? 0.12 : 0.3, b: n.clase === 5 ? 0.06 : 0.9, cae: -0.4, suma: 0.4, vive: 0.9, fuerza: n.clase === 5 ? 0.9 : 0.3, gira: 0, ang: 0 });
		else if (n.clase === 0) f.chispa(x, 0.4, z, 0, 0.35, 0, c, { dib: DIBUJO.humo, a: 0.7, b: 1.5, cae: -0.1, vive: 1.1, fuerza: 0.4 });
	}
	private estela(j: Jugador, a: Actor) {
		const w = armaDe(j), l = w.golpes; if (!l && j.oficio !== 'herrera') return; const q = j.accion >= 1 && j.accion <= 3 && l ? l[j.accion - 1].pega : 0, [lejos, cerca] = j.equipo.arma === 'machete' ? [-0.84, -0.3] : j.equipo.arma === 'pison' ? [-1.2, -0.7] : j.equipo.arma === 'sahumerio' ? [-0.9, -0.5] : j.equipo.arma === 'remo' ? [-1.2, -0.75] : j.equipo.arma === 'sarten' ? [-0.92, -0.45] : [-1, -0.42];
		const corta = (q && j.at > q * 0.5 && j.at < q + 8) || (j.accion === 5 && j.at > 14 && j.at < 32), e = this.efectos.estelas.get(j.id) ?? { p: [], c: j.accion === 3 || j.accion === 5 ? COLOR.oro : j.equipo.arma === 'sahumerio' ? COLOR.verde : j.equipo.arma === 'remo' ? AGUA : j.oficio === 'cocinero' ? COLOR.naranja : j.oficio === 'bombera' ? COLOR.rojo : COLOR.violeta };
		if (corta) { const u = enArma(a.b, lejos), v = enArma(a.b, cerca); e.p.unshift([...u, ...v]); if (e.p.length > 11) e.p.pop(); this.efectos.estelas.set(j.id, e); } else if (e.p.length) { e.p.pop(); e.p.pop(); }
	}
	private barrita(x: number, y: number, z: number, k: number, w: number, c: readonly [number, number, number]) {
		const g = this.cam.giro, rx = Math.cos(g), rz = -Math.sin(g), q = this.chispas, u = 0.01, h = 0.035; if (q.lleno) return;
		const tira = (a: number, b: number, e: number, col: readonly [number, number, number], f: number) => { const p = (s: number, t: number) => q.pon(x + rx * s, y + t, z + rz * s, u, u, col[0], col[1], col[2], f, 0); p(a, -e); p(b, -e); p(b, e); p(a, e); };
		tira(-w - 0.03, w + 0.03, h + 0.025, [0.06, 0.04, 0.12], 0.75); tira(-w, -w + w * 2 * topar(k, 0, 1), h, c, 1);
	}
	/** Por dónde viene la próxima, marcado en el piso. */
	private flechas() {
		for (const n of puertasDe(this.p)) { const g = this.mundo.datos.puertas[n], L = this.mundo.datos.lado, a = Math.atan2(-g.dx, -g.dz); for (let i = 0; i < 5; i++) { const d = L - 1.2 - i * 1.5, x = g.dx ? -g.dx * d : 0, z = g.dz ? -g.dz * d : 0, f = 0.25 + 0.75 * Math.max(0, Math.sin(this.t * 4 - i * 0.9)); for (const s of [-1, 1]) { const q = this.piso, fx = -Math.sin(a), fz = -Math.cos(a), rx = -fz, rz = fx, p = (l: number, w: number) => q.pon(x + fx * l + rx * w * s, 0.04, z + fz * l + rz * w * s, 0.01, 0.01, 1, 0.42, 0.5, f * 0.85, 0.7); if (q.lleno) return; p(0.45, 0); p(-0.25, 0.8); p(-0.6, 0.8); p(0.1, 0); } } }
	}
	/** La llama violeta del farol: crece y se encoge con lo que le queda. */
	private fuego(dt: number) {
		const p = this.p, v = this.quieta ? 1 : topar(p.farol.vida / p.farol.max, 0, 1), f = this.efectos; this.llama = hacia(this.llama, 1, 2.4, dt); const k = p.fase === 'pierde' && p.farol.vida <= 0 ? 0 : (0.35 + 0.65 * v) * this.llama;
		const [x, y, z] = this.marcha.llama, u = this.marcha.chica ? 0.5 : 1;
		if (!k) { if (this.cuadro % 6 === 0) f.chispa(x, y + 0.8 * u, z, 0, 0.9, 0, COLOR.polvo, { dib: DIBUJO.humo, a: 0.3, b: 1, cae: -0.3, vive: 1.6, fuerza: 0.4 }); return; }
		const s = 0.42 * u * k * (1 + Math.sin(this.t * 13) * 0.06), a = 0.9, b = this.marcha.chica ? y - 0.16 : y; sprite(this.chispas, x, b + s, z, s * 1.05, DIBUJO.llama, this.cam, [0.5, 0.16, 1], a, 0.85, s * 1.5); sprite(this.chispas, x, b - 0.12 * u + s * 0.8, z, s * 0.72, DIBUJO.llama, this.cam, [0.95, 0.5, 1], a, 0.9, s * 1.05); sprite(this.chispas, x, b - 0.22 * u + s * 0.6, z, s * 0.4, DIBUJO.llama, this.cam, [1, 0.95, 1], 1, 1, s * 0.62);
		sprite(this.chispas, x, y + 0.18 * u, z, (2.4 * k + 0.4) * (u < 1 ? 0.6 : 1), DIBUJO.bola, this.cam, [0.6, 0.25, 1], 0.3, 1); if (Math.random() < dt * 9 * k) f.chispa(x + (Math.random() - 0.5) * 0.4 * u, y + 0.28 * u, z + (Math.random() - 0.5) * 0.4 * u, (Math.random() - 0.5) * 0.3, 0.9, (Math.random() - 0.5) * 0.3, COLOR.violeta, { a: 0.09, suma: 1, cae: -0.7, vive: 1.5 });
		for (const l of this.faroles) sprite(this.chispas, l.x, l.y, l.z, 0.95, DIBUJO.bola, this.cam, [1, 0.6, 0.25], 0.32, 1);
	}
	/** Las ocho luces que más importan ahora: la llama siempre va. */
	private luces(): Luz[] {
		const p = this.p, v = this.quieta ? 1 : topar(p.farol.vida / p.farol.max, 0, 1), k = p.farol.vida <= 0 ? 0 : (0.4 + 0.6 * v) * this.llama * (1 + Math.sin(this.t * 11) * 0.035 + Math.sin(this.t * 17.3) * 0.03), u = this.marcha.chica ? 0.5 : 1, r: Luz[] = [{ x: this.marcha.llama[0], y: this.marcha.llama[1] + 0.28, z: this.marcha.llama[2], r: 2.9 * k * u, g: 1.5 * k * u, b: 3.7 * k * u, radio: 10 + 7 * k }];
		const q: Luz[] = this.faroles.map((l, i) => { const t = 1 + Math.sin(this.t * 7 + i * 4) * 0.04, d = this.alba < 0 ? 1 + this.alba * 0.6 : 1 - this.alba * 0.8; return { ...l, y: l.y - 0.1, r: 4.2 * t * d, g: 2.3 * t * d, b: 0.85 * t * d, radio: 12 }; }); q.push(...this.efectos.encendidas(), ...this.marcha.luces(p, this.t), ...this.ruedo.luces(p, this.t));
		for (const o of p.obras) if (o.clase === 'reflector') for (const [d, l] of [[2.6, 1], [6.6, 1.25]]) q.push({ x: o.x - Math.sin(o.giro) * d, y: 1.7, z: o.z - Math.cos(o.giro) * d, r: 4.4 * l, g: 3.8 * l, b: 2.5 * l, radio: 5.6 });
		if (!this.quieta) for (const j of p.jugadores) if (j.escudo > 0) q.push({ x: j.x, y: 1.7, z: j.z, r: 1.6 + Math.sin(this.t * 11) * 1.2, g: 0.35, b: 0.25, radio: 7 }); else if ((j.oficio === 'curandera' || j.oficio === 'electricista') && !j.fuera) q.push(j.oficio === 'curandera' ? { x: j.x, y: 1.5, z: j.z, r: 0.3, g: 0.9, b: 0.5, radio: 4 } : { x: j.x, y: 1.5, z: j.z, r: 0.3, g: 0.8, b: 1, radio: 4 });
		if (this.sinLuna) for (const j of p.jugadores) if (!j.fuera) q.push({ x: j.x, y: 2, z: j.z, r: 1.7, g: 1.1, b: 0.55, radio: 7.5 });
		for (const n of p.nubes) if (n.clase === 7) q.push({ x: n.x, y: 0.9, z: n.z, r: 1.6, g: 0.9, b: 0.4, radio: 5 }); else if (n.clase === 2 || n.clase === 5 || n.clase === 8) q.push(n.clase !== 5 ? { x: n.x, y: 0.7, z: n.z, r: 3, g: 1.3, b: 0.3, radio: 6 } : { x: n.x, y: 1, z: n.z, r: 0.5, g: 1.5, b: 0.85, radio: 7 });
		const n = (l: Luz) => (l.r + l.g + l.b) * l.radio / (4 + Math.hypot(l.x - this.yo.x, l.z - this.yo.z)); q.sort((a, b) => n(b) - n(a)); return r.concat(q).slice(0, 8);
	}

	// ── Para la interfaz ──────────────────────────────────────────────────────────────────────────
	private consejo(): string {
		const p = this.p, j = this.yo, t = this.aparato === 'tactil', c = this.aparato === 'control', her = j.oficio === 'herrera', w = armaDe(j), hab = OFICIOS[j.oficio].habilidad;
		if (j.derribo > 0) return '';
		if (this.guia >= 0) return PASOS[this.guia].dice(this.aparato, j.oficio, (q) => this.nombreTecla(q as Accion), [OFICIOS[j.oficio].segundo, hab]);
		if (enProcesion(p)) {
			const q = this.marcha.hud(p, j, () => 0)!, k = this.nombreTecla('cargar');
			if (q.llevas) return p.farol.alza > 0 ? (t ? 'Camina por los pétalos. La llama lo devuelve' : `Camina por los pétalos. ${c ? 'LB' : k} se lo devuelve al vecino`) : t ? 'El botón grande lo alza y los aparta' : c ? 'Gatillo derecho lo alza y los aparta' : 'Clic: lo alzas y los apartas';
			if (p.fase === 'prepara') return j.ofrece.length ? '' : p.oleada === 1 ? 'El vecino lleva el farol por los pétalos. Si lo dejan solo, no camina' : p.oleada === 2 ? 'Lo que pongas rinde más junto al altar que viene. Al salir se recoge solo y devuelve clavos' : p.oleada === 3 ? (t ? 'Junto al farol, el botón de la llama lo pone en tus manos: vas más rápido' : `Junto al farol, ${c ? 'LB' : k} lo pone en tus manos: vas más rápido`) : p.oleada === 8 ? `${this.jefe} no quiere que el farol vuelva a su sitio` : '';
			if (q.paso === 'miedo') return 'Tiene miedo: quítale de encima a los que lo rodean'; if (q.paso === 'espera') return 'El vecino no camina solo: acércate'; if (q.paso === 'prende' && p.oleada < 3) return 'Que no se acerquen: con tres encima el altar no prende';
			if (p.oleada > 1) return '';
		}
		else if (p.fase === 'prepara' && p.oleada === 1) {
			if (this.anduvo < 3) return t ? 'Pulgar izquierdo camina, pulgar derecho mira' : c ? 'Palanca izquierda camina, derecha mira' : `${this.paso4} para caminar, ratón para mirar`;
			if (!this.puso && !this.construye) return t ? 'Toca el martillo y pon una barricada en la entrada marcada' : c ? 'Y para poner una barricada en la entrada marcada' : 'Tecla 1 y clic: pon una barricada en la entrada marcada';
			if (this.construye === RECOGE) return 'Apunta a algo que hayas puesto: te devuelve los clavos y lo pones en otro lado';
			if (this.construye) return t ? 'Mira dónde la quieres y toca el botón grande' : c ? 'Gatillo derecho la pone, LB la voltea y X la recoge' : `Clic la pone, ${this.nombreTecla('voltear')} la voltea, clic derecho la suelta`;
			return t ? 'Cuando quieras, toca la campana' : `Cuando quieras, ${this.nombreTecla('listo')} para que suene la campana`;
		}
		if (p.fase === 'prepara' && !j.ofrece.length) { const o = oleadaDe(p), m = o.muertos, antes = total(p) ? this.mundo.datos.oleadas.slice(0, p.oleada - 1) : [], nuevo = (c: ClaseMuerto) => m[c] && (total(p) ? !antes.some((o) => o.muertos[c]) : p.oleada === (c === 'soplon' || c === 'matojo' ? 3 : 4)); if (o.sena) return `${SENAS[o.sena].nombre}. ${SENAS[o.sena].que}`; if (m.tuli) return 'Cuando La Tulivieja llore, métete en el aro verde: pegado a ella no te hace nada'; if (m.diablico) return 'El Diablico gira y deja candela por donde pasa: quítate de la raya naranja y no pises el fuego'; if (m.pala || m.capitan) return `${this.jefe} pinta el piso de naranja antes de pegar: quítate de ahí`; if (nuevo('matojo')) return 'Los Matojos se hacen mata cuando los miras. Un Reflector no los deja esconderse'; if (nuevo('globero')) return 'Los Globeros pasan volando sobre tus obras: reviéntales los globos y se caen'; if (nuevo('tamborero')) return 'Mientras suena el tambor, todos corren y pegan más rápido: tumba primero al que lo toca'; if (nuevo('toldero')) return 'Bajo el toldo les duele la mitad: tumba primero al que lo carga'; if (nuevo('lapidao')) return 'Los de la lápida paran los clavos por delante: pégales por la espalda o rómpela'; if (nuevo('soplon')) return 'Los azules soplan el farol desde lejos: ve por ellos primero'; if (p.oleada === 2 && p.juegos.length) return `Donde veas una estrella hay un juego: arrímate y ${t ? 'toca el boleto' : `préndelo con ${c ? 'LB' : this.nombreTecla('cargar')}`}. Pelea solo un rato`; if (p.oleada === 2 && p.mundo.datos.barriles.length) return 'Pégale a un barril rojo cuando estén cerca: explota y prende a los que toque'; if (p.oleada === 2) return her ? 'Tus golpes también arreglan las barricadas' : j.oficio === 'curandera' ? (p.jugadores.length > 1 ? 'Tu Corro cura a los tuyos y levanta a los caídos' : 'Tu Corro te cura mientras estés adentro') : j.oficio === 'pescador' ? 'A los que amarres les duele más, pegue quien pegue' : j.oficio === 'bombera' ? 'Mientras suena tu Sirena van por ti y te duele menos. Tu Cortina tapa el farol' : j.oficio === 'cocinero' ? 'Tira la Carnada lejos del farol: se van a comer y luego revienta' : 'Una torreta te cuida la espalda'; }
		if (p.fase === 'pelea' && p.oleada === 1 && this.pego < 40) return w.tipo === 'golpe' ? (t ? 'Deja apretado para pegar: el tercero es el fuerte' : c ? 'Gatillo derecho apretado: el tercer golpe es el fuerte' : 'Deja apretado el clic: el tercer golpe es el fuerte') : w.tipo === 'lanza' ? (t ? 'Deja apretado y apunta al piso, donde estén juntos' : c ? 'Gatillo derecho: apunta al piso, donde estén' : `Clic para tirar ${j.equipo.arma === 'paila' ? 'el aceite' : j.oficio === 'pescador' ? 'la atarraya' : 'frascos'}: apunta al piso, donde estén juntos`) : j.equipo.arma === 'arpon' ? (t ? 'Deja apretado: el arpón los trae hasta ti' : c ? 'Gatillo derecho: el arpón los trae hasta ti' : 'Clic: el arpón los trae hasta ti') : t ? 'Deja apretado para tirar: a la cabeza duele más' : c ? 'Gatillo derecho para tirar: a la cabeza duele más' : 'Clic para tirar: a la cabeza duele más';
		if (p.fase === 'pelea' && p.oleada === 2 && j.e3 <= 0 && p.muertos.length > 5) return t ? `${hab}: el botón violeta, ${PARA[j.oficio]}` : `${c ? 'RB' : this.nombreTecla('habilidad')}: ${hab}, ${PARA[j.oficio]}`;
		return '';
	}
	private dicha(id: number) { const s = this.dichas.get(id); return s && this.t < s.hasta ? s.n : -1; }
	contar() {
		const p = this.p, j = this.yo, g = this.controles?.giro ?? 0, z = p.muertos.find((q) => esJefe(q.clase));
		const ang = (x: number, w: number) => { const a = Math.atan2(-(x - j.x), -(w - j.z)) - g; return -Math.atan2(Math.sin(a), Math.cos(a)); };
		this.hud = {
			arma: j.equipo.arma, tiro: armaDe(j).tipo === 'tiro',
			vida: Math.max(0, Math.ceil(j.vida)), vidaMax: j.vidaMax, tumbado: j.fuera ? -1 : j.derribo / TUMBADO.aguanta, ayuda: j.ayuda, velas: j.velas, farol: Math.max(0, p.farol.vida / p.farol.max), oleada: p.oleada, de: total(p), fase: p.fase, reloj: Math.max(0, Math.ceil(p.reloj / TICS)), quedan: quedan(p),
			puertas: p.fase === 'prepara' ? puertasDe(p).map((n) => { const q = this.mundo.datos.puertas[n]; return { nombre: q.nombre, ang: ang(q.x, q.z) }; }) : [], clavos: j.clavos, balas: j.balas, cargador: cargador(j), recarga: j.recarga > 0 ? 1 - j.recarga / recarga(j) : 0, e2: j.e2 / espera2(j), e3: j.e3 / espera3(j), cargas: j.cargas, tope: cargas(j),
			ofrece: p.fase === 'prepara' ? j.ofrece.map((k) => ({ k, nombre: mejora(k).nombre, que: mejora(k).que, tiene: j.mejoras[k] ?? 0, max: mejora(k).max })) : [], mias: Object.entries(j.mejoras).map(([k, n]) => ({ nombre: mejora(k as ClaveMejora).nombre, n: n! })),
			obra: this.construye, obras: OBRAS_DE[j.oficio].map((c) => { const q = precio(j, c), hay = cuantasTiene(p, j, c), tope = topeObra(p, j, c); return { clase: c as Hud['obras'][number]['clase'], nombre: OBRAS[c].nombre, precio: q, hay, tope, no: j.clavos < q || hay >= tope }; }).concat({ clase: 'recoger', nombre: 'Recoger', precio: this.construye === RECOGE && !this.plano.no ? this.devuelve : 0, hay: 0, tope: 0, no: false }), noObra: this.construye ? this.plano.no : '',
			jefe: z ? { nombre: MUERTOS[z.clase].nombre, vida: z.vida / z.vidaMax, rendido: z.rendido > 0 } : null, peligros: p.fase === 'pelea' ? p.muertos.filter((q) => q.sale <= 0 && Math.hypot(q.x - j.x, q.z - j.z) < 4.2).map((q) => ang(q.x, q.z)).filter((a) => Math.abs(a) > 0.9).slice(0, 5) : [], mira: !!this.apuntado, listo: j.listo, consejo: this.consejo(), paso: this.guia, pasos: PASOS.length, sinPrisa: this.guia >= 0 && this.guia < SIN_PRISA && p.fase === 'prepara' && p.reloj > PREPARA.antes, soplan: this.sopla > 0,
			gente: p.jugadores.filter((q) => q !== j).map((q) => ({ nombre: q.nombre, oficio: q.oficio, vida: q.vida / q.vidaMax, caido: !dePie(q), bot: q.bot, sena: SENAS_RAPIDAS[this.dicha(q.id)] ?? '' })), llaman: p.jugadores.filter((q) => q !== j && [0, 1].includes(this.dicha(q.id))).map((q) => ang(q.x, q.z)), marcha: this.marcha.hud(p, j, ang), juego: this.ruedo.hud(p, j)
		};
	}
}
const AGUA: [number, number, number] = [0.5, 0.82, 1];
/** Dónde se para cada quien en el menú. */
const VITRINA: Record<Oficio, number> = { herrera: -1.95, curandera: 0.65, electricista: -0.65, pescador: 1.95, bombera: 3.25, cocinero: -3.25 };
/** Por dónde sale el tiro de cada arma. */
const BOCA: Record<ClaveArma, [number, number]> = { mazo: [-1, 0], machete: [-0.8, 0], pison: [-1, 0], clavadora: [-0.56, 0.05], grapadora: [-0.56, 0.05], bujia: [-0.9, 0.05], honda: [-0.6, 0], cerbatana: [-0.84, 0.02], sahumerio: [-0.8, 0], arpon: [-1.05, 0.09], remo: [-1.1, 0], atarraya: [-0.6, 0], hacha: [-1, 0], manguera: [-0.6, 0.04], extintor: [-0.62, 0.1], sarten: [-0.8, 0], cuchillos: [-0.4, 0], paila: [-0.4, -0.05] };
/** Cómo suena cada clase cuando anda cerca: sonido, volumen y tono. */
const VOCES: Record<ClaseMuerto, [string, number, number]> = { tieso: ['gemido', 0.6, 0.95], apurao: ['jadeo', 0.7, 1], soplon: ['susurro', 0.75, 1], lapidao: ['arrastra', 0.8, 1], pala: ['rasca', 1, 0.9], capitan: ['burbuja', 1, 0.95], matojo: ['crujen', 0.7, 1], toldero: ['gemido', 0.6, 0.78], tuli: ['solloza', 1, 0.95], globero: ['chifla', 0.5, 1], tamborero: ['tambor', 0.95, 1], diablico: ['risa', 1, 1] };
/** Color, sonido, volumen y tono de lo que queda en el piso. */
const NUBES: [readonly [number, number, number], string, number, number][] = [[[0.56, 0.46, 1], 'sopla', 0.7, 0.8], [COLOR.verde, 'sopla', 0.35, 1.3], [COLOR.naranja, 'fuego', 0.6, 1], [[0.95, 0.62, 0.12], 'olla', 0.35, 0.6], [COLOR.cian, 'corriente', 0.5, 1.2], [[0.55, 1, 0.72], 'corro', 0.8, 1], [AGUA, 'ola', 0.9, 1.1], [[1, 0.62, 0.24], 'sarten', 0.35, 1.7], [[1, 0.36, 0.1], 'fuego', 0.5, 1.1], [COLOR.naranja, 'fuego', 0.3, 1.4]];
const VESTIR: Record<ClaveMapa, (m: DatosMapa) => Vestido> = { plaza: vestirPlaza, puerto: vestirPuerto, cafetal: vestirCafetal, feria: vestirFeria };
/** Las que giran la cabeza, el alto de su barra de vida y hasta dónde llega lo que hacen. */
const GIRAN = new Set<ClaseObra>(['torreta', 'reflector', 'garfio', 'hidrante']);
const ALTO_OBRA: Partial<Record<ClaseObra, number>> = { barricada: 1.5, reja: 1.8, martinete: 2.35, torreta: 1.75, bobina: 2, reflector: 2, panal: 1.7, incensario: 2, catre: 1.3, garfio: 1.6, hidrante: 1.5, muneco: 2.3, tanque: 1.5, puchero: 1.5 };
const RADIO_OBRA: Partial<Record<ClaseObra, number>> = { torreta: TORRETA.alcance, bobina: BOBINA.alcance, martinete: MARTINETE.radio, panal: PANAL.alcance, incensario: INCENSARIO.radio, catre: CATRE.radio, garfio: GARFIO.alcance, hidrante: HIDRANTE.alcance, muneco: MUNECO.llama, puchero: PUCHERO.radio, tanque: TANQUE.radio };
const BLANCA = new Float32Array(24).fill(1), NEGRO = [0, 0, 0.02] as const;
const bajar = (s: string) => { const q = t(s); return q[0].toLowerCase() + q.slice(1); };
export const lista = (l: string[]) => (l.length < 2 ? t(l[0] ?? '') : l.slice(0, -1).map(t).join(', ') + t(' y ') + t(l[l.length - 1]));

