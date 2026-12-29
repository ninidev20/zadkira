// Corre el juego YA COMPILADO sin navegador: una página de mentira, un WebGL de verdad por software y un
// reloj que se mueve a mano. Sirve para jugar partidas enteras en las pruebas y sacar fotos de lo que sale.
import crear from 'gl';
import sharp from 'sharp';
import { Window } from 'happy-dom';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export async function abrir(w: number, h: number, tactil = false, pagina = 'dist/index.html', url = 'https://juego.prueba/#prueba', idioma = 'es-PA') {
	const win = new Window({ url, width: w, height: h, settings: { disableCSSFileLoading: true, disableJavaScriptFileLoading: true } } as never) as unknown as Record<string, any>;
	const html = readFileSync(pagina, 'utf8'), gl = crear(w, h, { preserveDrawingBuffer: true, antialias: false }) as any, errores: unknown[] = [];
	win.document.body.innerHTML = '<div id="app"></div>'; for (const [m] of html.matchAll(/<meta name="zadkira:[^>]*>/g)) win.document.head.insertAdjacentHTML('beforeend', m);
	for (const [, id, d] of html.matchAll(/<script type="[a-z]+\/[a-z]+" id="((?:luz|idioma):\w+)">([^<]*)<\/script>/g)) { const q = win.document.createElement('div'); q.id = id; q.setAttribute('translate', 'no'); q.textContent = d; win.document.body.append(q); }
	const rep = gl.texImage2D.bind(gl);
	let cola: ((t: number) => void)[] = [], ahora = 0;
	gl.texImage2D = (...a: any[]) => (a.length === 6 ? rep(a[0], 0, a[2], a[5].width, a[5].height, 0, a[3], a[4], a[5].px) : rep(...a));
	win.HTMLCanvasElement.prototype.getContext = (t: string) => (t === 'webgl' ? gl : null);
	Object.defineProperty(win.HTMLElement.prototype, 'clientWidth', { get: () => w, configurable: true });
	Object.defineProperty(win.HTMLElement.prototype, 'clientHeight', { get: () => h, configurable: true });
	win.HTMLElement.prototype.setPointerCapture = () => {};
	win.matchMedia = (q: string) => ({ matches: q.includes('coarse') ? tactil : q.includes('fine') ? !tactil : false, addEventListener() {} });
	win.requestAnimationFrame = (f: (t: number) => void) => cola.push(f);
	let bloqueo: unknown = null;
	Object.defineProperty(win.document, 'pointerLockElement', { get: () => bloqueo });
	win.HTMLCanvasElement.prototype.requestPointerLock = function () { bloqueo = this; win.document.dispatchEvent(new win.Event('pointerlockchange')); return Promise.resolve(); };
	win.document.exitPointerLock = () => { bloqueo = null; win.document.dispatchEvent(new win.Event('pointerlockchange')); };
	class Imagen { onload?: () => void; width = 0; height = 0; px = new Uint8Array(); set src(u: string) { void sharp(Buffer.from(u.split(',')[1], 'base64')).removeAlpha().raw().toBuffer({ resolveWithObject: true }).then(({ data, info }) => { this.width = info.width; this.height = info.height; this.px = new Uint8Array(data); this.onload?.(); }); } }
	win.Image = Imagen;
	Object.defineProperty(win.navigator, 'languages', { get: () => [idioma], configurable: true });
	for (const k of ['window', 'document', 'navigator', 'location', 'history', 'localStorage', 'HTMLElement', 'Element', 'Node', 'Text', 'Comment', 'CustomEvent', 'KeyboardEvent', 'MouseEvent', 'PointerEvent', 'matchMedia', 'requestAnimationFrame', 'Image', 'HTMLCanvasElement', 'HTMLInputElement', 'HTMLMediaElement', 'SVGElement', 'getComputedStyle', 'DocumentFragment', 'HTMLTemplateElement', 'MutationObserver', 'customElements', 'addEventListener', 'removeEventListener', 'innerWidth', 'innerHeight'])
		Object.defineProperty(globalThis, k, { value: k === 'window' ? win : typeof win[k] === 'function' && /^(add|remove|get|match|request)/.test(k) ? win[k].bind(win) : win[k], configurable: true, writable: true });
	(globalThis as any).devicePixelRatio = 1;
	process.on('unhandledRejection', (e) => errores.push(e));
	const js = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n'), f = join(mkdtempSync(join(tmpdir(), 'zad-')), 'juego.mjs');
	writeFileSync(f, js.replace(/<\\\/script/g, '</script'));
	const t0 = performance.now();
	await import(f);
	await new Promise((r) => setTimeout(r, 120));
	const mesa = {
		win, gl, errores, arranque: performance.now() - t0,
		get j() { return win.zadkira; },
		async pasar(segundos: number, cada?: (t: number) => void, hz = 60) {
			for (let i = 0; i < segundos * hz; i++) { cada?.(i / hz); const q = cola; cola = []; ahora += 1000 / hz; for (const g of q) g(ahora); if (i % 20 === 0) await new Promise((r) => setTimeout(r, 0)); }
		},
		/** Como `pasar`, pero al paso del reloj de verdad: hace falta cuando hay red. */
		async vivir(segundos: number, cada?: () => void) { const t0 = performance.now(); let n = 0; while (performance.now() - t0 < segundos * 1000) { cada?.(); const q = cola; cola = []; const t = performance.now(); ahora = Math.max(ahora + 1, t); for (const g of q) g(ahora); n++; await new Promise((r) => setTimeout(r, Math.max(1, 16 - (performance.now() - t)))); } return n / segundos; },
		tecla(c: string, abajo = true) { win.dispatchEvent(new win.KeyboardEvent(abajo ? 'keydown' : 'keyup', { code: c, bubbles: true })); },
		raton(dx: number, dy: number) { const e = new win.MouseEvent('mousemove', { bubbles: true }); Object.defineProperties(e, { movementX: { value: dx }, movementY: { value: dy } }); win.dispatchEvent(e); },
		clic(b: number, abajo = true) { win.document.querySelector('canvas').dispatchEvent(new win.MouseEvent(abajo ? 'mousedown' : 'mouseup', { button: b, bubbles: true })); },
		boton(t: string) { const b = [...win.document.querySelectorAll('button')].find((q: any) => q.textContent.trim() === t || q.getAttribute('aria-label') === t) as any; if (!b) throw new Error('No hay botón ' + t); b.click(); },
		texto: () => win.document.getElementById('app').textContent.replace(/\s+/g, ' '),
		async foto(ruta: string) { const d = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d); for (let i = 3; i < d.length; i += 4) d[i] = 255; await sharp(d, { raw: { width: w, height: h, channels: 4 } }).flip().png().toFile(ruta); }
	};
	return mesa;
}
