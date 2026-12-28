<script lang="ts">
	import type { Juego } from '../juego/juego.svelte';
	let { j }: { j: Juego } = $props();
	const a = $derived(j.ajustes);
</script>

<div class="lista" onchange={() => j.guardar()} oninput={() => j.guardar()}>
	<label><span>Sonido</span><input type="range" min="0" max="1" step="0.05" bind:value={a.sonido} /></label>
	<label><span>Tambores</span><input type="range" min="0" max="1" step="0.05" bind:value={a.musica} /></label>
	{#if j.aparato === 'tactil'}<label><span>Rapidez del dedo</span><input type="range" min="0.4" max="2.2" step="0.05" bind:value={a.dedo} /></label>
	{:else}<label><span>Rapidez del ratón</span><input type="range" min="0.2" max="3" step="0.05" bind:value={a.raton} /></label>{/if}
	<label><span>Gráficos</span><select bind:value={a.calidad}><option value="auto">Automáticos</option><option value="alta">Altos</option><option value="media">Medios</option><option value="baja">Sencillos</option></select></label>
	<label><span>Mirar al revés</span><input type="checkbox" bind:checked={a.invertir} /></label>
	<label><span>La pantalla tiembla</span><input type="checkbox" bind:checked={a.temblor} /></label>
</div>

<style>
	.lista { display: grid; grid-template-columns: minmax(0, 1fr);  gap: 4px; }
	label { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr); align-items: center; gap: 12px; min-height: 44px; }
	input[type='range'] { width: 100%; accent-color: var(--flor); height: 32px; }
	input[type='checkbox'] { width: 24px; height: 24px; accent-color: var(--flor); justify-self: end; }
	select { font: inherit; color: inherit; background: #ffffff14; border: 0; padding: 10px; min-height: 44px; } option { background: var(--noche2); }
</style>
