// Pone el juego en otro idioma al compilar, sin llenar las hojas de llamadas: el texto se escribe en español
// donde va, y aquí cada letrero que se ve pasa por `t` y cada frase con datos por `f`.
// La llave de una frase es la misma frase, con {0}, {1}… donde van los datos. Las traducciones están en src/idioma/.
import { parse } from 'svelte/compiler';
import ts from 'typescript';

const LEE = /[a-záéíóúñ]/i, VISTOS = new Set(['aria-label', 'placeholder', 'title', 'alt']);
/** Si una frase dice algo además de sus datos. */
export const dice = (k: string) => LEE.test(k.replace(/\{\d+\}/g, ''));
type Corte = [number, number, string];
const cortar = (s: string, l: Corte[]) => { for (const [a, b, x] of l.sort((p, q) => q[0] - p[0] || q[1] - p[1])) s = s.slice(0, a) + x + s.slice(b); return s; };

/** Las frases con datos de un pedazo de código: dónde empiezan y qué llave llevan. También los textos sueltos. */
export function frases(codigo: string) {
	const f = ts.createSourceFile('x.ts', codigo, ts.ScriptTarget.Latest, true), con: { en: number; k: string }[] = [], sueltos: string[] = [];
	const anda = (n: ts.Node) => {
		if (ts.isTemplateExpression(n) && !ts.isTaggedTemplateExpression(n.parent)) { const k = n.head.text + n.templateSpans.map((q, i) => `{${i}}${q.literal.text}`).join(''); con.push({ en: n.getStart(f), k }); }
		else if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) sueltos.push(n.text);
		n.forEachChild(anda);
	};
	anda(f); return { con, sueltos };
}
/** En código normal solo se tocan las frases que ya tienen traducción: lo demás son estilos, rutas y llaves. */
export function enCodigo(codigo: string, claves: Record<string, string>) { return cortar(codigo, frases(codigo).con.filter((q) => q.k in claves).map((q) => [q.en, q.en, '__f'])); }

/** Lo que se ve en una hoja de Svelte. Devuelve la hoja lista y los textos que encontró. */
export function enHoja(hoja: string, claves: Record<string, string>) {
	const raiz = parse(hoja, { modern: true }) as any, cortes: Corte[] = [], textos: string[] = [], quizas: string[] = [];
	const expresion = (e: { start: number; end: number }) => { const c = hoja.slice(e.start, e.end), q = frases(`(${c})`); for (const x of q.con) { if (dice(x.k)) textos.push(x.k); cortes.push([e.start + x.en - 1, e.start + x.en - 1, '__f']); } quizas.push(...q.sueltos); cortes.push([e.start, e.start, '__t('], [e.end, e.end, ')']); };
	/** Texto y datos seguidos son una sola frase: `Contigo {n} muertos.` */
	const frase = (l: any[]) => {
		let k = '', c = '', d = 0; for (const [i, n] of l.entries()) if (n.type === 'Text') { let x = n.data.replace(/\s+/g, ' '); if (!i) x = x.trimStart(); if (i === l.length - 1) x = x.trimEnd(); k += x; c += x.replace(/[`\\$]/g, '\\$&'); } else { k += `{${d++}}`; const e = hoja.slice(n.expression.start, n.expression.end), q = frases(`(${e})`); for (const x of q.con) if (dice(x.k)) textos.push(x.k); quizas.push(...q.sueltos); c += '${' + cortar(e, q.con.map((x) => [x.en - 1, x.en - 1, '__f'])) + '}'; }
		textos.push(k); return d ? `__f\`${c}\`` : `__t(${JSON.stringify(k)})`;
	};
	const orilla = (n: any, fin: boolean) => (n.type !== 'Text' ? 0 : fin ? n.data.length - n.data.trimEnd().length : n.data.length - n.data.trimStart().length);
	const anda = (n: any) => {
		if (!n || typeof n !== 'object') return;
		if (Array.isArray(n)) {
			for (let i = 0; i < n.length; i++) {
				let k = i; while (k < n.length && (n[k].type === 'Text' || n[k].type === 'ExpressionTag')) k++;
				if (k === i) { anda(n[i]); continue; }
				const l = n.slice(i, k); if (l.some((q) => q.type === 'Text' && LEE.test(q.data))) cortes.push([l[0].start + orilla(l[0], false), l.at(-1).end - orilla(l.at(-1), true), `{${frase(l)}}`]); else l.forEach((q) => q.type === 'ExpressionTag' && expresion(q.expression));
				i = k - 1;
			}
			return;
		}
		if (n.attributes) for (const a of n.attributes) if (a.type === 'Attribute' && VISTOS.has(a.name) && a.value !== true) {
			const v = Array.isArray(a.value) ? a.value : [a.value];
			if (v.length === 1 && v[0].type === 'ExpressionTag') expresion(v[0].expression);
			else if (v.some((q: any) => q.type === 'Text' && LEE.test(q.data))) cortes.push([a.start, a.end, `${a.name}={${frase(v)}}`]);
		}
		// Lo que se le pasa escrito a otra hoja también se va a leer allá.
		if (n.type === 'Component') for (const a of n.attributes) if (a.type === 'Attribute' && Array.isArray(a.value) && a.value.length === 1 && a.value[0].type === 'Text') quizas.push(a.value[0].data);
		for (const k of ['fragment', 'consequent', 'alternate', 'body', 'fallback', 'nodes', 'pending', 'then', 'catch']) if (n[k]) anda(n[k]);
	};
	anda(raiz.fragment);
	const g = raiz.instance?.content; if (g) { const c = hoja.slice(g.start, g.end), q = frases(c); for (const x of q.con) if (x.k in claves) cortes.push([g.start + x.en, g.start + x.en, '__f']); quizas.push(...q.sueltos, ...q.con.map((x) => x.k)); cortes.push([g.start, g.start, `\nimport { t as __t, f as __f } from '../idioma/idioma';\n`]); }
	return { hoja: g ? cortar(hoja, cortes) : hoja, textos, quizas };
}
