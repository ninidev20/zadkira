import type { Juego } from '../juego/juego.svelte';
/** El hueco por donde se ve la plaza detrás de una hoja: le dice a la cámara dónde encuadrar. */
export const ventana = (j: Juego) => (n: HTMLElement) => {
	const mide = () => { const r = n.getBoundingClientRect(), w = innerWidth || 1, h = innerHeight || 1; j.enmarcar(r.left / w, r.top / h, r.width / w, r.height / h); }; mide();
	const o = typeof ResizeObserver === 'function' ? new ResizeObserver(mide) : null; o?.observe(n); addEventListener('resize', mide); return () => { o?.disconnect(); removeEventListener('resize', mide); };
};
