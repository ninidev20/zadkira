// Lo que ayuda a que cada quien juegue como le quede bien: letra, colores, una sola mano y moverse por los menús sin ratón.
import { topar } from '../motor/mates';
import type { Jugador, Partida } from '../nucleo/partida';
import { armaDe, golpesDe } from '../nucleo/pelea';
import { COLOR, PELIGRO, SALVO, type RGB } from './efectos';

/** Cuánto crece todo lo que se lee, sin pasar de lo que cabe: 320 de ancho, y de alto lo que pide el menú parado, acostado bajito (470 o menos) o de computadora. */
export const aumento = (letra: boolean, w: number, h: number) => (letra ? topar(Math.min(w / 340, h / (h > w ? 600 : h > 470 ? 650 : 345)), 1, 1.25) : 1);

const ROJO = [...COLOR.rojo], VERDE = [...COLOR.verde], AVISO = [...PELIGRO], ADENTRO = [...SALVO], pinta = (c: RGB, v: readonly number[]) => { (c as unknown as number[]).splice(0, 3, ...v); };
/** Rojo y verde pasan a amarillo y azul, que casi todo el mundo distingue. */
export function colores(claros: boolean) { pinta(COLOR.rojo, claros ? [1, 0.93, 0.15] : ROJO); pinta(PELIGRO, claros ? [1, 0.9, 0.1] : AVISO); pinta(COLOR.verde, claros ? [0.35, 0.68, 1] : VERDE); pinta(SALVO, claros ? [0.25, 0.6, 1] : ADENTRO); }

/** Con una sola mano solo se camina: la mirada busca al más cercano y pega cuando lo tiene al alcance. */
export function unaMano(p: Partida, j: Jugador, giro: number, mx: number, dt: number): { giro: number; ataca: boolean } {
	const a = armaDe(j), largo = a.tipo === 'golpe' ? golpesDe(j)[0].alcance + 0.25 : a.tipo === 'lanza' ? 8 : Math.min(15, (a.tiro?.alcance ?? 15) * 0.8), ve = a.tipo === 'golpe' ? 7 : 16;
	let d = ve, q: { x: number; z: number } | null = null; for (const z of p.muertos) { if (z.sale > 10 || z.oculto) continue; const l = Math.hypot(z.x - j.x, z.z - j.z); if (l < d && p.mundo.ve(j.x, j.z, z.x, z.z)) { d = l; q = z; } }
	if (!q) return { giro: giro - mx * 1.8 * dt, ataca: false };
	const falta = Math.atan2(-(q.x - j.x), -(q.z - j.z)) - giro, v = Math.atan2(Math.sin(falta), Math.cos(falta)); return { giro: giro + topar(v * 7 * dt, -3.6 * dt, 3.6 * dt), ataca: d < largo && Math.abs(v) < (a.tipo === 'golpe' ? 0.75 : 0.22) };
}

// ── Los menús con el control ──────────────────────────────────────────────────────────────────────
const TOCABLE = 'button:not(:disabled), input:not(:disabled), select, textarea, a[href]';
const activos = (): HTMLElement[] => { const h = [...document.querySelectorAll<HTMLElement>('[role=dialog]')].filter((e) => getComputedStyle(e).visibility !== 'hidden').at(-1) ?? document.querySelector<HTMLElement>('#app'); return h ? [...h.querySelectorAll<HTMLElement>(TOCABLE)].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; }) : []; };
/** El que queda más cerca hacia ese lado, contando más lo que se aparta de la línea. */
export function vecino<T extends { x: number; y: number }>(l: T[], de: { x: number; y: number }, dx: number, dy: number): T | null {
	let b = Infinity, m: T | null = null; for (const q of l) { const vx = q.x - de.x, vy = q.y - de.y, va = vx * dx + vy * dy, lado = Math.abs(vx * dy) + Math.abs(vy * dx); if (va < 4) continue; const c = va + lado * 2.2; if (c < b) { b = c; m = q; } } return m;
}
export function moverEnfoque(dx: number, dy: number) {
	const l = activos(), a = document.activeElement as HTMLElement | null; if (!l.length) return; if (!a || !l.includes(a)) { (l.find((e) => e.matches('.gordo')) ?? l[0]).focus(); return; }
	// Una barra o una lista se mueven a los lados sin salir de ellas.
	if (dx && a instanceof HTMLInputElement && a.type === 'range') { const p = (+a.max - +a.min) / 10; a.value = String(topar(+a.value + p * dx, +a.min, +a.max)); a.dispatchEvent(new Event('input', { bubbles: true })); return; }
	if (dx && a instanceof HTMLSelectElement) { a.selectedIndex = topar(a.selectedIndex + dx, 0, a.options.length - 1); a.dispatchEvent(new Event('change', { bubbles: true })); return; }
	const en = (e: HTMLElement) => { const r = e.getBoundingClientRect(); return { e, x: r.left + r.width / 2, y: r.top + r.height / 2 }; }; vecino(l.filter((e) => e !== a).map(en), en(a), dx, dy)?.e.focus();
}
export function apretarEnfoque() { const a = document.activeElement as HTMLElement | null; if (a && activos().includes(a)) a.click(); else moverEnfoque(0, 1); }
export const volver = () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
export function otraPestana(d: number) { const t = [...document.querySelectorAll<HTMLElement>('[role=tab]')], i = t.findIndex((e) => e.getAttribute('aria-selected') === 'true'); if (t.length) { const q = t[(i + d + t.length) % t.length]; q.click(); q.focus(); } }
