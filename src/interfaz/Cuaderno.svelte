<script lang="ts">
	// El cuaderno: los logros, con lo que falta para cada uno, y los muertos que ya conoces, vistos de cerca.
	import { onDestroy, onMount } from 'svelte';
	import type { Juego } from '../juego/juego.svelte';
	import { sonar } from '../juego/sonido';
	import { CUADERNO, premio } from '../nucleo/cuaderno';
	import { esJefe, LISTA_MUERTOS, MUERTOS, type ClaseMuerto } from '../nucleo/datos';
	import { LISTA_LOGROS, logro, nocheNueva } from '../nucleo/logros';
	import { llevaDe } from '../nucleo/progreso';
	import { ventana } from './ventana';
	let { j, cerrar }: { j: Juego; cerrar: () => void } = $props();
	let hoja = $state<'logros' | 'muertos'>('logros'), listo: HTMLButtonElement;
	const h = $derived(j.progreso.hoja), lleva = $derived(llevaDe(j.progreso)), nada = nocheNueva('plaza', { modo: 'noche', dureza: 'normal' }, 'herrera');
	const todos = $derived(LISTA_LOGROS.map((k) => { const l = logro(k), [va, pide] = l.va(lleva, nada), ya = h.logros.includes(k); return { k, l, ya, va: Math.min(va, pide), pide }; }).sort((a, b) => Number(a.ya) - Number(b.ya) || b.va / b.pide - a.va / a.pide));
	const orden: ClaseMuerto[] = [...LISTA_MUERTOS.filter((c) => !esJefe(c)), ...LISTA_MUERTOS.filter(esJefe)];
	let mira = $state<ClaseMuerto>('tieso');
	const visto = (c: ClaseMuerto) => h.visto[c] ?? 0, conoces = $derived(LISTA_MUERTOS.filter(visto).length);
	function ver(c: ClaseMuerto) { mira = c; j.mostrar(c, { sombra: !visto(c) }); }
	function pasar(q: typeof hoja) { hoja = q; if (q === 'muertos') ver(LISTA_MUERTOS.find((c) => c === mira && visto(c)) ?? orden.find(visto) ?? 'tieso'); else j.mostrar(''); sonar('boton', 0.5); }
	onMount(() => listo.focus()); onDestroy(() => j.mostrar(''));
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape') cerrar(); }} />
<div class={['cuaderno', hoja]} role="dialog" aria-modal="true" aria-label="Cuaderno">
	<header><h2>Cuaderno</h2><button class="flaco" bind:this={listo} onclick={cerrar}>Listo</button></header>
	<div class="hojas" role="tablist"><button role="tab" aria-selected={hoja === 'logros'} onclick={() => pasar('logros')}>Logros <small>{h.logros.length} de {LISTA_LOGROS.length}</small></button><button role="tab" aria-selected={hoja === 'muertos'} onclick={() => pasar('muertos')}>Muertos <small>{conoces} de {LISTA_MUERTOS.length}</small></button></div>
	{#if hoja === 'logros'}
		<ul>{#each todos as q (q.k)}
			<li class={{ ya: q.ya }}><b>{q.l.nombre}</b><small>{premio(q.l.da)}</small><span>{q.l.que}</span>
				{#if q.ya}<i class="listo">Hecho</i>{:else if q.pide > 1 && q.va}<i class="van"><em style:width="{(q.va / q.pide) * 100}%"></em></i><small class="cuanto">{q.va} de {q.pide}</small>{/if}</li>{/each}</ul>
	{:else}
		<div class="ventana" {@attach ventana(j)}></div>
		<div class="detalle">
			<section><h3>{visto(mira) ? MUERTOS[mira].nombre : 'Todavía no lo conoces'}</h3>
				{#if visto(mira)}<p>{CUADERNO[mira].que}</p><p class="como">{CUADERNO[mira].como}</p><small>{CUADERNO[mira].sale}. Contigo {visto(mira) === 1 ? 'ha descansado uno' : `han descansado ${visto(mira)}`}.</small>{:else}<p>{CUADERNO[mira].sale}. Túmbalo y aquí queda anotado.</p>{/if}</section>
			<div class="quienes" role="group" aria-label="Muertos">{#each orden as c (c)}<button class={{ va: mira === c, no: !visto(c) }} aria-pressed={mira === c} onclick={() => { ver(c); sonar('boton', 0.5); }}>{visto(c) ? MUERTOS[c].nombre : '???'}</button>{/each}</div>
		</div>
	{/if}
</div>

<style>
	.cuaderno { position: absolute; inset: 0; z-index: 5; overflow: hidden; display: flex; flex-direction: column; gap: 8px; padding: max(10px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right)) max(10px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left)); } .logros { background: var(--noche); }
	.cuaderno > * { width: min(720px, 100%); margin: 0 auto; flex: none; } header { display: flex; align-items: center; gap: 12px; } h2 { flex: 1; } small { font-size: 14px; color: var(--humo); font-weight: 600; }
	.hojas { display: grid; grid-template-columns: 1fr 1fr; border-bottom: 2px solid #ffffff20; } .hojas button { min-height: 44px; font-weight: 700; font-size: 18px; color: var(--humo); margin-bottom: -2px; border-bottom: 3px solid transparent; } .hojas [aria-selected='true'] { color: var(--hueso); border-color: var(--flor); }
	.cuaderno > ul { flex: 1; min-height: 0; overflow: auto; list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr)); gap: 6px; align-content: start; }
	li { background: #ffffff0f; padding: 9px 12px; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2px 10px; align-content: start; line-height: 1.25; } li > span { grid-column: 1 / 3; font-size: 15px; color: #dccfee; } li > small { color: var(--flor); text-align: right; } li b { font-size: 17px; }
	.ya { background: #4b2f86; } .listo { grid-column: 1 / 3; font-style: normal; font-weight: 600; font-size: 14px; color: var(--verde); } .van { align-self: center; height: 8px; background: #0007; margin-top: 3px; } .van em { display: block; height: 100%; background: var(--violeta); } li > .cuanto { color: var(--humo); }
	.ventana { position: relative; z-index: -1; flex: 1 1 0; min-height: 120px; box-shadow: 0 0 0 200vmax var(--noche); } .cuaderno > .ventana { width: 100%; }
	.detalle { display: grid; gap: 8px; grid-template-columns: minmax(0, 1fr); } section { display: grid; gap: 4px; min-height: 128px; align-content: start; } h3 { font: 700 28px/1 var(--titulo); } section p { font-size: 15px; line-height: 1.3; } .como { color: var(--flor); }
	.quienes { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px; } .quienes button { min-height: 44px; padding: 4px 2px; font-size: 14px; line-height: 1.05; font-weight: 700; background: #ffffff14; } .quienes .no { color: var(--humo); } .quienes .va { background: var(--violeta); color: #1d0b38; }
	@media (min-aspect-ratio: 1/1) {
		.cuaderno.muertos { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 5fr); grid-template-rows: auto auto minmax(0, 1fr); gap: 8px 16px; } .muertos > * { width: 100%; } .muertos > header, .muertos > .hojas { grid-column: 2; } .muertos > .ventana { grid-column: 1; grid-row: 1 / 4; margin: calc(-1 * max(10px, env(safe-area-inset-top))) 0 calc(-1 * max(10px, env(safe-area-inset-bottom))) calc(-1 * max(12px, env(safe-area-inset-left))); width: auto; } .muertos > .detalle { grid-column: 2; overflow: auto; align-content: start; max-width: 620px; margin: 0; }
	}
	@media (max-height: 470px) { .cuaderno { gap: 4px; } h2 { font-size: 28px; } header .flaco { min-height: 44px; padding: 6px 14px; } .quienes { grid-template-columns: repeat(4, minmax(0, 1fr)); } section { min-height: auto; } h3 { font-size: 24px; } }
</style>
