// Zadkira viviría en ninidev20.dev/zadkira, con el mismo esquema que Noctara y Myria. TODAVÍA NO SE HA
// DESPLEGADO: hacerlo espera el sí del dueño. En Workers Builds: `bun run build:cf` y `bunx cf deploy --prebuilt`.
import { bindings, defineConfig, exports, triggers } from 'cf/config';
import { prendidas, RUTA } from './publicar.ts';
export default defineConfig({
	worker: {
		name: 'zadkira', compatibilityDate: '2026-12-01', entrypoint: 'servidor/index.ts',
		// La página sale directo de los archivos; el servidor solo atiende la fila y las salas.
		assets: { basePath: RUTA, notFoundHandling: 'none' },
		triggers: [triggers.fetch({ pattern: `ninidev20.dev${RUTA}`, zone: 'ninidev20.dev' }), triggers.fetch({ pattern: `ninidev20.dev${RUTA}/*`, zone: 'ninidev20.dev' })],
		env: {
			SALAS: bindings.durableObject({ worker: 'zadkira', exportName: 'Sala' }), FILA: bindings.durableObject({ worker: 'zadkira', exportName: 'Fila' }),
			PRENDIDAS: bindings.text(prendidas() ? 'si' : 'no'),
			FRENO: bindings.rateLimit({ namespace: '7201', simple: { limit: 40, period: 60 } })
		},
		exports: { Sala: exports.durableObject({ storage: 'sqlite' }), Fila: exports.durableObject({ storage: 'sqlite' }) }
	}
});
