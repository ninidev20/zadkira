<script lang="ts">
	import type { Juego } from '../juego/juego.svelte';
	import { NOMBRE } from '../nombre';
	import { LISTA_OFICIOS, OFICIOS, type Oficio } from '../nucleo/datos';
	import Ajustes from './Ajustes.svelte';
	import Elegir from './Elegir.svelte';
	import Icono from './Icono.svelte';
	import { ARMAS } from '../nucleo/armas';
	import { DUREZAS, MODOS } from '../nucleo/modos';
	import { MAPAS } from '../nucleo/mundo';
	import { nivelClase, puntos } from '../nucleo/progreso';
	import { IR, PODERES } from './iconos';
	let { j }: { j: Juego } = $props();
	let hoja = $state<'' | 'ajustes' | 'como' | 'gente' | 'noche'>('');
	const o = $derived(OFICIOS[j.ajustes.oficio]);
	const donde = $derived(MAPAS[j.ajustes.mapa]().nombre), junta = $derived(j.ajustes.companeros ? (j.ajustes.companeros === 1 ? 'con un compañero' : 'con tres compañeros') : 'solo');
	const TITULOS = { '': '', ajustes: 'Ajustes', como: 'Cómo se juega', gente: 'Con amigos', noche: 'Tu noche' };
	const lleva = $derived(j.mio.lleva[j.ajustes.oficio]), sobra = $derived(puntos(j.mio, j.ajustes.oficio));
	const pone = (k: Oficio) => { j.ajustes.oficio = k; j.guardar(); };
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape') hoja = ''; }} />
<main>
	<header>
		<h1>{NOMBRE}</h1>
		<p>{j.ajustes.modo === 'desvelo' ? 'Esta noche no amanece. Que no se apague el farol.' : j.ajustes.modo === 'procesion' ? 'Siete altares y de vuelta. Que no se apague el farol.' : 'Ocho campanadas hasta que amanezca. Que no se apague el farol.'}</p>
	</header>
	<section>
		<div class="oficios" role="group" aria-label="Escoge tu oficio">
			{#each LISTA_OFICIOS as k (k)}<button class={{ va: j.ajustes.oficio === k }} aria-pressed={j.ajustes.oficio === k} onclick={() => pone(k)}><Icono n={j.mio.lleva[k]} t={22} />{OFICIOS[k].nombre}</button>{/each}
		</div>
		<div class="ficha">
			<p><b>{o.rol}.</b> <span>{o.que}</span></p>
			<ul>{#each [ARMAS[lleva].nombre, o.segundo, o.habilidad] as n, i (n)}<li><Icono n={i ? PODERES[j.ajustes.oficio][i - 1] : lleva} t={18} />{n}</li>{/each}</ul>
		</div>
		<button class="noche" onclick={() => (hoja = 'noche')}><span><b>{MODOS[j.ajustes.modo].nombre} en {donde}</b><small>{DUREZAS[j.ajustes.dureza].nombre}, {junta}</small></span><i>Cambiar</i></button>
		{#if j.guardada}<button class="noche sigue" onclick={() => j.seguirNoche()}><span><b>Sigue tu noche</b><small>{MODOS[j.guardada.reglas.modo].nombre} en {MAPAS[j.guardada.mapa]().nombre}, campanada {j.guardada.oleada}</small></span><i>Seguir</i></button>{/if}
		<div class="salir"><button class="gordo jugar" onclick={() => j.jugar()}>{IR[j.ajustes.mapa]}</button>
		<button class="flaco taller" onclick={() => (j.taller = true)}>Taller<small>{sobra ? `${sobra} ${sobra === 1 ? 'punto' : 'puntos'} por usar` : `Nivel ${nivelClase(j.mio.xp[j.ajustes.oficio]).nivel}`}</small></button></div>
		<nav>
			<button onclick={() => (hoja = 'gente')}>Con amigos</button>
			<button onclick={() => (hoja = 'como')}>Cómo se juega</button>
			<button onclick={() => (hoja = 'ajustes')}>Ajustes</button>
		</nav>
		{#if j.marca}<p class="mejor">{j.marca.gano ? `Aquí has visto amanecer ${j.marca.gano === 1 ? 'una vez' : `${j.marca.gano} veces`}` : `Lo más lejos aquí: campanada ${j.marca.llego}`}</p>{/if}
	</section>
</main>

{#if hoja}
	<div class="hoja" role="dialog" aria-modal="true" aria-label={TITULOS[hoja]}>
		<div>
			{#if hoja === 'ajustes'}<h2>Ajustes</h2><Ajustes {j} />
			{:else if hoja === 'noche'}<h2>Tu noche</h2><Elegir {j} mapa={j.ajustes.mapa} reglas={j.reglas} />
				<div class="grupo" role="group" aria-label="Con cuántos juegas">
					{#each [[0, 'Solo'], [1, 'Con uno'], [3, 'Con tres']] as [n, t] (n)}<button class={{ va: j.ajustes.companeros === n }} aria-pressed={j.ajustes.companeros === n} onclick={() => { j.ajustes.companeros = n as 0 | 1 | 3; j.guardar(); }}>{t}</button>{/each}
				</div>
				<p class="nota">Los compañeros los maneja el juego y completan las clases que falten.</p>
			{:else if hoja === 'gente'}<h2>Con amigos y con gente</h2>
				<p>Hasta cuatro en la misma plaza: con un enlace para tus amigos, o en la fila para jugar con quien esté conectado.</p>
				{#if j.servidor}
					<label>Tu nombre <input maxlength="14" bind:value={j.ajustes.nombre} placeholder="Vecino" autocomplete="off" /></label>
					<button class="gordo" onclick={() => j.entrar('')}>Hacer una sala para mis amigos</button>
					<button class="flaco" onclick={() => j.entrar('gente')}>Jugar con quien esté</button>
				{:else}<p>Las salas ya están hechas, pero el servidor sigue apagado. Mientras tanto puedes salir con compañeros que maneja el juego.</p>{/if}
			{:else}<h2>Cómo se juega</h2>
				<p>Los muertos vienen a apagar el farol: si se apaga, se pierde. Entre campanadas pones obras con los clavos que ganas y escoges una mejora.</p>
				<p>En Procesión el farol camina: un vecino lo lleva de altar en altar mientras lo acompañen. {j.aparato === 'tactil' ? 'Junto a él, el botón de la llama lo pone en tus manos' : `Junto a él, ${j.aparato === 'control' ? 'LB' : j.nombreTecla('cargar')} lo pone en tus manos`}: vas más rápido, pero no puedes pelear.</p>
				{#if j.aparato === 'tactil'}<dl><dt>Pulgar izquierdo</dt><dd>Caminar</dd><dt>Pulgar derecho</dt><dd>Mirar, también arrastrando desde el botón de pegar</dd><dt>Martillo</dt><dd>Las seis obras, de la barricada a la trampa</dd></dl>
				{:else}<dl><dt>{j.paso4} y ratón</dt><dd>Caminar y mirar</dd><dt>Clic</dt><dd>Pegar o tirar. Dejado apretado, sigue</dd><dt>Clic derecho</dt><dd>El poder corto de tu clase</dd><dt>{j.nombreTecla('habilidad')}</dt><dd>El poder grande de tu clase</dd><dt>{j.nombreTecla('esquiva')}</dt><dd>Esquivar. Mientras dura no te pegan</dd><dt>1 a 6</dt><dd>Las obras, de la barricada a la trampa. {j.nombreTecla('voltear')} la voltea</dd><dt>{j.nombreTecla('recarga')}</dt><dd>Recargar</dd><dt>{j.nombreTecla('listo')}</dt><dd>Que suene la campana ya</dd></dl>{/if}
				<button class="flaco" onclick={() => { hoja = ''; j.repetirGuia(); }}>Jugar la guía</button>
			{/if}
			<button class="gordo" onclick={() => (hoja = '')}>{hoja === 'gente' ? 'Volver' : 'Listo'}</button>
		</div>
	</div>
{/if}

<style>
	main { position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: space-between; padding: max(18px, env(safe-area-inset-top)) max(18px, env(safe-area-inset-right)) max(16px, env(safe-area-inset-bottom)) max(18px, env(safe-area-inset-left)); pointer-events: none; }
	main > * { pointer-events: auto; }
	h1 { font: 800 clamp(64px, 21vw, 132px)/.8 var(--titulo); color: #efe0ff; letter-spacing: -.01em; text-shadow: 0 0 34px #8d45ff, 0 4px 0 #4a1d93; }
	header { text-align: center; } header p { margin: 14px auto 0; max-width: 30ch; color: var(--hueso); text-shadow: 0 1px 6px #000; text-wrap: balance; }
	section { display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; width: min(440px, 100%); margin: 0 auto; }
	.oficios { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 5px; }
	.oficios button { display: flex; gap: 5px; align-items: center; justify-content: center; min-height: 48px; padding: 4px 2px; font-weight: 700; font-size: 16px; letter-spacing: -0.01em; background: #1b1130d9; color: var(--humo); }
	.oficios .va { background: var(--violeta); color: #1d0b38; }
	.ficha { background: #1b1130d9; padding: 10px 12px; display: grid; grid-template-columns: minmax(0, 1fr);  gap: 8px; font-size: 15px; } ul { list-style: none; padding: 0; display: flex; flex-wrap: wrap; gap: 4px 14px; color: var(--flor); font-weight: 600; } li { display: flex; gap: 5px; align-items: center; }
	.grupo { display: flex; gap: 4px; } .grupo button { flex: 1 1 0; min-width: 0; min-height: 48px; padding: 4px 6px; background: #ffffff14; color: var(--humo); font-weight: 700; font-size: 17px; } .grupo .va { background: var(--violeta); color: #1d0b38; } .nota { font-size: 15px; }
	.noche { display: flex; justify-content: space-between; align-items: center; gap: 10px; min-height: 54px; padding: 6px 12px; background: #1b1130d9; text-align: left; line-height: 1.2; } .sigue { background: #4b2f86; } .sigue small { color: var(--flor); } .sigue i { color: #fff; } .noche:hover { background: #2b1c4ce6; } .noche b { display: block; font-size: 18px; } .noche small { font-size: 15px; color: var(--humo); } .noche i { font-style: normal; font-weight: 600; color: var(--flor); }
	.salir { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; } .jugar { font-size: 24px; min-height: 60px; } .taller { background: #4b2f86; line-height: 1.1; font-size: 18px; } .taller small { display: block; font-size: 13px; color: var(--flor); }
	.ficha b { color: var(--flor); }
	nav { display: flex; justify-content: space-between; } nav button { min-height: 44px; padding: 4px 6px; font-weight: 600; text-shadow: 0 1px 4px #000; } nav button:hover { color: var(--flor); }
	.mejor { text-align: center; color: var(--humo); font-size: 14px; }
	label { display: grid; gap: 4px; } input { font: inherit; color: inherit; background: #ffffff14; border: 0; padding: 10px; min-height: 46px; width: 100%; }
	dl { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 6px 14px; } dt { color: var(--flor); font-weight: 700; }
	@media (min-aspect-ratio: 1/1) {
		main { justify-content: center; gap: clamp(8px, 3vh, 30px); padding-left: max(5vw, env(safe-area-inset-left)); }
		header { text-align: left; } header p { margin-left: 0; max-width: 40ch; } h1 { font-size: clamp(54px, 19vh, 170px); } section { margin: 0; width: min(420px, 46vw); }
	}
	@media (min-aspect-ratio: 1/1) and (max-height: 470px) { main { gap: 4px; padding-top: 6px; padding-bottom: 6px; } header p { display: none; } h1 { font-size: 52px; } section { gap: 5px; } .ficha p, .mejor { display: none; } .ficha { padding: 6px 10px; } .oficios button { padding: 2px 0; gap: 3px; font-size: 14px; min-height: 44px; } .jugar { min-height: 46px; } .jugar { padding: 4px; font-size: 20px; box-shadow: none; } .noche { min-height: 46px; padding: 2px 10px; } .noche b { font-size: 16px; } .noche small { font-size: 13px; } }
	@media (min-aspect-ratio: 1/1) and (max-height: 340px) { .ficha { display: none; } }
	@media (max-aspect-ratio: 1/1) and (max-height: 640px) { h1 { font-size: 58px; } header p { margin-top: 6px; font-size: 14px; } .ficha { padding: 7px 10px; gap: 4px; } .ficha p span { display: none; } .oficios button { min-height: 44px; } section { gap: 7px; } }
	@media (max-width: 380px) { .oficios { gap: 4px; } .oficios button { font-size: 14px; padding: 4px 0; gap: 3px; } }
	@media (max-width: 340px) { .oficios button { font-size: 13px; } }
</style>
