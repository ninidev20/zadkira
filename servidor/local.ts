// El mismo servidor, en tu máquina y sin Cloudflare: `bun run servidor`. Sirve dist/ y las salas.
import { codigoNuevo, esCodigo, esPublica, type DeAqui } from '../src/red/cable';
import { Fila, Sala, type Cuerda } from './sala';
interface Dato { sala: Sala; cuerda: Cuerda; puesto: ReturnType<Sala['entra']> }
const salas = new Map<string, Sala>(), fila = new Fila(() => codigoNuevo(true));
const dame = (c: string) => { let s = salas.get(c); if (!s || (s.estado === 'fin' && !s.presentes)) { const p = esPublica(c); s = new Sala(c, p, () => { const q = salas.get(c); if (p && q) fila.cuenta(c, q.presentes, q.abierta, q.estado === 'jugando', Date.now()); }); salas.set(c, s); } return s; };
const s = Bun.serve<Dato>({
	port: +(process.env.PORT ?? 8787),
	async fetch(r, srv) {
		const ruta = new URL(r.url).pathname;
		if (ruta === '/fila') return Response.json({ sala: fila.dame(Date.now()) }, { headers: { 'access-control-allow-origin': '*' } });
		const c = ruta.match(/^\/sala\/([a-z2-9]{6})$/)?.[1]; if (c && esCodigo(c)) return srv.upgrade(r, { data: { sala: dame(c), cuerda: null as never, puesto: null } }) ? undefined : new Response('Se espera WebSocket', { status: 426 });
		return ruta === '/' ? new Response(Bun.file('dist/index.html')) : new Response('No encontrado', { status: 404 });
	},
	websocket: {
		open(ws) { ws.binaryType = 'uint8array'; ws.data.cuerda = { manda: (d) => { ws.send(d); }, cierra: () => ws.close(4000) }; },
		message(ws, m) { const d = ws.data; if (d.puesto) d.sala.recibe(d.puesto, m as string | Uint8Array, Date.now()); else if (typeof m === 'string') { try { const h = JSON.parse(m) as DeAqui; if (h.q === 'hola') d.puesto = d.sala.entra(d.cuerda, h, Date.now()); } catch { ws.close(); } } },
		close(ws) { if (ws.data.puesto) ws.data.sala.sale(ws.data.puesto, ws.data.cuerda); }
	}
});
// Una sala vacía se guarda medio minuto: el que la pidió puede venir llegando.
const vacias = new Map<string, number>();
setInterval(() => { const t = Date.now(); for (const [c, q] of salas) { q.paso(t); if (q.presentes) vacias.delete(c); else if (!vacias.has(c)) vacias.set(c, t); else if (t - vacias.get(c)! > 30_000) { salas.delete(c); vacias.delete(c); } } }, 1000 / 60);
console.log(`Zadkira en http://localhost:${s.port}`);
