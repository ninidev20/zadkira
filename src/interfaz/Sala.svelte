<script lang="ts">
	// La sala de espera: quién está, qué oficio lleva cada quien y cuándo suena la campana.
	import type { Juego } from '../juego/juego.svelte';
	import { ARMAS } from '../nucleo/armas';
	import { LISTA_MAPAS, MAPAS } from '../nucleo/mundo';
	import { LISTA_OFICIOS, OFICIOS } from '../nucleo/datos';
	let { j }: { j: Juego } = $props();
	let copiado = $state(false);
	const mapas = LISTA_MAPAS.map((k) => MAPAS[k]());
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
		{#if manda && !s.publica}<div class="oficios mapas" role="group" aria-label="El mapa">{#each mapas as m (m.id)}<button class={{ va: s.mapa === m.id }} aria-pressed={s.mapa === m.id} onclick={() => j.mapa(m.id)}>{m.nombre}</button>{/each}</div>{:else}<p>Van a {mapas.find((m) => m.id === s.mapa)?.nombre}.</p>{/if}
		{#if s.estado === 'jugando'}<p>Entrando</p>
		{:else if s.publica}<p class="cuenta" role="status">{s.falta > 0 ? `Empieza en ${s.falta} s. Los puestos libres los cubren compañeros del juego.` : 'Empieza ya'}</p>
		{:else}
			<button class="flaco" onclick={invitar}>{copiado ? 'Enlace copiado' : 'Invitar con un enlace'}</button>
			{#if manda}<button class="gordo" onclick={() => j.arrancarSala()}>{s.mapa === 'puerto' ? 'Al puerto' : 'A la plaza'}</button>{:else}<p>Empieza cuando {s.gente.find((g) => g.id === s.manda)?.nombre ?? 'quien hizo la sala'} quiera.</p>{/if}
		{/if}
	{/if}
	<button class="flaco" onclick={() => j.salir()}>Salir</button>
</div></div>

<style>
	.oficios.mapas { grid-template-columns: repeat(2, minmax(0, 1fr)); }
	ul { list-style: none; padding: 0; display: grid; gap: 4px; } li { display: flex; justify-content: space-between; gap: 10px; background: #ffffff10; padding: 10px 12px; } .yo { box-shadow: inset 3px 0 0 var(--flor); } .libre { color: var(--humo); background: #ffffff08; } span { color: var(--humo); }
	.oficios { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; } .rol { text-align: center; color: var(--flor); font-weight: 600; } .oficios button { min-height: 46px; padding: 4px 2px; font-size: 15px; background: #ffffff14; font-weight: 600; } .oficios .va { background: var(--violeta); color: #1d0b38; }
</style>
