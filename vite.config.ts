import { svelte } from '@sveltejs/vite-plugin-svelte';
import { cloudflare } from '@cloudflare/vite-plugin';
import { defineConfig, type Plugin } from 'vite';
import { enCodigo, enHoja } from './herramientas/traducir';
import { prendidas, RUTA } from './publicar';
import { INGLES } from './src/idioma/ingles';

/** Mete el estilo y el código dentro de la página: un solo viaje a la red y ya se puede jugar. */
function enUnaPagina(): Plugin {
	return {
		name: 'zadkira:en-una-pagina', apply: 'build', enforce: 'post', applyToEnvironment: (e) => e.name === 'client',
		generateBundle(_o, b) {
			const pagina = b['index.html']; if (pagina?.type !== 'asset') return;
			let h = String(pagina.source);
			for (const [n, a] of Object.entries(b)) {
				const t = n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
				if (a.type === 'chunk' && a.isEntry) {
					if (/import\.meta|^export |\nexport /.test(a.code)) this.error('El código de la página no puede ser un módulo');
					h = h.replace(new RegExp(`<script[^>]*${t}[^>]*></script>`), '').replace('</body>', () => `<script>(()=>{"use strict";${a.code.replace(/<\/script/g, '<\\/script')}})()</script>\n</body>`); delete b[n];
				} else if (n.endsWith('.css') && a.type === 'asset') { h = h.replace(new RegExp(`<link[^>]*${t}[^>]*>`), () => `<style>${a.source}</style>`); delete b[n]; }
			}
			pagina.source = h;
		}
	};
}
/** Lo que cambia en la página cuando va al sitio: dónde están las salas y sus cabeceras. */
function paraElSitio(): Plugin {
	return {
		name: 'zadkira:sitio', apply: 'build', applyToEnvironment: (e) => e.name === 'client',
		transformIndexHtml: (h) => h.replace('<meta name="zadkira:servidor" content="">', `<meta name="zadkira:servidor" content="${prendidas() ? RUTA : ''}">`),
		generateBundle() { this.emitFile({ type: 'asset', fileName: '_headers', source: `${RUTA}/*\n\tX-Content-Type-Options: nosniff\n\tReferrer-Policy: strict-origin-when-cross-origin\n\tX-Frame-Options: SAMEORIGIN\n\tPermissions-Policy: camera=(), microphone=(), geolocation=()\n` }); }
	};
}
/** Hace que los textos pasen por el idioma escogido. Se escriben en español donde van: ver `herramientas/traducir.ts`. */
const hojas = { name: 'zadkira:idioma', markup: ({ content, filename }: { content: string; filename?: string }) => (/\/src\/interfaz\//.test(filename ?? '') ? { code: enHoja(content, INGLES).hoja, map: { version: 3 as const, names: [], sources: [filename!], mappings: '' } } : undefined) };
function frases(): Plugin {
	return { name: 'zadkira:frases', enforce: 'pre', applyToEnvironment: (e) => e.name === 'client', transform(c, id) { if (!/\/src\/(juego|nucleo)\/[\w.]+\.ts$/.test(id)) return; const q = enCodigo(c, INGLES); if (q !== c) return { code: `import { f as __f } from '../idioma/idioma';${q}`, map: null }; } };
}
/** `vite build` hace la página suelta. Con `--mode nube` sale lo que va a Cloudflare: la página en su ruta y el servidor. */
export default defineConfig(({ mode }) => {
	const nube = mode === 'nube';
	return { base: nube ? `${RUTA}/` : './', define: { __PRIVADA__: JSON.stringify(!nube) }, plugins: [frases(), svelte({ preprocess: [hojas] }), enUnaPagina(), ...(nube ? [paraElSitio(), cloudflare()] : [])], build: { target: 'es2022', modulePreload: false, assetsInlineLimit: 100000, chunkSizeWarningLimit: 900 } };
});
