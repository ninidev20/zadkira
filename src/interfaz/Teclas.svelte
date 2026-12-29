<script lang="ts">
	// Cambiar las teclas: se toca una acción y se aprieta la tecla nueva.
	import type { Juego } from '../juego/juego.svelte';
	import { ACCIONES, LISTA_ACCIONES, libre, type Accion } from '../juego/teclas';
	let { j }: { j: Juego } = $props();
	let espera = $state<Accion | ''>(''), dice = $state('');
	function aprieta(e: KeyboardEvent) {
		if (!espera) return; e.preventDefault(); e.stopPropagation();
		if (e.code === 'Escape') { espera = ''; return; }
		if (!libre(e.code)) { dice = 'Esa tecla ya tiene su oficio: prueba otra'; return; }
		j.aprenderLetra(e); j.tecla(espera, e.code); espera = ''; dice = '';
	}
</script>

<svelte:window onkeydowncapture={aprieta} />
<div class="teclas">
	{#each LISTA_ACCIONES as a (a)}<button class={{ va: espera === a }} onclick={() => { espera = espera === a ? '' : a; dice = ''; }}><span>{ACCIONES[a].nombre}</span><kbd>{espera === a ? 'Aprieta una' : j.nombreTecla(a)}</kbd></button>{/each}
</div>
<p role="status">{dice || 'Clic pega y clic derecho es el poder corto. Con 1, 2 y 3 construyes, y Escape pausa.'}</p>
<button class="flaco" onclick={() => j.teclasDeFabrica()}>Dejarlas como venían</button>

<style>
	.teclas { display: grid; grid-template-columns: minmax(0, 1fr); gap: 2px; } .teclas button { display: flex; justify-content: space-between; align-items: center; min-height: 42px; padding: 4px 10px; background: #ffffff0d; text-align: left; } .teclas button:hover { background: #ffffff1c; } .va { box-shadow: inset 0 0 0 2px var(--flor); }
	kbd { font: 700 15px/1 var(--letra); background: var(--hueso); color: var(--noche); padding: 5px 8px; min-width: 30px; text-align: center; } p { font-size: 15px; color: var(--humo); }
</style>
