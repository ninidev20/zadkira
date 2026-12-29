// El idioma del juego. Los textos se escriben en español; al compilar, `herramientas/traducir.ts` hace que pasen por aquí.
import { INGLES } from './ingles';
export type Idioma = 'auto' | 'es' | 'en';
let dic: Record<string, string> | null = null;
/** Con «auto» manda el navegador: español si lo pide, y si no, inglés. */
export const cual = (i: Idioma): 'es' | 'en' => (i === 'auto' ? (/^es\b/i.test((typeof navigator === 'object' && (navigator.languages?.[0] ?? navigator.language)) || 'es') ? 'es' : 'en') : i);
/** Cambia el idioma y dice cuál quedó. */
export function hablar(i: Idioma) { const q = cual(i); dic = q === 'en' ? INGLES : null; if (typeof document === 'object') document.documentElement.lang = q; return q; }
/** Un texto entero. Lo que no es texto, o no está en el diccionario, sale como llegó. */
export const t = <T>(x: T): T => (dic && typeof x === 'string' ? ((dic[x] ?? baja(x) ?? x) as T) : x);
/** «normal» sale de «Normal»: muchos nombres van en minúscula dentro de una frase. */
const baja = (x: string) => { const q = x && dic![x[0].toUpperCase() + x.slice(1)]; return q ? q.toLowerCase() : undefined; };
/** Una frase con datos. Los datos que también son texto se traducen. */
export function f(p: TemplateStringsArray, ...v: unknown[]): string {
	const k = dic && dic[p.slice(1).reduce((a, q, i) => `${a}{${i}}${q}`, p[0])];
	return k ? k.replace(/\{(\d+)\}/g, (_, i) => String(t(v[+i]))) : p.slice(1).reduce((a, q, i) => a + String(t(v[i])) + q, p[0]);
}
