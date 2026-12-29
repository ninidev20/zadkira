// Los dedos sobre la pantalla. Se leen como toques y se reclaman al momento: así ni la página ni la app que
// la tenga abierta se quedan con el arrastre. Es el mismo camino que ya funcionó en un Android de verdad.
import type { Controles } from './controles';

export type Boton = 'atacar' | 'segundo' | 'habilidad' | 'esquivar' | 'recargar' | 'obras' | 'listo' | 'pausa' | 'voltear' | 'cargar' | 'senas' | `sena${1 | 2 | 3 | 4}` | `obra${1 | 2 | 3 | 4 | 5 | 6}` | `carta${1 | 2 | 3}`;
interface Dedo { que: 'palanca' | 'mira' | Boton; x: number; y: number; t: number }
export interface Palanca { x: number; y: number; dx: number; dy: number }
export const RADIO = 52;
const SOSTIENE = ['atacar', 'segundo', 'habilidad'];

export class Dedos {
	private dedos = new Map<number, Dedo>(); private quita: (() => void)[] = [];
	palanca: Palanca | null = null;
	constructor(zona: HTMLElement, private c: Controles, private avisa: { toca(b: Boton): void; palanca(p: Palanca | null): void; zurdo?(): boolean; /** Se camina desde cualquier parte. */ unaMano?(): boolean;  }) {
		const en = (t: string, f: (e: never) => void) => { const o: AddEventListenerOptions = { passive: false }; zona.addEventListener(t, f as EventListener, o); this.quita.push(() => zona.removeEventListener(t, f as EventListener, o)); };
		const toque = (f: (id: number, x: number, y: number) => void) => (e: TouchEvent) => { if (e.cancelable) e.preventDefault(); for (const q of e.changedTouches) f(q.identifier, q.clientX, q.clientY); };
		en('touchstart', toque((id, x, y) => this.pone(id, x, y))); en('touchmove', toque((id, x, y) => this.mueve(id, x, y))); en('touchend', toque((id) => this.suelta(id))); en('touchcancel', toque((id) => this.suelta(id)));
		const puntero = (f: (e: PointerEvent) => void) => (e: PointerEvent) => { if (e.pointerType !== 'mouse' && !('ontouchstart' in window)) f(e); };
		en('pointerdown', puntero((e) => { try { zona.setPointerCapture(e.pointerId); } catch { /* sigue igual */ } this.pone(e.pointerId, e.clientX, e.clientY); })); en('pointermove', puntero((e) => this.mueve(e.pointerId, e.clientX, e.clientY))); en('pointerup', puntero((e) => this.suelta(e.pointerId))); en('pointercancel', puntero((e) => this.suelta(e.pointerId)));
		en('contextmenu', (e: Event) => e.preventDefault());
	}
	private pone(id: number, x: number, y: number) {
		this.c.usa('tactil');
		const b = (document.elementFromPoint(x, y) as Element | null)?.closest<HTMLElement>('[data-b]')?.dataset.b as Boton | undefined;
		if (b) {
			this.dedos.set(id, { que: b, x, y, t: performance.now() });
			if (SOSTIENE.includes(b)) { (this.c.dedo as Record<string, unknown>)[b] = true; this.c.tocar(b === 'atacar' ? 'ataca' : b); } else this.avisa.toca(b);
			return;
		}
		if ((this.avisa.unaMano?.() || (this.avisa.zurdo?.() ? innerWidth - x : x) < innerWidth * 0.45) && ![...this.dedos.values()].some((d) => d.que === 'palanca')) { this.dedos.set(id, { que: 'palanca', x, y, t: 0 }); this.palanca = { x, y, dx: 0, dy: 0 }; this.avisa.palanca(this.palanca); return; }
		this.dedos.set(id, { que: 'mira', x, y, t: performance.now() });
	}
	private mueve(id: number, x: number, y: number) {
		const d = this.dedos.get(id); if (!d) return;
		if (d.que === 'palanca') {
			let dx = x - d.x, dy = y - d.y; const l = Math.hypot(dx, dy);
			// Si el pulgar se va lejos, la palanca lo sigue.
			if (l > RADIO) { d.x += (dx / l) * (l - RADIO); d.y += (dy / l) * (l - RADIO); dx *= RADIO / l; dy *= RADIO / l; }
			const f = Math.min(1, l / RADIO), k = f < 0.14 ? 0 : 1 / (Math.max(l, 1) > RADIO ? RADIO : Math.max(l, 1)) * Math.min(1, (f - 0.14) / 0.6);
			this.c.dedo.mx = dx * k; this.c.dedo.mz = -dy * k; this.palanca = { x: d.x, y: d.y, dx, dy }; this.avisa.palanca(this.palanca); return;
		}
		// También se mira arrastrando desde el botón de atacar.
		if (d.que === 'mira' || SOSTIENE.includes(d.que)) { const t = performance.now(); this.c.arrastrar(x - d.x, y - d.y, Math.max(4, t - d.t)); d.t = t; d.x = x; d.y = y; }
	}
	private suelta(id: number) {
		const d = this.dedos.get(id); this.dedos.delete(id); if (!d) return;
		if (d.que === 'palanca') { this.palanca = null; this.c.dedo.mx = this.c.dedo.mz = 0; this.avisa.palanca(null); }
		else if (SOSTIENE.includes(d.que) && ![...this.dedos.values()].some((q) => q.que === d.que)) (this.c.dedo as Record<string, unknown>)[d.que] = false;
	}
	cerrar() { for (const id of [...this.dedos.keys()]) this.suelta(id); this.quita.forEach((f) => f()); }
}
