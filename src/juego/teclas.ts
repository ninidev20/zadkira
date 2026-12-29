// Qué tecla hace qué, y cómo se llama cada una. Se cambian en Ajustes.
export type Accion = 'arriba' | 'abajo' | 'izq' | 'der' | 'esquiva' | 'segundo' | 'habilidad' | 'recarga' | 'construir' | 'voltear' | 'cargar' | 'senas' | 'listo';
export const ACCIONES: Record<Accion, { nombre: string; base: string }> = {
	arriba: { nombre: 'Adelante', base: 'KeyW' }, abajo: { nombre: 'Atrás', base: 'KeyS' }, izq: { nombre: 'Izquierda', base: 'KeyA' }, der: { nombre: 'Derecha', base: 'KeyD' },
	esquiva: { nombre: 'Esquivar', base: 'Space' }, segundo: { nombre: 'Poder corto', base: 'KeyF' }, habilidad: { nombre: 'Poder grande', base: 'KeyQ' }, recarga: { nombre: 'Recargar', base: 'KeyR' },
	construir: { nombre: 'Construir', base: 'KeyB' }, voltear: { nombre: 'Voltear la obra', base: 'KeyX' }, cargar: { nombre: 'Cargar o prender', base: 'KeyC' }, senas: { nombre: 'Señas', base: 'KeyT' }, listo: { nombre: 'Que suene la campana', base: 'Enter' }
};
export const LISTA_ACCIONES = Object.keys(ACCIONES) as Accion[];
export type Teclas = Partial<Record<Accion, string>>;
/** También sirven, mientras no se las den a otra cosa. */
const DE_MAS: Record<string, Accion> = { ArrowUp: 'arriba', ArrowDown: 'abajo', ArrowLeft: 'izq', ArrowRight: 'der', ShiftLeft: 'esquiva', KeyE: 'habilidad', KeyG: 'listo' };
/** La pausa y las obras siempre van en las suyas. */
export const libre = (c: string) => !/^(Escape|KeyP|(Digit|Numpad)[1-6]|F\d+|Meta\w*|Tab|ContextMenu)$/.test(c) && c.length < 24;
export const teclaDe = (t: Teclas, a: Accion) => t[a] ?? ACCIONES[a].base;
export function mapaDe(t: Teclas): Record<string, Accion> { const m: Record<string, Accion> = { ...DE_MAS }; for (const a of LISTA_ACCIONES) m[teclaDe(t, a)] = a; return m; }
/** Cambia una tecla. Si ya era de otra acción, se intercambian: ninguna se queda sin tecla. */
export function cambiarTecla(t: Teclas, a: Accion, c: string): Teclas { if (!libre(c)) return t; const era = teclaDe(t, a), r: Teclas = { ...t }, otra = LISTA_ACCIONES.find((q) => q !== a && teclaDe(t, q) === c); r[a] = c; if (otra) r[otra] = era; for (const q of LISTA_ACCIONES) if (r[q] === ACCIONES[q].base) delete r[q]; return r; }
export function teclasSanas(d: unknown): Teclas { const r: Teclas = {}, q = (d && typeof d === 'object' ? d : {}) as Record<string, unknown>; for (const a of LISTA_ACCIONES) if (typeof q[a] === 'string' && libre(q[a] as string)) r[a] = q[a] as string;
	// Una acción nueva puede traer de fábrica una tecla que ya le dieron a otra: busca una libre.
	for (const a of ['cargar', 'senas'] as Accion[]) if (!r[a] && LISTA_ACCIONES.some((b) => b !== a && r[b] === ACCIONES[a].base)) { const l = ['KeyV', 'KeyT', 'KeyZ', 'KeyH', 'KeyN', 'KeyJ'].find((c) => !LISTA_ACCIONES.some((b) => teclaDe(r, b) === c)); if (l) r[a] = l; }
	return new Set(LISTA_ACCIONES.map((a) => teclaDe(r, a))).size === LISTA_ACCIONES.length ? r : {}; }
const NOMBRES: Record<string, string> = { Space: 'Espacio', Enter: 'Enter', ShiftLeft: 'Shift', ShiftRight: 'Shift der.', ControlLeft: 'Ctrl', ControlRight: 'Ctrl der.', AltLeft: 'Alt', AltRight: 'Alt der.', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Backspace: 'Borrar', CapsLock: 'Mayús', Semicolon: 'Ñ', Comma: ',', Period: '.', Slash: '-', Minus: "'", Backquote: '|', BracketLeft: '´', BracketRight: '+', Quote: '{', Backslash: '}', IntlBackslash: '<', Equal: '¿' };
/** Lo que dice cada tecla en el teclado de quien juega. El juego las lee por su sitio, y el letrero dice su letra. */
export type Letras = Record<string, string>;
const DE_LETRA = /^(Key[A-Z]|Semicolon|Comma|Period|Slash|Minus|Backquote|Bracket(Left|Right)|Quote|Backslash|IntlBackslash|IntlRo|Equal)$/;
/** La letra de una tecla recién apretada, si se sabe: con Shift, Ctrl o Alt sale otra cosa. */
export function letraDe(e: { code: string; key: string; shiftKey?: boolean; altKey?: boolean; ctrlKey?: boolean; metaKey?: boolean }) { return DE_LETRA.test(e.code) && !e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey && [...e.key].length === 1 && e.key.trim() ? e.key.toUpperCase().slice(0, 2) : ''; }
export function letrasSanas(d: unknown): Letras { const r: Letras = {}; if (d && typeof d === 'object') for (const [c, l] of Object.entries(d)) if (DE_LETRA.test(c) && typeof l === 'string' && l.trim() && l.length <= 2) r[c] = l; return r; }
export const nombreTecla = (c: string, letras: Letras = {}) => letras[c] ?? NOMBRES[c] ?? c.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num ');
