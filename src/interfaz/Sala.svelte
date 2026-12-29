<script lang="ts">
	// La sala de espera: quién está, qué oficio lleva cada quien y cuándo suena la campana.
	import type { Juego } from '../juego/juego.svelte';
	import { ARMAS } from '../nucleo/armas';
	import { DUREZAS, MODOS } from '../nucleo/modos';
	import { MAPAS } from '../nucleo/mundo';
	import Elegir from './Elegir.svelte';
	import { IR } from './iconos';
	import { LISTA_OFICIOS, OFICIOS } from '../nucleo/datos';
	let { j }: { j: Juego } = $props();
	let copiado = $state(false);
	const s = $derived(j.sala), manda = $derived(!!s && s.manda === s.yo);
	async function invitar() {
		const url = j.enlace();
		try { if (j.aparato === 'tactil' && navigator.share) { await navigator.share({ title: 'Zadkira', text: 'Ven a cuidar el farol conmigo', url }); return; } await navigator.clipboard.writeText(url); copiado = true; setTimeout(() => (copiado = false), 2500); } catch { /* cerró la hoja de compartir */ }
	}
</script>

<div class="hoja"><div>
	<h2>{!s ? 'Buscando sala' : s.publica ? 'Con quien esté' : 'Sala de amigos'}</h2>
	{#if j.red}<p role="status">{j.red}…</p>{/if}
	{#if s}
		<ul>{#each s.gente as g (g.id)}<li class={{ yo: g.id === s.yo }}><b>{g.nombre}{g.id === s.yo ? ' (tú)' : ''}</b><span>{OFICIOS[g.oficio].nombre}, {ARMAS[g.equipo.arma].nombre.toLowerCase()}</span></li>{/each}{#each Array(Math.max(0, 4 - s.gente.length)) as _, i (i)}<li class="libre">Puesto libre</li>{/each}</ul>
		<div class="oficios" role="group" aria-label="Tu oficio">{#each LISTA_OFICIOS as k (k)}<button class={{ va: j.ajustes.oficio === k }} aria-pressed={j.ajustes.oficio === k} onclick={() => j.cambiarOficio(k)}>{OFICIOS[k].nombre}</button>{/each}</div>
		<p class="rol">{OFICIOS[j.ajustes.oficio].rol}</p>
		<button class="flaco" onclick={() => (j.taller = true)}>Taller</button>
		{#if manda && !s.publica && s.estado === 'espera'}<Elegir {j} mapa={s.mapa} reglas={s.reglas} />{:else}<p>{MODOS[s.reglas.modo].nombre} en {MAPAS[s.mapa]().nombre}, {DUREZAS[s.reglas.dureza].nombre.toLowerCase()}.</p>{/if}
		{#if s.estado === 'jugando'}<p>Entrando</p>
		{:else if s.publica}<p class="cuenta" role="status">{s.falta > 0 ? `Empieza en ${s.falta} s. Los puestos libres los cubren compañeros del juego.` : 'Empieza ya'}</p>
		{:else}
			<button class="flaco" onclick={invitar}>{copiado ? 'Enlace copiado' : 'Invitar con un enlace'}</button>
			{#if manda}<button class="gordo" onclick={() => j.arrancarSala()}>{IR[s.mapa]}</button>{:else}<p>Empieza cuando {s.gente.find((g) => g.id === s.manda)?.nombre ?? 'quien hizo la sala'} quiera.</p>{/if}
		{/if}
	{/if}
	<button class="flaco" onclick={() => j.salir()}>Salir</button>
</div></div>

<style>
	ul { list-style: none; padding: 0; display: grid; gap: 4px; } li { display: flex; justify-content: space-between; gap: 10px; background: #ffffff10; padding: 10px 12px; } .yo { box-shadow: inset 3px 0 0 var(--flor); } .libre { color: var(--humo); background: #ffffff08; } span { color: var(--humo); }
	.oficios { display: grid; grid-template-columns: repeat(auto-fit, minmax(74px, 1fr)); gap: 5px; } .rol { text-align: center; color: var(--flor); font-weight: 600; } .oficios button { min-height: 46px; padding: 4px 2px; font-size: 15px; background: #ffffff14; font-weight: 600; } .oficios .va { background: var(--violeta); color: #1d0b38; }
</style>
