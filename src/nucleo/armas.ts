// Lo que cada clase puede llevar: sus armas, lo que se les pone encima y su árbol. Todo son datos; cómo se
// pelea con ellas está en pelea.ts. Los números son por golpe, en tics y metros.
import type { Oficio } from './datos';

export type TipoArma = 'golpe' | 'tiro' | 'lanza';
export interface Golpe3 { dura: number; pega: number; dano: number; alcance: number; arco: number; empuja: number; aturde: number; congela: number; /** Suelta una onda de este tamaño. */ onda?: number; /** En vez de botarlos, los junta enfrente. */ junta?: boolean }
export interface Tiro { cada: number; dano: number; cabeza: number; cargador: number; recarga: number; alcance: number; abre: number; tope: number; empuja: number; /** Cuántos salen de una vez. */ salen: number; pasa: number; /** Tics de veneno que deja. */ veneno: number; /** Trae hasta tus pies a quien le dé. */ jala?: boolean }
export interface Lanza { dura: number; suelta: number; dano: number; radio: number; cura: number; /** Tics que amarra a los que caigan adentro. */ red?: number }
export interface Arma { oficio: Oficio; tipo: TipoArma; nombre: string; que: string; precio: number; golpes?: Golpe3[]; tiro?: Tiro; lanza?: Lanza; /** Tics de sangrado que deja. */ sangra?: number; /** Cuánto dejas de caminar mientras pegas. */ frena?: number; /** Humo que cura a los tuyos con el último golpe. */ sahuma?: number }

const T = (o: Partial<Tiro> & Pick<Tiro, 'cada' | 'dano' | 'cargador' | 'recarga' | 'alcance'>): Tiro => ({ cabeza: 1.8, abre: 0.0045, tope: 0.045, empuja: 1.1, salen: 1, pasa: 0, veneno: 0, ...o });
export const ARMAS = {
	mazo: { oficio: 'herrera', tipo: 'golpe', nombre: 'Mazo', que: 'Tres golpes en fila; el último los manda a volar.', precio: 0, golpes: [
		{ dura: 23, pega: 8, dano: 30, alcance: 2.55, arco: 1.3, empuja: 5.5, aturde: 14, congela: 4 }, { dura: 23, pega: 8, dano: 30, alcance: 2.55, arco: 1.3, empuja: 5.5, aturde: 14, congela: 4 }, { dura: 34, pega: 15, dano: 64, alcance: 3, arco: 1, empuja: 10, aturde: 40, congela: 7 }] },
	machete: { oficio: 'herrera', tipo: 'golpe', nombre: 'Machete', que: 'Rapidito y de cerca. Los deja sangrando y termina dando la vuelta.', precio: 90, sangra: 150, frena: 0.8, golpes: [
		{ dura: 14, pega: 5, dano: 17, alcance: 2.15, arco: 1.35, empuja: 1.6, aturde: 6, congela: 2 }, { dura: 14, pega: 5, dano: 17, alcance: 2.15, arco: 1.35, empuja: 1.6, aturde: 6, congela: 2 }, { dura: 22, pega: 8, dano: 30, alcance: 2.5, arco: 3.2, empuja: 4, aturde: 16, congela: 3 }] },
	pison: { oficio: 'herrera', tipo: 'golpe', nombre: 'Pisón', que: 'Lento y bruto. Cada golpe sacude el piso y rompe lápidas.', precio: 130, frena: 0.35, golpes: [
		{ dura: 46, pega: 24, dano: 92, alcance: 2.8, arco: 0.85, empuja: 11, aturde: 50, congela: 7, onda: 2.7 }, { dura: 46, pega: 24, dano: 92, alcance: 2.8, arco: 0.85, empuja: 11, aturde: 50, congela: 7, onda: 2.7 }, { dura: 58, pega: 30, dano: 140, alcance: 3.1, arco: 0.9, empuja: 14, aturde: 80, congela: 9, onda: 4.2 }] },
	clavadora: { oficio: 'electricista', tipo: 'tiro', nombre: 'Clavadora', que: 'Clavos seguidos y parejos. A la cabeza duele más.', precio: 0, tiro: T({ cada: 8, dano: 13, cargador: 32, recarga: 78, alcance: 32 }) },
	grapadora: { oficio: 'electricista', tipo: 'tiro', nombre: 'Grapadora', que: 'Ocho grapas de un tiro. De cerca los tumba en grupo.', precio: 90, tiro: T({ cada: 36, dano: 12, cargador: 6, recarga: 96, alcance: 13, abre: 0, tope: 0.1, empuja: 2.6, salen: 8, cabeza: 1.4 }) },
	bujia: { oficio: 'electricista', tipo: 'tiro', nombre: 'Bujía', que: 'Un rayo despacio y certero que atraviesa a cuatro.', precio: 130, tiro: T({ cada: 42, dano: 72, cargador: 8, recarga: 110, alcance: 45, abre: 0, tope: 0.004, empuja: 4, pasa: 3, cabeza: 2.2 }) },
	honda: { oficio: 'curandera', tipo: 'lanza', nombre: 'Honda', que: 'Frascos que revientan: a los muertos les arde y a los tuyos los cura.', precio: 0, lanza: { dura: 28, suelta: 11, dano: 48, radio: 2.3, cura: 9 } },
	cerbatana: { oficio: 'curandera', tipo: 'tiro', nombre: 'Cerbatana', que: 'Dardos callados con veneno que sigue doliendo.', precio: 90, tiro: T({ cada: 14, dano: 19, cargador: 24, recarga: 70, alcance: 30, abre: 0.002, tope: 0.02, empuja: 0.4, veneno: 260 }) },
	sahumerio: { oficio: 'curandera', tipo: 'golpe', nombre: 'Sahumerio', que: 'Pega en redondo y deja humo que cura a quien pelee contigo.', precio: 130, sahuma: 150, frena: 0.85, golpes: [
		{ dura: 23, pega: 8, dano: 30, alcance: 2.6, arco: 1.9, empuja: 4, aturde: 16, congela: 3 }, { dura: 23, pega: 8, dano: 30, alcance: 2.6, arco: 1.9, empuja: 4, aturde: 16, congela: 3 }, { dura: 30, pega: 11, dano: 52, alcance: 2.9, arco: 3.2, empuja: 7, aturde: 30, congela: 5 }] },
	arpon: { oficio: 'pescador', tipo: 'tiro', nombre: 'Arpón', que: 'Ensarta a dos y los trae hasta tus pies. Al Lapidao le arranca la lápida.', precio: 0, tiro: T({ cada: 31, dano: 50, cargador: 6, recarga: 66, alcance: 20, abre: 0, tope: 0.006, empuja: 0, pasa: 1, jala: true }) },
	remo: { oficio: 'pescador', tipo: 'golpe', nombre: 'Remo', que: 'Dos barridas los juntan enfrente y la tercera los bota a todos.', precio: 90, frena: 0.6, golpes: [
		{ dura: 25, pega: 9, dano: 27, alcance: 3.15, arco: 2, empuja: 5, aturde: 20, congela: 4, junta: true }, { dura: 25, pega: 9, dano: 27, alcance: 3.15, arco: 2, empuja: 5, aturde: 20, congela: 4, junta: true }, { dura: 36, pega: 15, dano: 62, alcance: 3.3, arco: 1.1, empuja: 12, aturde: 42, congela: 7 }] },
	atarraya: { oficio: 'pescador', tipo: 'lanza', nombre: 'Atarraya', que: 'Se abre en el aire, cae encima de todos y los deja amarrados.', precio: 130, lanza: { dura: 38, suelta: 15, dano: 37, radio: 2.6, cura: 0, red: 56 } }
} satisfies Record<string, Arma>;
export type ClaveArma = keyof typeof ARMAS;
export const LISTA_ARMAS = Object.keys(ARMAS) as ClaveArma[];
export const arma = (k: ClaveArma): Arma => ARMAS[k];
export const armasDe = (o: Oficio) => LISTA_ARMAS.filter((k) => ARMAS[k].oficio === o);
/** Un arma sube hasta 5. Cada nivel pega más; en el 2 y en el 4 se le abre un puesto para modificarla. */
export const NIVEL_ARMA = 5, MAS_POR_NIVEL = 0.09;
export const costoNivel = (n: number) => [0, 40, 70, 110, 160][n] ?? 0;
export const puestos = (nivel: number) => (nivel >= 4 ? 2 : nivel >= 2 ? 1 : 0);

// ── Modificaciones: cambian cómo se juega el arma, no solo cuánto pega ───────────────────────────
export interface Mod { tipo: TipoArma; /** Solo le queda a las armas de esta clase. */ de?: Oficio; nombre: string; que: string; precio: number }
export const MODS = {
	brasa: { tipo: 'golpe', nombre: 'Al rojo vivo', que: 'El último golpe de la fila deja fuego en el piso.', precio: 60 },
	gancho: { tipo: 'golpe', nombre: 'Gancho', que: 'El último golpe los jala hacia ti en vez de botarlos.', precio: 60 },
	resorte: { tipo: 'golpe', nombre: 'Resorte', que: 'Pega justo después de esquivar y sales disparado al de enfrente.', precio: 70 },
	eco: { tipo: 'golpe', nombre: 'Eco', que: 'Cada golpe se repite solo un momento después, a media fuerza.', precio: 80 },
	rebote: { tipo: 'tiro', nombre: 'Punta de resorte', que: 'Lo que tiras rebota de un muerto al siguiente.', precio: 60 },
	abanico: { tipo: 'tiro', nombre: 'Boca de tres', que: 'Cada tiro sale en abanico. Cubre más y pega menos por punta.', precio: 60 },
	carga: { tipo: 'tiro', nombre: 'Punta cargada', que: 'Clávale seis al mismo y revienta, con los que tenga al lado.', precio: 80 },
	cepo: { tipo: 'tiro', nombre: 'Clava los pies', que: 'Si le das de la cintura para abajo, se queda clavado.', precio: 70 },
	racimo: { tipo: 'lanza', nombre: 'Racimo', que: 'El frasco suelta tres más chicos al reventar.', precio: 80 },
	miel: { tipo: 'lanza', nombre: 'Miel de caña', que: 'Deja un charco que los pone lentos.', precio: 60 },
	brinco: { tipo: 'lanza', nombre: 'Frasco brincón', que: 'Después de reventar, brinca al muerto más cercano.', precio: 60 },
	brasero: { tipo: 'lanza', nombre: 'Hierba encendida', que: 'Lo que reviente queda ardiendo.', precio: 70 },
	cabo: { tipo: 'tiro', de: 'pescador', nombre: 'Doble cabo', que: 'El arpón también se trae al que esté al lado.', precio: 60 },
	marejada: { tipo: 'golpe', de: 'pescador', nombre: 'Marejada', que: 'El último golpe del remo suelta una ola corta.', precio: 80 },
	plomos: { tipo: 'lanza', de: 'pescador', nombre: 'Plomos', que: 'La atarraya cae pesada: golpea y aturde más.', precio: 70 },
	anzuelos: { tipo: 'lanza', de: 'pescador', nombre: 'Anzuelos', que: 'Los que queden adentro de la atarraya sangran.', precio: 60 }
} satisfies Record<string, Mod>;
export type ClaveMod = keyof typeof MODS;
export const LISTA_MODS = Object.keys(MODS) as ClaveMod[];
export const leQueda = (a: ClaveArma, k: ClaveMod) => { const m: Mod = MODS[k]; return m.tipo === ARMAS[a].tipo && (!m.de || m.de === ARMAS[a].oficio); };
export const modsDe = (a: ClaveArma) => LISTA_MODS.filter((k) => leQueda(a, k));

// ── Árbol de clase: tres ramas de tres, y hay que ir en orden ────────────────────────────────────
export interface Rama { oficio: Oficio; rama: number; paso: 0 | 1 | 2; nombre: string; que: string }
const r = (oficio: Oficio, rama: number, paso: 0 | 1 | 2, nombre: string, que: string): Rama => ({ oficio, rama, paso, nombre, que });
export const RAMAS = {
	h1: r('herrera', 0, 0, 'Remate', 'El último golpe de cada fila pega 25 % más.'),
	h2: r('herrera', 0, 1, 'Herradura al rojo', 'A quien toque la herradura lo prende.'),
	h3: r('herrera', 0, 2, 'Yunque doble', 'El Yunque vuelve a caer un segundo después.'),
	h4: r('herrera', 1, 0, 'Cuero curtido', 'Te duele 15 % menos.'),
	h5: r('herrera', 1, 1, 'Terca', 'Si quedas con poca vida, los empujas a todos. Una vez cada 20 s.'),
	h6: r('herrera', 1, 2, 'Otra vela', 'Te levantas sola una vez más, también acompañada.'),
	h7: r('herrera', 2, 0, 'Madera real', 'Tus barricadas aguantan 50 % más.'),
	h8: r('herrera', 2, 1, 'Con púas', 'Tus barricadas cortan a quien les pega.'),
	h9: r('herrera', 2, 2, 'Aviva la llama', 'Pegar junto al farol le devuelve vida.'),
	e1: r('electricista', 0, 0, 'Cable largo', 'El Cortocircuito salta a tres más.'),
	e2: r('electricista', 0, 1, 'Piso vivo', 'El Corrientazo deja el piso echando chispas.'),
	e3: r('electricista', 0, 2, 'Tormenta', 'Cada muerto que tumbes adelanta el Cortocircuito un segundo.'),
	e4: r('electricista', 1, 0, 'Mano rápida', 'Recargas 25 % más rápido.'),
	e5: r('electricista', 1, 1, 'Buena cuenta', 'Los tiros a la cabeza no gastan.'),
	e6: r('electricista', 1, 2, 'El último', 'El último tiro del cargador revienta.'),
	e7: r('electricista', 2, 0, 'Ojo largo', 'Tus torretas ven 30 % más lejos.'),
	e8: r('electricista', 2, 1, 'Una más', 'Puedes tener otra torreta.'),
	e9: r('electricista', 2, 2, 'Bobina', 'Cada doce tiros, tu torreta suelta un rayo que salta.'),
	c1: r('curandera', 0, 0, 'Buenas manos', 'Curas 30 % más.'),
	c2: r('curandera', 0, 1, 'Arriba todos', 'Levantas al doble de rápido y desde más lejos.'),
	c3: r('curandera', 0, 2, 'Corro firme', 'Dentro de tu Corro, a los tuyos les duele la mitad.'),
	c4: r('curandera', 1, 0, 'Duerme hondo', 'Tu Humo dura 50 % más.'),
	c5: r('curandera', 1, 1, 'Mal sueño', 'Los dormidos reciben 40 % más daño.'),
	c6: r('curandera', 1, 2, 'Contagio', 'Si uno cae dormido o envenenado, duerme a los de al lado.'),
	c7: r('curandera', 2, 0, 'Más sancocho', 'Salen el doble de ollas.'),
	c8: r('curandera', 2, 1, 'Para todos', 'Una olla cura a todo el equipo.'),
	c9: r('curandera', 2, 2, 'Olla al fuego', 'Cada campanada empieza con dos ollas junto al farol.'),
	p1: r('pescador', 0, 0, 'Nudo ciego', 'Lo que amarres queda amarrado 40 % más tiempo.'),
	p2: r('pescador', 0, 1, 'Nudo que aprieta', 'A los amarrados les duele 25 % más, pegue quien pegue.'),
	p3: r('pescador', 0, 2, 'Red llena', 'Cada amarrado que caiga adelanta tu Red un segundo.'),
	p4: r('pescador', 1, 0, 'Mar picado', 'Tu Ola llega 40 % más lejos.'),
	p5: r('pescador', 1, 1, 'Agua bendita', 'Tu Ola cura a los tuyos y aviva el farol.'),
	p6: r('pescador', 1, 2, 'Resaca', 'Tu Ola se devuelve y los trae.'),
	p7: r('pescador', 2, 0, 'Buena pesca', 'Los que caigan amarrados pagan el doble de clavos.'),
	p8: r('pescador', 2, 1, 'Mano firme', 'Con alguien amarrado cerca, te duele 30 % menos.'),
	p9: r('pescador', 2, 2, 'Lance completo', 'Con tres o más amarrados, pegas 35 % más.')
} satisfies Record<string, Rama>;
export type ClaveRama = keyof typeof RAMAS;
export const LISTA_RAMAS = Object.keys(RAMAS) as ClaveRama[];
export const ramasDe = (o: Oficio) => LISTA_RAMAS.filter((k) => RAMAS[k].oficio === o);
export const NOMBRE_RAMA: Record<Oficio, [string, string, string]> = { herrera: ['Fragua', 'Aguante', 'Taller'], electricista: ['Corriente', 'Puntería', 'Torretas'], curandera: ['Manos', 'Humo', 'Olla'], pescador: ['Nudos', 'Marea', 'Faena'] };
export const costoRama = (k: ClaveRama) => (RAMAS[k].paso === 2 ? 2 : 1);

// ── Con qué sales a la plaza ──────────────────────────────────────────────────────────────────────
export interface Equipo { arma: ClaveArma; nivel: number; mods: ClaveMod[]; ramas: ClaveRama[] }
export const equipoBase = (o: Oficio): Equipo => ({ arma: armasDe(o)[0], nivel: 1, mods: [], ramas: [] });
/** Deja un equipo posible: nada de otra clase, ni más puestos, ni más puntos de los que existen. También lo usa el servidor. */
export function equipoSano(o: Oficio, e: unknown): Equipo {
	const q = (e && typeof e === 'object' ? e : {}) as Partial<Record<keyof Equipo, unknown>>, k = armasDe(o).find((a) => a === q.arma) ?? armasDe(o)[0], nivel = Math.max(1, Math.min(NIVEL_ARMA, Math.round(Number(q.nivel)) || 1));
	const lista = <T extends string>(l: unknown, vale: T[]) => (Array.isArray(l) ? vale.filter((x) => l.includes(x)) : []), ramas = lista(q.ramas, ramasDe(o));
	return { arma: k, nivel, mods: lista(q.mods, modsDe(k)).slice(0, puestos(nivel)), ramas: ramas.filter((x) => ramas.filter((y) => RAMAS[y].rama === RAMAS[x].rama && RAMAS[y].paso < RAMAS[x].paso).length === RAMAS[x].paso) };
}
