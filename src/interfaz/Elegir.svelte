<script lang="ts">
	// Dónde y cómo se juega la noche. Sirve en el menú y en la sala, para quien la hizo.
	import Icono from './Icono.svelte';
	import type { Juego } from '../juego/juego.svelte';
	import { DUREZAS, LISTA_DUREZAS, LISTA_MODOS, MODOS, type Reglas } from '../nucleo/modos';
	import { LISTA_MAPAS, MAPAS, type ClaveMapa } from '../nucleo/mundo';
	import { marcaDe } from '../nucleo/progreso';
	let { j, mapa, reglas }: { j: Juego; mapa: ClaveMapa; reglas: Reglas } = $props();
	const mapas = LISTA_MAPAS.map((k) => MAPAS[k]());
	const marca = $derived(j.progreso.marcas[marcaDe(mapa, reglas)]);
</script>

{#snippet fila(titulo: string, l: { k: string; nombre: string; no?: boolean }[], va: string, que: string, pone: (k: string) => void)}
	<div class="grupo">
		<div class={['botones', { cuatro: l.length === 4 }]} role="group" aria-label={titulo}>{#each l as o (o.k)}<button class={{ va: o.k === va, no: o.no }} aria-pressed={o.k === va} onclick={() => pone(o.k)}>{#if o.no}<Icono n="candado" t={16} />{/if}{o.nombre}</button>{/each}</div>
		<p>{que}</p>
	</div>
{/snippet}
{@render fila('Dónde', mapas.map((m) => ({ k: m.id, nombre: m.nombre, no: !j.abierto({ mapa: m.id }) })), mapa, mapas.find((m) => m.id === mapa)!.que, (k) => j.elegir({ mapa: k as ClaveMapa }))}
{@render fila('Cómo', LISTA_MODOS.map((k) => ({ k, nombre: MODOS[k].nombre, no: !j.abierto({ modo: k }) })), reglas.modo, MODOS[reglas.modo].que, (k) => j.elegir({ modo: k as Reglas['modo'] }))}
{@render fila('Qué tan difícil', LISTA_DUREZAS.map((k) => ({ k, nombre: DUREZAS[k].nombre, no: !j.abierto({ dureza: k }) })), reglas.dureza, DUREZAS[reglas.dureza].que, (k) => j.elegir({ dureza: k as Reglas['dureza'] }))}
{#if marca}<p class="marca">{reglas.modo === 'procesion' ? (marca.gano ? `Aquí el farol ha vuelto ${marca.gano === 1 ? 'una vez' : `${marca.gano} veces`}.` : marca.llego > 7 ? 'Aquí lo más lejos ha sido la vuelta.' : `Aquí lo más lejos ha sido el altar ${marca.llego}.`) : marca.gano ? `Aquí has visto amanecer ${marca.gano === 1 ? 'una vez' : `${marca.gano} veces`}.` : `Aquí lo más lejos ha sido la campanada ${marca.llego}.`}</p>{/if}

<style>
	.grupo { display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; } .botones { display: flex; gap: 4px; }
	@media (max-width: 480px) { .cuatro { flex-wrap: wrap; } .cuatro button { flex-basis: 40%; } }
	button { flex: 1 1 0; min-width: 0; min-height: 48px; padding: 4px 6px; background: #ffffff14; color: var(--humo); font-weight: 700; font-size: 17px; } .va { background: var(--violeta); color: #1d0b38; } .no { opacity: .65; } .no :global(svg) { margin-right: 4px; vertical-align: -2px; }
	p { font-size: 15px; color: var(--hueso); min-height: 2.7em; } .marca { color: var(--flor); min-height: 0; font-weight: 600; }
	@media (max-width: 350px) { button { padding: 4px 2px; font-size: 15px; } }
</style>
