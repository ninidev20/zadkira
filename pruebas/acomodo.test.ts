// Nada se monta sobre nada, desde un teléfono de 320 hasta un monitor.
import { describe, expect, test } from 'bun:test';
import { acomodar, choca, ESTRECHO, REDONDAS, type Pieza } from '../src/juego/acomodo';
const TAMANOS = [[320, 568], [320, 640], [360, 640], [360, 800], [390, 844], [412, 915], [430, 932], [568, 320], [640, 360], [667, 375], [740, 360], [844, 390], [932, 430], [768, 1024], [1024, 768]];
const SIEMPRE: Pieza[] = ['vida', 'farol', 'pausa', 'clavos', 'oleada', 'palanca', 'atacar', 'segundo', 'habilidad', 'esquivar', 'recargar', 'obras'];
const revisa = (w: number, h: number, dedos: boolean, l: Pieza[]) => {
	const s = acomodar(w, h, dedos), malas: string[] = [];
	for (const [i, a] of l.entries()) {
		const q = s[a]; if (q.x < 0 || q.y < 0 || q.x + q.w > w || q.y + q.h > h || q.w <= 0 || q.h <= 0) malas.push(`${a} se sale ${JSON.stringify(q)}`);
		for (const b of l.slice(i + 1)) if (choca(q, s[b], REDONDAS.includes(a), REDONDAS.includes(b))) malas.push(`${a} con ${b}`);
	}
	return malas;
};
describe('con dedos', () => {
	for (const [w, h] of TAMANOS) {
		test(`${w}×${h} peleando`, () => expect(revisa(w, h, true, [...SIEMPRE, 'aviso', 'senas'])).toEqual([]));
		test(`${w}×${h} con las señas abiertas`, () => { expect(revisa(w, h, true, [...SIEMPRE, 'aviso', 'listo', 'senas', 'sena1', 'sena2', 'sena3', 'sena4'])).toEqual([]); expect(revisa(w, h, true, [...SIEMPRE, 'jefe', 'sena1', 'sena2', 'sena3', 'sena4'])).toEqual([]); expect(revisa(w, h, true, [...SIEMPRE, 'cartas', 'senas'])).toEqual([]); expect(revisa(w, h, true, [...SIEMPRE, 'senas', 'obra1', 'obra2', 'obra3', 'obra4', 'obra5', 'obra6', 'voltear'])).toEqual([]); });
		test(`${w}×${h} con el jefe`, () => expect(revisa(w, h, true, [...SIEMPRE, 'jefe'])).toEqual([]));
		test(`${w}×${h} preparando y poniendo obras`, () => expect(revisa(w, h, true, [...SIEMPRE, 'aviso', 'listo', 'obra1', 'obra2', 'obra3', 'obra4', 'voltear'])).toEqual([]));
		test(`${w}×${h} escogiendo mejora`, () => { expect(revisa(w, h, true, [...SIEMPRE, 'cartas'])).toEqual([]); expect(Math.min(acomodar(w, h, true).cartas.h)).toBeGreaterThanOrEqual(h > w ? 144 : 48); });
		test(`${w}×${h} botones que el dedo atina`, () => { const s = acomodar(w, h, true); for (const b of ['pausa', 'atacar', 'segundo', 'habilidad', 'esquivar', 'recargar', 'obras', 'voltear'] as Pieza[]) expect(Math.min(s[b].w, s[b].h)).toBeGreaterThanOrEqual(43); });
	}
});
describe('con teclado', () => {
	for (const [w, h] of [[800, 600], [1024, 600], [1280, 720], [1366, 768], [1920, 1080], [3840, 2160]]) test(`${w}×${h}`, () => { if (w >= ESTRECHO) { const u = acomodar(w, h, false).obra6; expect(u.x + u.w).toBeLessThan(w - 312); } const l: Pieza[] = ['vida', 'farol', 'oleada', 'aviso', 'listo']; expect(revisa(w, h, false, [...l, 'clavos', 'obra1', 'obra2', 'obra3', 'obra4'])).toEqual([]); expect(revisa(w, h, false, [...l, 'cartas'])).toEqual([]); });
});
