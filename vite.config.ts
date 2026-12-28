import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig, type Plugin } from 'vite';

/** Mete el estilo y el código dentro de la página: un solo viaje a la red y ya se puede jugar. */
function enUnaPagina(): Plugin {
	return {
		name: 'zadkira:en-una-pagina', apply: 'build', enforce: 'post',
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
export default defineConfig({ base: './', plugins: [svelte(), enUnaPagina()], build: { target: 'es2022', modulePreload: false, assetsInlineLimit: 100000, chunkSizeWarningLimit: 900 } });
