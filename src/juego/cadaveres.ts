// Los que ya descansan: vuelan con el golpe, caen y se vuelven pétalos. Solo se ven, no estorban.
import type { ClaseMuerto } from '../nucleo/datos';
import { huesosNuevos } from '../motor/animar';
export interface Cadaver { clase: ClaseMuerto; id: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; giro: number; cae: number; rueda: number; t: number; huesos: Float32Array; dura: number }
export function nuevoCadaver(clase: ClaseMuerto, id: number, x: number, z: number, ix: number, iz: number, giro: number, fuerte: boolean): Cadaver {
	const l = Math.hypot(ix, iz), k = Math.min(1, 9 / (l || 1)) * (fuerte ? 1.05 : 0.7);
	// Cae de espaldas a donde lo mandó el golpe.
	return { clase, id, x, y: 0, z, vx: ix * k, vy: clase === 'pala' ? 0 : fuerte ? 3.4 + Math.random() * 1.6 : 1.2, vz: iz * k, giro: l > 1.5 ? Math.atan2(ix, iz) : giro, cae: 0, rueda: (Math.random() - 0.5) * 1.4, t: 0, huesos: huesosNuevos(), dura: clase === 'pala' ? 3.4 : 1.15 + Math.random() * 0.4 };
}
export function pasoCadaver(c: Cadaver, dt: number) {
	c.t += dt; c.vy -= 15 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt;
	if (c.y <= 0) { c.y = 0; if (c.vy < -2) c.vy *= -0.24; else c.vy = 0; const k = Math.exp(-7 * dt); c.vx *= k; c.vz *= k; }
	c.cae = Math.min(1, c.cae + dt * (c.clase === 'pala' ? 0.8 : 3.6));
	return c.t < c.dura;
}
