<script lang="ts">
	import type { Juego } from '../juego/juego.svelte';
	import { OFICIOS, OLEADAS } from '../nucleo/datos';
	import Icono from './Icono.svelte';
	let { j }: { j: Juego } = $props();
	const f = $derived(j.fin);
	const t = (n: number) => `${Math.floor(n / 60)} min ${n % 60} s`;
</script>

{#if f}
	<div class={['fin', { gana: f.gana }]} role="dialog" aria-modal="true" aria-label="Final">
		<div>
			<h2>{f.gana ? 'Amaneció' : f.porque === 'farol' ? 'Se apagó el farol' : 'Cayeron todos'}</h2>
			<p>{f.gana ? 'El farol sigue prendido y el pueblo ya descansa.' : f.porque === 'farol' ? 'Sin su llama, los muertos se quedan con el pueblo.' : 'No quedó nadie de pie para cuidar la llama.'}</p>
			<dl>
				<div><dt>Campanada</dt><dd>{f.oleada} de {OLEADAS.length}</dd></div>
				<div><dt>Ya descansan</dt><dd>{f.bajas}</dd></div>
				<div><dt>Aguantaste</dt><dd>{t(f.tiempo)}</dd></div>
			</dl>
			{#if f.mejor && f.oleada > 1}<p class="nuevo">{f.gana ? 'Tu primera noche completa.' : 'Nunca habías llegado tan lejos.'}</p>{/if}
			<p class="paga"><Icono n="hierro" t={22} /><b>+{f.hierro} de hierro</b><span>{f.subio ? `¡Subiste a nivel ${f.nivel}! Tienes un punto nuevo para tu clase.` : `+${f.xp} de experiencia`}</span></p>
			{#if f.gente.length > 1}<ul>{#each f.gente as g (g.nombre)}<li class={{ yo: g.yo }}><span>{g.nombre}, {OFICIOS[g.oficio].nombre.toLowerCase()}</span><b>{g.bajas}</b></li>{/each}</ul>{/if}
			<div class="botones"><button class="gordo" onclick={() => j.otra()}>{j.enLinea ? 'Volver a la sala' : 'Otra noche'}</button><button class="flaco" onclick={() => (j.taller = true)}>Taller</button><button class="flaco" onclick={() => j.salir()}>Menú</button></div>
		</div>
	</div>
{/if}

<style>
	.fin { position: absolute; inset: 0; display: grid; grid-template-columns: minmax(0, 1fr); place-items: center; padding: 16px; overflow: auto; background: linear-gradient(#0d071940, #0d0719d8 60%); animation: ya .5s; } .gana { background: linear-gradient(#ff9d3c10, #2b1238c0 70%); } @keyframes ya { from { opacity: 0; } }
	.fin > div { width: min(420px, 100%); display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; text-align: center; } h2 { font-size: clamp(52px, 15vmin, 88px); text-shadow: 0 3px 14px #000; }
	p { text-wrap: balance; } dl { display: grid; gap: 2px; } dl div { display: flex; justify-content: space-between; background: #150c27c8; padding: 9px 14px; } dt { color: var(--humo); } dd { font-weight: 700; font-variant-numeric: tabular-nums; } 	.paga { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 2px 8px; color: var(--flor); font-size: 19px; } .paga span { color: var(--hueso); font-size: 16px; } .botones { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 8px; } .botones .gordo { grid-column: 1 / 3; }
	.nuevo { color: var(--flor); font-weight: 700; }
	ul { list-style: none; padding: 0; } li { display: flex; justify-content: space-between; padding: 4px 14px; } .yo { color: var(--flor); }
	@media (max-height: 470px) { .botones { grid-template-columns: 2fr 1fr 1fr; } .botones .gordo { grid-column: auto; padding: 6px; min-height: 46px; } .fin > div { gap: 6px; } h2 { font-size: 40px; } dl { grid-template-columns: repeat(3, minmax(0, 1fr)); } dl div { display: grid; padding: 4px; } }
</style>
