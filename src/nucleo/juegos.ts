// Los juegos mecánicos de la Feria. Se prenden con clavos, corren unos segundos y después se enfrían.
// Prendidos pelean solos: las sillas barren, el Tagadá marea y el tiro al blanco dispara.
import { TICS } from './datos';
import { herir } from './pelea';
import { avisar, dePie, type Jugador, type Partida } from './partida';

export type ClaveJuego = 'sillas' | 'tagada' | 'tiro';
export interface DatosJuego { k: ClaveJuego; x: number; z: number }
/** `t` son los tics que le quedan prendido, y `enfria` los que faltan para poder prenderlo otra vez. */
export interface JuegoFeria extends DatosJuego { t: number; enfria: number; de: number }
export const JUEGOS: Record<ClaveJuego, { nombre: string; que: string; radio: number; cerca: number; dano: number; cada: number }> = {
	sillas: { nombre: 'Sillas voladoras', que: 'Barren a los que estén cerca', radio: 5, cerca: 5.6, dano: 17, cada: 16 },
	tagada: { nombre: 'Tagadá', que: 'Marea a los que estén encima', radio: 3.5, cerca: 4.6, dano: 6, cada: 18 },
	tiro: { nombre: 'Tiro al blanco', que: 'Les dispara a los que vea', radio: 13, cerca: 4.2, dano: 12, cada: 9 }
};
export const LISTA_JUEGOS = Object.keys(JUEGOS) as ClaveJuego[];
export const PRENDER = { precio: 25, dura: 11 * TICS, vuelve: 38 * TICS };
/** Por dónde sale el corcho del tiro al blanco. */
export const BOCA_TIRO = { z: 1.4, y: 1.35 };

export const abrirJuegos = (l: DatosJuego[] = []): JuegoFeria[] => l.map((q) => ({ ...q, t: 0, enfria: 0, de: 0 }));
/** El que tenga a mano, si hay. */
export function juegoCerca(p: Partida, j: { x: number; z: number }): JuegoFeria | undefined { return p.juegos.find((q) => Math.hypot(q.x - j.x, q.z - j.z) < JUEGOS[q.k].cerca); }
export function prender(p: Partida, j: Jugador): boolean {
	const q = juegoCerca(p, j); if (!q || !dePie(j) || (p.fase !== 'pelea' && p.fase !== 'prepara')) return false;
	if (q.t > 0 || q.enfria > 0 || j.clavos < PRENDER.precio) { avisar(p, 'nope', j.id); return false; }
	j.clavos -= PRENDER.precio; q.t = PRENDER.dura; q.enfria = PRENDER.vuelve; q.de = j.id; avisar(p, 'prende', j.id, LISTA_JUEGOS.indexOf(q.k), q.x, 0, q.z, JUEGOS[q.k].radio); return true;
}
export function correrJuegos(p: Partida) {
	for (const q of p.juegos) {
		if (q.t <= 0) { if (q.enfria > 0 && --q.enfria === 0) avisar(p, 'juegolisto', 0, LISTA_JUEGOS.indexOf(q.k), q.x, 0, q.z); continue; }
		if (--q.t === 0) { avisar(p, 'apaga', 0, LISTA_JUEGOS.indexOf(q.k), q.x, 0, q.z); continue; }
		const d = JUEGOS[q.k], j = p.jugadores.find((o) => o.id === q.de) ?? null;
		// El Tagadá da vueltas con ellos encima.
		if (q.k === 'tagada') for (const z of p.muertos) { const dx = z.x - q.x, dz = z.z - q.z; if (z.sale > 0 || Math.hypot(dx, dz) > d.radio) continue; const g = 0.022; z.x = q.x + dx * Math.cos(g) - dz * Math.sin(g); z.z = q.z + dx * Math.sin(g) + dz * Math.cos(g); p.mundo.empujar(z, 0.4, false); }
		if (q.t % d.cada) continue;
		if (q.k === 'tiro') {
			const x = q.x, w = q.z + BOCA_TIRO.z, l = p.muertos.filter((z) => z.sale <= 0 && z.z > q.z + 0.8 && Math.hypot(z.x - x, z.z - w) < d.radio && p.mundo.ve(x, w, z.x, z.z)).sort((a, b) => Math.hypot(a.x - x, a.z - w) - Math.hypot(b.x - x, b.z - w)), z = l[p.azar.entero(Math.min(3, l.length || 1))]; if (!z) continue;
			const dx = z.x - x, dz = z.z - w, s = Math.hypot(dx, dz) || 1; avisar(p, 'corcho', z.id, 0, x, BOCA_TIRO.y, w, z.x, z.z); herir(p, z, d.dano, j, { ix: (dx / s) * 1.5, iz: (dz / s) * 1.5, aturde: 6, congela: 0, tipo: 7, dx: dx / s, dz: dz / s }); continue;
		}
		for (const z of [...p.muertos]) {
			const dx = z.x - q.x, dz = z.z - q.z, s = Math.hypot(dx, dz) || 1; if (z.sale > 0 || s > d.radio) continue;
			// Las sillas los sacan volando hacia afuera y de lado; el Tagadá los deja sin saber dónde están.
			if (q.k === 'sillas') herir(p, z, d.dano, j, { ix: (dx / s) * 7 - (dz / s) * 6, iz: (dz / s) * 7 + (dx / s) * 6, aturde: 18, congela: 2, tipo: 2 });
			else herir(p, z, d.dano, j, { ix: 0, iz: 0, aturde: 26, congela: 0, tipo: 8 });
		}
	}
}
