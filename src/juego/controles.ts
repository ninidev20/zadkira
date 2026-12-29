// Teclado y ratón, dedos o control de consola: todo termina en la misma forma de pedir.
// La captura del ratón y el toque que inventa clics se tratan como en Pumzaka, que ya está probada.
import { topar } from '../motor/mates';
import type { Ajustes } from './ajustes';
import { mapaDe, type Accion } from './teclas';

export type Aparato = 'teclado' | 'tactil' | 'control';
export interface Pedido { mx: number; mz: number; atacar: boolean; segundo: boolean; habilidad: boolean; esquivar: boolean; recargar: boolean; listo: boolean; /** 1 a 3 si tocó un número. */ numero: number; construir: boolean; voltear: boolean; cargar: boolean; senas: boolean; cancelar: boolean }

export class Controles {
	aparato: Aparato = 'teclado';
	giro = 0; alza = -0.12;
	activo = false; atrapado = false;
	dedo = { mx: 0, mz: 0, atacar: false, segundo: false, habilidad: false };
	/** Freno de la mirada cuando la cruz pasa sobre alguien: solo dedos y control. */
	freno = 1;
	private teclas: Record<string, Accion> = {};
	private abajo = new Set<string>(); private toque = new Set<string>(); private numero = 0;
	private quita: (() => void)[] = []; private arrastra = false; private tocado = -9999; private antes: boolean[] = [];

	constructor(private lienzo: HTMLElement, private ajustes: () => Ajustes, private avisa: { pausa(): void; aparato(a: Aparato): void; tecla?(e: KeyboardEvent): void }) {
		this.aprender();
		const en = <K extends keyof WindowEventMap>(t: K, f: (e: WindowEventMap[K]) => void, o?: AddEventListenerOptions, q: EventTarget = window) => { q.addEventListener(t, f as EventListener, o); this.quita.push(() => q.removeEventListener(t, f as EventListener, o)); };
		en('keydown', (e) => {
			if (!this.activo || (e.target as HTMLElement)?.tagName === 'INPUT') return;
			if (e.code === 'Escape' || e.code === 'KeyP') { if (!this.atrapado || e.code === 'KeyP') this.avisa.pausa(); return; }
			if (/^(Digit|Numpad)[1-5]$/.test(e.code)) { this.numero = +e.code.slice(-1); this.usa('teclado'); return; }
			const k = this.teclas[e.code]; if (!k) return;
			e.preventDefault(); this.usa('teclado'); if (!e.repeat) this.avisa.tecla?.(e);
			if (!e.repeat) { this.abajo.add(k); this.toque.add(k); }
		});
		en('keyup', (e) => { const k = this.teclas[e.code]; if (k) this.abajo.delete(k); });
		en('blur', () => this.soltarTodo());
		en('touchstart', () => { this.tocado = performance.now(); if (this.activo) this.usa('tactil'); }, { passive: true, capture: true });
		en('mousedown', (e) => {
			// Después de un toque el navegador inventa un clic: ese no cuenta.
			if (!this.activo || e.target !== this.lienzo || performance.now() - this.tocado < 1200) return;
			this.usa('teclado'); if (!this.atrapado) this.atrapar();
			this.arrastra = true; const k = e.button === 0 ? 'ataca' : e.button === 2 ? 'segundo' : ''; if (k) { this.abajo.add(k); this.toque.add(k); }
		});
		en('mouseup', (e) => { this.arrastra = false; this.abajo.delete(e.button === 0 ? 'ataca' : 'segundo'); });
		en('mousemove', (e) => {
			if (!this.activo || (!this.atrapado && !this.arrastra) || Math.abs(e.movementX) > 600 || Math.abs(e.movementY) > 600) return;
			const s = 0.0022 * this.ajustes().raton; this.mirar(e.movementX * s, e.movementY * s);
		});
		en('contextmenu', (e) => { if (this.activo) e.preventDefault(); });
		en('wheel', (e) => { if (this.activo && Math.abs(e.deltaY) > 3) this.toque.add('voltear'); }, { passive: true });
		en('pointerlockchange' as 'blur', () => { const a = this.atrapado; this.atrapado = document.pointerLockElement === this.lienzo; if (this.atrapado && !this.activo) { this.soltar(); return; } if (a && !this.atrapado) { this.soltarTodo(); if (this.activo) this.avisa.pausa(); } }, undefined, document);
	}
	/** Las teclas cambiaron en Ajustes. */
	aprender() { this.teclas = mapaDe(this.ajustes().teclas); }
	/** Pide el ratón. Si el navegador no deja, se mira arrastrando. */
	atrapar() {
		if (this.aparato === 'tactil') return;
		try { const r = (this.lienzo.requestPointerLock as (o?: object) => Promise<void> | void)({ unadjustedMovement: true }); r?.catch?.(() => { try { void (this.lienzo.requestPointerLock() as unknown as Promise<void>)?.catch?.(() => {}); } catch { /* se arrastra */ } }); } catch { /* se arrastra */ }
	}
	soltar() { try { if (document.pointerLockElement) document.exitPointerLock(); } catch { /* igual */ } }
	soltarTodo() { this.abajo.clear(); this.toque.clear(); this.numero = 0; this.arrastra = false; Object.assign(this.dedo, { mx: 0, mz: 0, atacar: false, segundo: false, habilidad: false }); }
	usa(a: Aparato) { if (a !== this.aparato) { this.aparato = a; this.avisa.aparato(a); } }
	mirar(dx: number, dy: number) { if (this.ajustes().invertir) dy = -dy; this.giro -= dx; this.alza = topar(this.alza - dy, -0.95, 0.62); }
	/** Un toque corto cuenta aunque el dedo se levante antes del siguiente tic. */
	tocar(n: string) { this.toque.add(n); }
	poner(n: number) { this.numero = n; }
	/** Mirada con el dedo: despacio es fina y con un tirón da media vuelta. */
	arrastrar(dx: number, dy: number, dt = 16) { const v = Math.hypot(dx, dy) / dt, s = 0.0082 * (1 + Math.min(1, v / 1.4) * 0.9) * this.ajustes().dedo * this.freno; this.usa('tactil'); this.mirar(dx * s, dy * s * 0.8); }

	leer(dt: number): Pedido {
		const k = (n: string) => this.abajo.has(n) || this.toque.has(n), una = (n: string) => this.toque.has(n), d = this.dedo;
		const e: Pedido = { mx: (k('der') ? 1 : 0) - (k('izq') ? 1 : 0) + d.mx, mz: (k('arriba') ? 1 : 0) - (k('abajo') ? 1 : 0) + d.mz, atacar: k('ataca') || d.atacar, segundo: k('segundo') || d.segundo, habilidad: k('habilidad') || d.habilidad, esquivar: una('esquiva'), recargar: una('recarga'), listo: una('listo'), numero: this.numero, construir: una('construir'), voltear: una('voltear'), cargar: una('cargar'), senas: una('senas'), cancelar: una('cancela') };
		const c = typeof navigator.getGamepads === 'function' ? [...navigator.getGamepads()].find((g) => g && g.mapping === 'standard') : null;
		if (c) {
			const zona = (v: number) => (Math.abs(v) < 0.14 ? 0 : (v - Math.sign(v) * 0.14) / 0.86), [lx, ly, rx, ry] = c.axes.map(zona), b = c.buttons.map((q) => q.pressed || q.value > 0.4), ya = (i: number) => b[i] && !this.antes[i];
			if (lx || ly || rx || ry || b.some(Boolean)) this.usa('control');
			if (this.aparato === 'control') {
				e.mx += lx; e.mz -= ly; const cu = (v: number) => Math.sign(v) * Math.abs(v) ** 1.7, s = 3.6 * dt * this.ajustes().raton * this.freno; this.mirar(cu(rx) * s, cu(ry) * s * 0.7);
				e.atacar ||= b[7]; e.segundo ||= b[6]; e.habilidad ||= b[5]; e.esquivar ||= ya(0) || ya(1); e.recargar ||= ya(2); e.construir ||= ya(3); e.voltear ||= ya(4); e.cargar ||= ya(4); e.listo ||= ya(8); e.senas ||= ya(11); if (ya(14)) e.numero = 1; if (ya(12)) e.numero = 2; if (ya(15)) e.numero = 3; if (ya(13)) e.numero = 4; if (ya(9)) this.avisa.pausa();
			}
			this.antes = b;
		}
		return e;
	}
	private repite = 0; private iba = '';
	/** El control en los menús: la cruceta o la palanca mueven, A aprieta, B vuelve y los gatillos de arriba cambian de hoja. */
	navegar(dt: number, h: { mueve(x: number, y: number): void; aprieta(): void; vuelve(): void; pestana(d: number): void; sigue(): void }) {
		const c = typeof navigator.getGamepads === 'function' ? [...navigator.getGamepads()].find((g) => g && g.mapping === 'standard') : null; if (!c) return;
		const b = c.buttons.map((q) => q.pressed || q.value > 0.4), ya = (i: number) => b[i] && !this.antes[i], [x, y] = c.axes, dx = b[15] || x > 0.6 ? 1 : b[14] || x < -0.6 ? -1 : 0, dy = dx ? 0 : b[13] || y > 0.6 ? 1 : b[12] || y < -0.6 ? -1 : 0, va = dx || dy ? `${dx},${dy}` : '';
		if (va || b.some(Boolean)) this.usa('control'); if (va && (va !== this.iba || (this.repite -= dt) <= 0)) { this.repite = va === this.iba ? 0.12 : 0.38; h.mueve(dx, dy); } this.iba = va;
		if (ya(0)) h.aprieta(); else if (ya(1)) h.vuelve(); else if (ya(4)) h.pestana(-1); else if (ya(5)) h.pestana(1); else if (ya(9)) h.sigue(); this.antes = b;
	}
	/** Se llama cuando al menos un tic ya usó lo leído. */
	usado() { this.toque.clear(); this.numero = 0; }
	cerrar() { this.quita.forEach((f) => f()); this.soltar(); }
}
