// La cuerda con el servidor. Tu cuerpo se adelanta aquí mismo para que responda al instante, y lo demás se
// ve un pelo atrasado y parejo. Cuando llega la palabra del servidor se corrige sin que se note.
import type { Equipo } from '../nucleo/armas';
import type { Oficio } from '../nucleo/datos';
import type { Muerto } from '../nucleo/muertos';
import { mandar, type Entrada, type Evento, type Jugador, type Partida } from '../nucleo/partida';
import { Escribe, escribirEntradas, Lee, leerFoto, redondear, TIPO, VERSION, type DeAlla, type DeAqui, type EventoCon, type Foto, type Orden } from './cable';

/** Lo que ya se vio y se oyó al adelantarse: no se repite cuando lo cuenta el servidor. */
const MIOS = new Set(['clavo', 'zumba', 'esquiva', 'recarga', 'vacio', 'corriente', 'frasco']);
/** Lo que se cuenta apenas llega, sin esperar el atraso: el golpe tiene que sentirse. */
const YA = new Set(['pega', 'muere', 'duele', 'clan', 'arregla', 'pone', 'nope', 'mejora', 'rayo', 'lapida', 'tumba', 'cura', 'brinca', 'eco', 'terca', 'aviva', 'revienta', 'toma']);
const mezcla = (a: number, b: number, k: number) => a + (b - a) * k;
export interface AlOir { sala(m: DeAlla & { q: 'sala' }): void; empieza(m: DeAlla & { q: 'empieza' }): void; cambia(m: DeAlla & { q: 'cambia' }): void; sena(de: number, n: number): void; no(porque: string): void; cae(volviendo: boolean): void }

export class Linea {
	private ws: WebSocket | null = null; private cerrada = false; private intentos = 0;
	private fotos: Foto[] = []; private llegan: Evento[] = []; private salieron = 0;
	private pendientes: Orden[] = []; private porMandar: Orden[] = []; private n = 0; private nueva: Foto | null = null;
	/** Tic del servidor que se está viendo. */
	ve = 0; private atraso = 7; private ultima = 0;
	ping = 0; bytes = 0; desvio = { x: 0, z: 0 }; private idos = new Set<number>(); private vistos = new Map<number, Muerto>();
	constructor(private url: string, private yo: { nombre: string; oficio: Oficio; equipo: Equipo; llave: string }, private oye: AlOir) { this.abrir(); }
	private abrir() {
		const ws = (this.ws = new WebSocket(this.url)); ws.binaryType = 'arraybuffer';
		ws.onopen = () => { this.intentos = 0; this.di({ q: 'hola', v: VERSION, ...this.yo }); };
		ws.onmessage = (m) => { if (this.ws === ws) this.llega(m.data as string | ArrayBuffer); };
		ws.onclose = () => { if (this.ws !== ws || this.cerrada) return; this.ws = null; const sigue = this.intentos < 6; this.oye.cae(sigue); if (sigue) setTimeout(() => { if (!this.cerrada) this.abrir(); }, 400 * 1.7 ** this.intentos++); };
	}
	di(m: DeAqui) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }
	oficio(o: Oficio, equipo: Equipo, nombre: string) { Object.assign(this.yo, { oficio: o, equipo, nombre }); this.di({ q: 'oficio', oficio: o, equipo, nombre }); }
	cerrar() { this.cerrada = true; this.ws?.close(); this.ws = null; }
	private llega(d: string | ArrayBuffer) {
		if (typeof d === 'string') {
			let m: DeAlla; try { m = JSON.parse(d) as DeAlla; } catch { return; }
			if (m.q === 'no') { this.cerrada = true; this.oye.no(m.porque); } else if (m.q === 'sala') this.oye.sala(m); else if (m.q === 'empieza') { this.fotos = []; this.llegan = []; this.pendientes = []; this.porMandar = []; this.n = 0; this.ve = 0; this.nueva = null; this.idos.clear(); this.vistos.clear(); this.oye.empieza(m); } else if (m.q === 'cambia') this.oye.cambia(m); else if (m.q === 'sena') this.oye.sena(m.de, m.n);
			return;
		}
		this.bytes += d.byteLength; const r = new Lee(d), t = r.u8();
		if (t === TIPO.eco) { const p = performance.now() - r.f32(); this.ping = this.ping ? mezcla(this.ping, p, 0.2) : p; return; }
		if (t !== TIPO.foto) return;
		const f = leerFoto(r); if (f.t <= (this.fotos.at(-1)?.t ?? 0)) return;
		// Si llegan disparejas, se mira un poco más atrás para no tartamudear.
		const ya = performance.now(), hueco = this.ultima ? (ya - this.ultima) / (1000 / 60) : 3; this.ultima = ya; this.atraso = Math.max(5, Math.min(16, mezcla(this.atraso, Math.max(6, hueco * 1.6), hueco > this.atraso ? 0.35 : 0.02)));
		if (!f.obras) f.obras = this.fotos.at(-1)?.obras ?? []; this.fotos.push(f); if (this.fotos.length > 40) this.fotos.shift(); this.nueva = f; if (!this.ve) this.ve = f.t - this.atraso;
	}
	/** Un tic de quien juega: guarda lo que pide, adelanta su cuerpo y pone lo demás donde toca. Devuelve lo que hay que ver y oír. */
	tic(p: Partida, yo: Jugador, pide: Entrada): Evento[] {
		const e = redondear(pide); e.visto = Math.max(0, Math.round(this.ve)); const o = { n: (this.n = (this.n + 1) & 65535), e };
		const eventos: Evento[] = [];
		if (this.nueva) { this.corregir(p, yo, this.nueva); this.nueva = null; }
		this.ver(p, yo, eventos);
		this.pendientes.push(o); this.porMandar.push(o); if (this.pendientes.length > 90) this.pendientes.shift();
		p.sombra = true; p.eventos = []; if (p.fase === 'prepara' || p.fase === 'pelea') mandar(p, yo, e); eventos.push(...p.eventos); p.eventos = [];
		if (this.porMandar.length >= 3) { if (this.ws?.readyState === 1) this.ws.send(escribirEntradas(this.porMandar)); this.porMandar = []; if (++this.salieron % 20 === 1 && this.ws?.readyState === 1) { const w = new Escribe(5); w.u8(TIPO.eco); w.f32(performance.now()); this.ws.send(w.sacar()); } }
		this.desvio.x *= 0.86; this.desvio.z *= 0.86;
		return eventos;
	}
	/** Toma lo que dijo el servidor de mi cuerpo y repite encima lo que todavía no le ha llegado. */
	private corregir(p: Partida, yo: Jugador, f: Foto) {
		const s = f.jugadores.find((j) => j.id === yo.id); if (!s) return;
		const x = yo.x, z = yo.z; Object.assign(yo, s);
		this.pendientes = this.pendientes.filter((o) => ((o.n - f.ya + 65536) & 65535) < 32768 && o.n !== f.ya);
		p.sombra = true; for (const o of this.pendientes) mandar(p, yo, o.e); p.eventos = [];
		const dx = x + this.desvio.x - yo.x, dz = z + this.desvio.z - yo.z; if (Math.hypot(dx, dz) < 3) { this.desvio.x = dx; this.desvio.z = dz; } else this.desvio.x = this.desvio.z = 0;
	}
	private ver(p: Partida, yo: Jugador, eventos: Evento[]) {
		const l = this.fotos, u = l.at(-1); if (!u) return;
		// El reloj se acerca solo a donde debe ir, sin brincos.
		const meta = u.t + (performance.now() - this.ultima) / (1000 / 60) - this.atraso, d = meta - this.ve; this.ve += Math.abs(d) > 40 ? d : 1 + Math.max(-0.25, Math.min(0.25, d * 0.05)); if (this.ve > u.t) this.ve = u.t;
		while (l.length > 2 && l[1].t <= this.ve) l.shift();
		const a = l[0], b = l[1] ?? a, k = b.t > a.t ? Math.max(0, Math.min(1, (this.ve - a.t) / (b.t - a.t))) : 0, va = Math.max(0, Math.round(this.ve - a.t));
		for (const f of l) { const quedan: EventoCon[] = []; for (const e of f.eventos) { if (MIOS.has(e.q) && e.a === yo.id) continue; if (e.q === 'yunque' && e.b === 1 && e.a === yo.id) continue; if (YA.has(e.q) || e.t <= this.ve) { if (e.q === 'muere') this.idos.add(e.a); eventos.push(e); } else quedan.push(e); } f.eventos = quedan; }
		p.t = Math.floor(this.ve); p.fase = a.fase; if (u.fase === 'gana' || u.fase === 'pierde') p.fase = u.fase; p.oleada = a.oleada; p.reloj = Math.max(0, a.reloj - va); Object.assign(p.farol, u.farol, { x: mezcla(a.farol.x, b.farol.x, k), z: mezcla(a.farol.z, b.farol.z, k) }); if (p.farol.lleva === yo.id) { p.farol.x = yo.x; p.farol.z = yo.z; } if (p.cola.length !== a.cola) p.cola = new Array(a.cola); p.obras = u.obras ?? []; p.avisos = a.avisos.map((q) => ({ ...q, t: q.t - va })); p.ollas = a.ollas; p.nubes = a.nubes.map((n) => ({ ...n, t: n.t - va })); u.juegos.forEach((q, i) => { if (p.juegos[i]) Object.assign(p.juegos[i], q); });
		p.vuelos = b.vuelos.map((v) => { const q = a.vuelos.find((w) => w.id === v.id); return q ? { ...v, x: mezcla(q.x, v.x, k), y: mezcla(q.y, v.y, k), z: mezcla(q.z, v.z, k) } : v; });
		const luego = new Map(b.muertos.map((z) => [z.id, z])); p.muertos = [];
		for (const z of a.muertos) {
			if (this.idos.has(z.id)) continue;
			const q = luego.get(z.id) ?? z; let m = this.vistos.get(z.id); if (!m) { m = { ...z }; this.vistos.set(z.id, m); }
			Object.assign(m, z); m.x = mezcla(z.x, q.x, k); m.z = mezcla(z.z, q.z, k); m.giro = z.giro + Math.atan2(Math.sin(q.giro - z.giro), Math.cos(q.giro - z.giro)) * k; m.vida = u.muertos.find((w) => w.id === z.id)?.vida ?? z.vida; m.dolio = u.muertos.find((w) => w.id === z.id)?.dolio ?? z.dolio;
			if (z.ataca) m.ataca = Math.max(1, z.ataca - va); if (z.sale) m.sale = Math.max(0, z.sale - va); if (z.plan) m.pt = z.pt + va; p.muertos.push(m);
		}
		if (this.vistos.size > 150) this.vistos.clear();
		for (const j of p.jugadores) { if (j.id === yo.id) continue; const s = a.jugadores.find((q) => q.id === j.id), q = b.jugadores.find((w) => w.id === j.id); if (!s || !q) continue; Object.assign(j, s); j.x = mezcla(s.x, q.x, k); j.z = mezcla(s.z, q.z, k); j.giro = s.giro + Math.atan2(Math.sin(q.giro - s.giro), Math.cos(q.giro - s.giro)) * k; if (s.accion && !s.congela) j.at = s.at + va; }
	}
}
