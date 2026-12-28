/** Azar repetible (mulberry32): misma semilla, misma partida. El estado es un número para poder copiarlo. */
export class Azar {
	constructor(public s: number) {}
	/** De 0 a 1, sin llegar a 1. */
	n(): number {
		let t = (this.s = (this.s + 0x6d2b79f5) | 0);
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	}
	entre(a: number, b: number) { return a + (b - a) * this.n(); }
	entero(n: number) { return Math.floor(this.n() * n); }
	de<T>(l: readonly T[]): T { return l[this.entero(l.length)]; }
}
