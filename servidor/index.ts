// Worker de Zadkira: entrega el juego y abre las salas. Cada sala es un Durable Object que corre la partida;
// la fila junta a desconocidos. No guarda nada de quien juega. Desplegarlo espera el sí del dueño.
import { DurableObject } from 'cloudflare:workers';
import { codigoNuevo, esCodigo, esPublica, type DeAqui } from '../src/red/cable';
import { Fila as Orden, LARGO, Sala as Mesa, type Cuerda } from './sala';

import { RUTA as BASE } from '../publicar';
interface Entorno { SALAS: DurableObjectNamespace<Sala>; FILA: DurableObjectNamespace<Fila>; PRENDIDAS: string; FRENO: RateLimit }

export default {
	async fetch(pedido: Request, env: Entorno): Promise<Response> {
		const url = new URL(pedido.url), ruta = url.pathname.replace(BASE, '');
		if (url.pathname === BASE) return Response.redirect(`${url.origin}${BASE}/`, 301);
		const m = ruta.match(/^\/sala\/([a-z2-9]{6})$/), fila = ruta === '/fila' && pedido.method === 'POST';
		if (!m && !fila) return new Response('No encontrado', { status: 404 });
		if (env.PRENDIDAS !== 'si') return new Response('Las salas están apagadas', { status: 503 });
		if (pedido.headers.get('origin') !== url.origin) return new Response('Origen no permitido', { status: 403 });
		// Nadie necesita entrar a cuarenta salas por minuto: esto frena a quien quiera abrirlas por abrir.
		if (!(await env.FRENO.limit({ key: pedido.headers.get('cf-connecting-ip') ?? 'aqui' })).success) return new Response('Más despacio', { status: 429 });
		if (fila) return Response.json({ sala: await env.FILA.getByName('unica').dame() });
		if (m && esCodigo(m[1])) {
			if (pedido.headers.get('upgrade') !== 'websocket') return new Response('Se espera WebSocket', { status: 426 });
			return env.SALAS.getByName(m[1]).fetch(pedido);
		}
		return new Response('No encontrado', { status: 404 });
	}
};
/** La fila de desconocidos. Solo hay una. */
export class Fila extends DurableObject<Entorno> {
	private fila = new Orden(() => codigoNuevo(true));
	dame() { return this.fila.dame(Date.now()); }
	cuenta(codigo: string, hay: number, abierta: boolean, jugando: boolean) { this.fila.cuenta(codigo, hay, abierta, jugando, Date.now()); }
}
export class Sala extends DurableObject<Entorno> {
	private mesa: Mesa | null = null; private late: ReturnType<typeof setInterval> | null = null;
	private poner(codigo: string): Mesa { const p = esPublica(codigo), m: Mesa = new Mesa(codigo, p, () => { if (p) this.ctx.waitUntil(Promise.resolve(this.env.FILA.getByName('unica').cuenta(codigo, m.presentes, m.abierta, m.estado === 'jugando'))); }); return m; }
	/** El reloj corre desde que alguien entra hasta que se van todos: sala vacía, sala dormida y sin gasto. */
	private andar() { this.late ??= setInterval(() => { if (!this.mesa?.paso(Date.now()) && this.late) { clearInterval(this.late); this.late = null; } }, 1000 / 60); }
	async fetch(pedido: Request): Promise<Response> {
		const codigo = new URL(pedido.url).pathname.split('/').pop()!;
		if (!this.mesa || (this.mesa.estado === 'fin' && !this.mesa.presentes)) this.mesa = this.poner(codigo);
		const { 0: cliente, 1: ws } = new WebSocketPair(), mesa = this.mesa; /* Sin esto Cloudflare entrega lo binario como Blob y ninguna entrada llega. */ ws.binaryType = 'arraybuffer'; ws.accept();
		const cuerda: Cuerda = { manda: (d) => { try { ws.send(d); } catch { /* ya se fue */ } }, cierra: () => { try { ws.close(4000); } catch { /* ya se fue */ } } };
		let puesto: ReturnType<Mesa['entra']> = null;
		ws.addEventListener('message', (e) => { const ahora = Date.now(); if (puesto) { mesa.recibe(puesto, e.data as string | ArrayBuffer, ahora); return; } if (typeof e.data !== 'string' || e.data.length > LARGO) return; try { const h = JSON.parse(e.data) as DeAqui; if (h.q === 'hola') { puesto = mesa.entra(cuerda, h, ahora); if (puesto) this.andar(); } } catch { cuerda.cierra(); } });
		const adios = () => { if (puesto) mesa.sale(puesto, cuerda); puesto = null; }; ws.addEventListener('close', adios); ws.addEventListener('error', adios);
		return new Response(null, { status: 101, webSocket: cliente });
	}
}
