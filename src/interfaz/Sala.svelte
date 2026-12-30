<script lang="ts">
	// La sala de espera: quién está, qué oficio lleva cada quien y cuándo suena la campana.
	import { hayAmigos, invitarAmigos } from '../juego/amigos';
	import type { Juego } from '../juego/juego.svelte';
	import { ARMAS } from '../nucleo/armas';
	import { DUREZAS, MODOS } from '../nucleo/modos';
	import { MAPAS } from '../nucleo/mundo';
	import { t } from '../idioma/idioma';
	import Elegir from './Elegir.svelte';
	import { IR } from './iconos';
	import { GENEROS, LISTA_OFICIOS, nombreDe, OFICIOS } from '../nucleo/datos';
	let { j }: { j: Juego } = $props();
	let copiado = $state(false);
	const s = $derived(j.sala), manda = $derived(!!s && s.manda === s.yo), hay = $derived(s?.gente.length ?? 0), listo = $derived(!!s?.gente.find((g) => g.id === s.yo)?.listo), fallo = $derived(!s && !!j.red && !/^Conectando|Volviendo$/.test(j.red));
	async function invitar() {
		const url = j.enlace();
		try { if (j.aparato === 'tactil' && navigator.share) { await navigator.share({ title: 'Zadkira', text: t('Ven a cuidar el farol conmigo'), url }); return; } await navigator.clipboard.writeText(url); copiado = true; setTimeout(() => (copiado = false), 2500); } catch { /* cerró la hoja de compartir */ }
	}
</script>

<div class="hoja"><div>
	<h2>{!s ? (fallo ? 'No se pudo' : j.ajustes.con === 'gente' ? 'Buscando gente' : 'Abriendo la sala') : s.publica ? (hay < 2 ? 'Buscando gente' : hay < 4 ? 'Ya hay gente' : 'Sala llena') : 'Sala de amigos'}</h2>
	{#if j.red}<p role="status">{j.red}{fallo ? '.' : '…'}</p>{/if}
	{#if fallo}<button class="gordo" onclick={() => j.conCompaneros()}>Salir con compañeros del juego</button>{/if}
	{#if s}
		{#if !s.publica}<div class="codigo"><span>Código <b>{s.codigo}</b></span><button class="flaco" onclick={invitar}>{copiado ? 'Enlace copiado' : 'Mandar el enlace'}</button>{#if hayAmigos()}<button class="flaco" onclick={() => invitarAmigos(invitar)}>Invitar amigos</button>{/if}</div>{/if}
		<ul>{#each s.gente as g (g.id)}<li class={{ yo: g.id === s.yo }}><b>{g.nombre}{g.id === s.yo ? ' (tú)' : ''}</b><span>{nombreDe(g.oficio, g.equipo.ropa)}, {ARMAS[g.equipo.arma].nombre.toLowerCase()}{s.publica && g.listo ? ', listo' : ''}</span></li>{/each}{#each Array(Math.max(0, 4 - s.gente.length)) as _, i (i)}<li class="libre">{s.llenar && !s.publica ? 'Compañero del juego' : 'Puesto libre'}</li>{/each}</ul>
		{#if s.publica && s.estado === 'espera'}<p class="cuenta" role="status">{s.falta > 0 ? `Sale en ${s.falta} s. Lo que falte lo completa el juego.` : 'Ya sale'}</p>{:else if s.estado === 'jugando'}<p>Entrando</p>{/if}
		<label>Tu nombre<input maxlength="14" bind:value={j.ajustes.nombre} placeholder="Vecino" autocomplete="off" onchange={() => j.llamarse()} /></label>
		<div class="oficios" role="group" aria-label="Tu oficio">{#each LISTA_OFICIOS as k (k)}<button class={{ va: j.ajustes.oficio === k, no: !j.abierto({ oficio: k }) }} aria-pressed={j.ajustes.oficio === k} onclick={() => j.cambiarOficio(k)}>{j.clase(k)}</button>{/each}</div>
		<p class="rol">{OFICIOS[j.ajustes.oficio].rol}</p>
		<div class="aspecto"><div class="cuerpos" role="group" aria-label="Cómo se ve">{#each GENEROS as g (g)}<button class={{ va: j.cuerpo() === g }} aria-pressed={j.cuerpo() === g} onclick={() => j.cambiarCuerpo(g)}>{g === 'mujer' ? 'Mujer' : 'Hombre'}</button>{/each}</div><button class="flaco" onclick={() => (j.taller = true)}>Taller</button></div>
		{#if manda && !s.publica && s.estado === 'espera'}<Elegir {j} mapa={s.mapa} reglas={s.reglas} /><label class="llenar"><input type="checkbox" checked={s.llenar} onchange={(e) => j.elegir({ llenar: e.currentTarget.checked })} />Completar con compañeros del juego</label>{:else}<p>{MODOS[s.reglas.modo].nombre} en {MAPAS[s.mapa]().nombre}, {DUREZAS[s.reglas.dureza].nombre.toLowerCase()}.</p>{/if}
		{#if !s.publica && !manda}<p>Empieza cuando {s.gente.find((g) => g.id === s.manda)?.nombre ?? 'quien hizo la sala'} quiera.</p>{/if}
	{/if}
	<div class="pie">
		{#if s && s.estado !== 'jugando'}
			{#if s.publica}{#if listo && hay > 1}<p>Falta que los demás también quieran.</p>{:else}<button class="gordo" onclick={() => j.arrancarSala()}>{hay < 2 ? 'Salir ya con compañeros' : 'Estoy listo'}</button>{/if}
			{:else if manda}<button class="gordo" onclick={() => j.arrancarSala()}>{IR[s.mapa]}</button>{/if}
		{/if}
		<button class="flaco" onclick={() => j.salir()}>Salir</button>
	</div>
</div></div>

<style>
	.aspecto { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 8px; } .cuerpos { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; } .cuerpos button { min-height: 46px; font-weight: 700; background: #ffffff14; color: var(--humo); } .cuerpos .va { background: var(--violeta); color: #1d0b38; }
	.codigo { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 4px 12px; font-size: 17px; } .cuenta { color: var(--flor); font-weight: 600; } .pie { position: sticky; bottom: 0; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; padding: 8px 0; background: var(--noche2); align-items: center; } .pie > :only-child { grid-column: 1 / 3; } .codigo b { font-size: 26px; letter-spacing: .12em; color: var(--flor); user-select: text; } label { display: grid; gap: 4px; color: var(--humo); font-size: 15px; } input:not([type]) { font: inherit; font-size: 17px; color: var(--hueso); background: #ffffff14; border: 0; padding: 10px; min-height: 46px; width: 100%; } .llenar { display: flex; align-items: center; gap: 10px; min-height: 44px; color: var(--hueso); } .llenar input { width: 24px; height: 24px; accent-color: var(--flor); }
	ul { list-style: none; padding: 0; display: grid; gap: 4px; } li { display: flex; justify-content: space-between; gap: 10px; background: #ffffff10; padding: 10px 12px; } .yo { box-shadow: inset 3px 0 0 var(--flor); } .libre { color: var(--humo); background: #ffffff08; } span { color: var(--humo); }
	.oficios { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 5px; } .rol { text-align: center; color: var(--flor); font-weight: 600; } .oficios button { min-height: 46px; padding: 4px 2px; font-size: 15px; background: #ffffff14; font-weight: 600; } .oficios .va { background: var(--violeta); color: #1d0b38; }
</style>
