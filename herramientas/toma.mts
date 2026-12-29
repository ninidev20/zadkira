// Graba tomas de video del juego sin navegador, jugadas por un compañero del juego en tu lugar, con todo lo que sonó.
// Cada toma se describe en JSON. Uso: tsx herramientas/toma.mts <carpeta> <nombre> '{"mapa":"feria","oficio":"bombera",…}'
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { Bot, MANOS } from '../src/nucleo/bot';
import { sacarMuerto } from '../src/nucleo/muertos';
import { abrir } from './mesa';

interface Toma { mapa: string; oficio: string; arma?: string; ropa?: string; seg: number; salta?: number; oleada?: number; con?: number; modo?: string; semilla?: number; giro?: number; en?: [number, number]; cam?: 'juego' | 'orbita' | 'jefe' | 'frente' | 'cerca' | 'farol' | 'menu'; pon?: [number, number, string][]; obras?: [string, number, number, number][]; quieto?: boolean; radio?: number; vel?: number; fija?: [number, number, number, number, number, number?]; clavos?: number; ahora?: boolean; pagina?: string; codigo?: string; cada?: string }
const [, , carpeta, nombre, texto] = process.argv, o = JSON.parse(texto) as Toma, [W, H] = (process.env.TAM ?? '1080x1920').split('x').map(Number), FPS = 30; mkdirSync(carpeta, { recursive: true });

// Un parlante de mentira: anota qué sonó, cuándo, qué tan duro y de qué lado.
let ahora = 0, graba = false; const sono: object[] = [], ondas: (Float32Array | undefined)[] = [];
class Perilla { constructor(public value = 0) {} setTargetAtTime(v: number) { this.value = v; } setValueAtTime(v: number) { this.value = v; } linearRampToValueAtTime(v: number) { this.value = v; } exponentialRampToValueAtTime(v: number) { this.value = v; } cancelScheduledValues() {} }
class Nodo { a: Nodo | null = null; gain = new Perilla(1); pan = new Perilla(); frequency = new Perilla(); Q = new Perilla(); threshold = new Perilla(); ratio = new Perilla(); attack = new Perilla(); release = new Perilla(); knee = new Perilla(); type = ''; connect(n: Nodo) { this.a = n; return n; } disconnect() {} }
class Fuente extends Nodo { buffer: { n: number; d: Float32Array } | null = null; playbackRate = new Perilla(1); loop = false; stop() {} start() { if (!graba || this.loop || !this.buffer) return; let v = 1, p = 0, corte = 0; for (let n = this.a; n; n = n.a) { v *= n.gain.value; p += n.pan.value; if (n.type === 'lowpass') corte = n.frequency.value; } ondas[this.buffer.n] ??= this.buffer.d; sono.push({ t: ahora, n: this.buffer.n, v, p, r: this.playbackRate.value, corte }); } }
class Parlante { state = 'running'; destination = new Nodo(); get currentTime() { return ahora; } async resume() {} async suspend() {} createGain() { return new Nodo(); } createDynamicsCompressor() { return new Nodo(); } createStereoPanner() { return new Nodo(); } createBiquadFilter() { return new Nodo(); } createBuffer(_c: number, l: number) { const d = new Float32Array(l), n = ondas.length++; return { n, d, getChannelData: () => d }; } createBufferSource() { return new Fuente(); } }
Object.assign(globalThis, { AudioContext: Parlante });

const m = await abrir(W, H, false, o.pagina ?? 'dist/index.html'), j = m.j, gl = m.gl, corto = (x: number) => Math.atan2(Math.sin(x), Math.cos(x));
Object.assign(j.ajustes, { calidad: 'alta', musica: 0, sonido: 1, ambiente: 0.5, numeros: false, companeros: o.con ?? 0, oficio: o.oficio, guiada: true, dureza: 'normal', modo: o.modo ?? 'noche', temblor: true });
j.progreso.hierro = 9999; if (o.arma) { j.progreso.armas[o.arma] = 4; j.progreso.lleva[o.oficio] = o.arma; }
j.mapa(o.mapa); await m.pasar(0.3); if (o.codigo) new Function('j', 'm', o.codigo)(j, m);
if (o.cam !== 'menu') {
	j.jugar(o.semilla ?? 3); await m.pasar(0.3);
	if (o.en) { j.yo.x = o.en[0]; j.yo.z = o.en[1]; } j.yo.clavos = o.clavos ?? 200; let g = o.giro ?? 0, a = -0.1; j.controles.giro = g;
	if (o.oleada) j.p.oleada = o.oleada; if (o.pon) { j.p.fase = 'pelea'; j.p.cola = [{ clase: 'tieso', puerta: 0 }]; j.p.sale = 1e9; j.p.muertos = []; for (const [x, z, c] of o.pon) { const q = sacarMuerto(j.p, c as 'tieso', 0, x, z); q.sale = 0; } } else if (o.ahora) j.p.reloj = 1;
	const b = new Bot(j.yo.id, { ...MANOS.buena }, 5), k = 1 - Math.exp(-7 / 60), suya = j.entrada.bind(j);
	j.entrada = () => { if (o.quieto) return { ...suya(), x: 0, z: 0 }; const e = b.decidir(j.p); g += corto(e.giro - g) * k; a += (Math.max(-0.35, Math.min(0.1, e.alza)) * 0.5 - 0.06 - a) * k * 0.5; j.controles.giro = g; j.controles.alza = a; return e; };
	const normal = j.camara.bind(j); let t = 0;
	const mira = (x: number, y: number, z: number, hx: number, hy: number, hz: number, fov = 1.1) => { const dx = hx - x, dy = hy - y, dz = hz - z; Object.assign(j.cam, { x, y, z, giro: Math.atan2(-dx, -dz), alza: Math.atan2(dy, Math.hypot(dx, dz)), ladeo: 0, fov }); };
	j.camara = (dt: number, q: number) => {
		normal(dt, q); t += dt; const r = o.radio ?? 5, w = (o.giro ?? 0) + t * (o.vel ?? 0.35), s = j.susto ** 2 * 0.12, tr = Math.sin(j.t * 50) * s;
		if (o.fija) { const [x, y, z, gi, al, f] = o.fija; Object.assign(j.cam, { x: x - Math.sin(gi) * t * (o.vel ?? 0), y: y + tr, z: z - Math.cos(gi) * t * (o.vel ?? 0), giro: gi, alza: al, ladeo: 0, fov: f ?? 1.15 }); }
		else if (o.cam === 'orbita' || o.cam === 'farol') { const c = o.cam === 'farol' ? j.p.farol : j.yo; mira(c.x + Math.sin(w) * r, 2.1 + tr, c.z + Math.cos(w) * r, c.x, 1.25, c.z); }
		else if (o.cam === 'frente') mira(j.yo.x - Math.sin(g + 0.5) * r, 1.2 + tr, j.yo.z - Math.cos(g + 0.5) * r, j.yo.x, 1.3, j.yo.z);
		else if (o.cam === 'cerca') { const h = g + 0.42 + t * (o.vel ?? 0.12), y = j.yo; mira(y.x + Math.sin(h) * r, 1.75 + tr, y.z + Math.cos(h) * r, y.x - Math.sin(g) * 2.2, 1.15, y.z - Math.cos(g) * 2.2, 1.12); }
		else if (o.cam === 'jefe') { const z = j.p.muertos.find((q: any) => q.vidaMax > 2000); if (z) { const h = (o.giro ?? z.giro) + 0.45 + Math.sin(t * 0.8) * 0.2; mira(z.x - Math.sin(h) * r, 1.3 + tr, z.z - Math.cos(h) * r, z.x, 1.9, z.z, 1); } }
	};
	if (o.obras) { const { poner } = await import('../src/nucleo/partida'); for (const [c, x, z, h] of o.obras) { j.yo.clavos = 999; const px = j.yo.x, pz = j.yo.z; j.yo.x = x; j.yo.z = z + 1.2; poner(j.p, j.yo, c as 'torreta', x, z, h); j.yo.x = px; j.yo.z = pz; } }
}
const cada = o.cada ? new Function('j', 't', o.cada) : null, cuida = () => { if (j.yo?.vida < 60) j.yo.vida = 150; if (j.p?.farol && j.p.farol.vida < j.p.farol.max * 0.5) j.p.farol.vida = j.p.farol.max; cada?.(j, ahora); };
if (o.salta) await m.pasar(o.salta, cuida);
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-vf', 'vflip', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '14', '-pix_fmt', 'yuv420p', `${carpeta}/${nombre}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] }), d = new Uint8Array(W * H * 4);
graba = true; const e0 = performance.now();
for (let i = 0; i < o.seg * FPS; i++) { ahora = i / FPS; await m.pasar(2 / 60, cuida); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, d); if (!ff.stdin.write(Buffer.from(d))) await new Promise((r) => ff.stdin.once('drain', r)); }
ff.stdin.end(); await new Promise((r) => ff.on('close', r));
writeFileSync(`${carpeta}/${nombre}.json`, JSON.stringify({ sono, ondas: Array.from(ondas, (q) => (q ? Buffer.from(new Uint8Array(q.buffer, q.byteOffset, q.byteLength)).toString('base64') : '')) }));
console.log(nombre, 'listo en', ((performance.now() - e0) / 1000).toFixed(0), 's; sonidos', sono.length, 'errores', m.errores.length, String(m.errores[0] ?? '')); process.exit(0);
