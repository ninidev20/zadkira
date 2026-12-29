<script lang="ts">
	// Lo que trae el juego completo. Sale solo cuando alguien toca un candado o lo pide.
	import type { Juego } from '../juego/juego.svelte';
	import { COMPRAR, CUENTA } from '../juego/tienda';
	let { j }: { j: Juego } = $props();
	let cierra: HTMLButtonElement; $effect(() => { cierra.focus(); });
	const cerrar = () => (j.ofrece = false);
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape') cerrar(); }} />
<div class="hoja" role="dialog" aria-modal="true" aria-label="El juego completo"><div>
	<h2>El juego completo</h2>
	<ul>
		<li><b>Cuatro mapas</b> con su jefe: La Plaza, El Puerto, El Cafetal y La Feria</li>
		<li><b>Seis clases</b> y dieciocho armas, con todas sus mejoras</li>
		<li><b>Desvelo, Procesión</b> y la dificultad Brava</li>
		<li><b>Invita gratis:</b> tus amigos entran a tus salas y juegan contigo cualquier mapa</li>
	</ul>
	<p>Lo que ya ganaste sigue contigo.</p>
	<div class="pie">
		{#if j.tienda?.pronto}<p class="precio">Muy pronto. Todavía no se puede comprar.</p>
		{:else if j.tienda}<p class="precio">{j.tienda.precio}, un solo pago. Las ventas son finales, salvo lo que exija la ley de tu país.</p>{/if}
		{#if j.tienda && !j.tienda.pronto}<a class="gordo" href={COMPRAR} target="_blank" rel="noopener">Comprar</a>{/if}
		<a class="flaco" href={CUENTA} target="_blank" rel="noopener">Ya lo compré</a>
		<button class="flaco" bind:this={cierra} onclick={cerrar}>Seguir con la demo</button>
	</div>
</div></div>

<style>
	ul { list-style: none; padding: 0; display: grid; gap: 6px; } li { background: #ffffff0f; padding: 6px 12px; font-size: 16px; line-height: 1.3; } b { color: var(--flor); } .precio { font-weight: 600; font-size: 14px; line-height: 1.25; margin: 0; grid-column: 1 / 3; } a { display: grid; place-items: center; text-align: center; text-decoration: none; min-height: 48px; } a.flaco { color: inherit; } .pie { position: sticky; bottom: -16px; margin: 0 0 -22px; padding: 10px 0 22px; background: linear-gradient(#0000, var(--noche2) 12px); display: grid; grid-template-columns: 1fr 1fr; gap: 8px; } .pie .gordo { grid-column: 1 / 3; }
</style>
