// Zadkira viviría en ninidev20.dev/zadkira, con el mismo esquema que Noctara y Myria. TODAVÍA NO SE HA
// DESPLEGADO: encenderlo espera el sí del dueño. Workers Builds: `bun run build:cf` y `bunx cf deploy`.
import { bindings, defineConfig, exports } from 'cf/config';
export default defineConfig({
	worker: {
		name: 'zadkira', compatibilityDate: '2026-12-01', entrypoint: 'servidor/index.ts',
		triggers: [{ type: 'fetch', pattern: 'ninidev20.dev/zadkira', zone: 'ninidev20.dev' }, { type: 'fetch', pattern: 'ninidev20.dev/zadkira/*', zone: 'ninidev20.dev' }],
		env: { SALAS: bindings.durableObject({ worker: 'zadkira', exportName: 'Sala' }), FILA: bindings.durableObject({ worker: 'zadkira', exportName: 'Fila' }) },
		exports: { Sala: exports.durableObject({ storage: 'sqlite' }), Fila: exports.durableObject({ storage: 'sqlite' }) }
	}
});
