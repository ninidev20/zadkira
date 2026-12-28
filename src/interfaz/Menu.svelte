<script lang="ts">
	import type { Juego } from '../juego/juego.svelte';
	import { NOMBRE } from '../nombre';
	import { LISTA_OFICIOS, OFICIOS, OLEADAS, type Oficio } from '../nucleo/datos';
	import Ajustes from './Ajustes.svelte';
	import Icono from './Icono.svelte';
	import { ARMAS } from '../nucleo/armas';
	import { LISTA_MAPAS, MAPAS } from '../nucleo/mundo';
	import { nivelClase, puntos } from '../nucleo/progreso';
	import { PODERES } from './iconos';
	let { j }: { j: Juego } = $props();
	let hoja = $state<'' | 'ajustes' | 'como' | 'gente'>('');
	const o = $derived(OFICIOS[j.ajustes.oficio]);
	const mapas = LISTA_MAPAS.map((k) => MAPAS[k]());
	const lleva = $derived(j.mio.lleva[j.ajustes.oficio]), sobra = $derived(puntos(j.mio, j.ajustes.oficio));
	const pone = (k: Oficio) => { j.ajustes.oficio = k; j.guardar(); };
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape') hoja = ''; }} />
<main>
	<header>
		<h1>{NOMBRE}</h1>
		<p>Ocho campanadas hasta que amanezca. Que no se apague el farol.</p>
	</header>
	<section>
		<div class="oficios" role="group" aria-label="Escoge tu oficio">
			{#each LISTA_OFICIOS as k (k)}<button class={{ va: j.ajustes.oficio === k }} aria-pressed={j.ajustes.oficio === k} onclick={() => pone(k)}><Icono n={j.mio.lleva[k]} t={26} />{OFICIOS[k].nombre}</button>{/each}
		</div>
		<div class="ficha">
			<p><b>{o.rol}.</b> <span>{o.que}</span></p>
			<ul>{#each [ARMAS[lleva].nombre, o.segundo, o.habilidad] as n, i (n)}<li><Icono n={i ? PODERES[j.ajustes.oficio][i - 1] : lleva} t={18} />{n}</li>{/each}</ul>
		</div>
		<div class="grupo" role="group" aria-label="Dónde juegas">{#each mapas as m (m.id)}<button class={{ va: j.ajustes.mapa === m.id }} aria-pressed={j.ajustes.mapa === m.id} title={m.que} onclick={() => j.mapa(m.id)}>{m.nombre}</button>{/each}</div>
		<div class="grupo" role="group" aria-label="Con cuántos juegas">
			{#each [[0, 'Solo'], [1, 'Con un compañero'], [3, 'Con tres']] as [n, t] (n)}<button class={{ va: j.ajustes.companeros === n }} aria-pressed={j.ajustes.companeros === n} onclick={() => { j.ajustes.companeros = n as 0 | 1 | 3; j.guardar(); }}>{t}</button>{/each}
		</div>
		<div class="salir"><button class="gordo jugar" onclick={() => j.jugar()}>{j.ajustes.mapa === 'puerto' ? 'Al puerto' : 'A la plaza'}</button>
		<button class="flaco taller" onclick={() => (j.taller = true)}>Taller<small>{sobra ? `${sobra} ${sobra === 1 ? 'punto' : 'puntos'} por usar` : `Nivel ${nivelClase(j.mio.xp[j.ajustes.oficio]).nivel}`}</small></button></div>
		<nav>
			<button onclick={() => (hoja = 'gente')}>Con amigos</button>
			<button onclick={() => (hoja = 'como')}>Cómo se juega</button>
			<button onclick={() => (hoja = 'ajustes')}>Ajustes</button>
		</nav>
		{#if j.ajustes.mejor}<p class="mejor">{j.ajustes.ganadas ? `Has visto amanecer ${j.ajustes.ganadas === 1 ? 'una vez' : `${j.ajustes.ganadas} veces`}` : `Lo más lejos: campanada ${j.ajustes.mejor} de ${OLEADAS.length}`}</p>{/if}
	</section>
</main>

{#if hoja}
	<div class="hoja" role="dialog" aria-modal="true" aria-label={hoja === 'ajustes' ? 'Ajustes' : hoja === 'como' ? 'Cómo se juega' : 'Con amigos'}>
		<div>
			{#if hoja === 'ajustes'}<h2>Ajustes</h2><Ajustes {j} />
			{:else if hoja === 'gente'}<h2>Con amigos y con gente</h2>
				<p>Hasta cuatro en la misma plaza: con un enlace para tus amigos, o en la fila para jugar con quien esté conectado.</p>
				{#if j.servidor}
					<label>Tu nombre <input maxlength="14" bind:value={j.ajustes.nombre} placeholder="Vecino" autocomplete="off" /></label>
					<button class="gordo" onclick={() => j.entrar('')}>Hacer una sala para mis amigos</button>
					<button class="flaco" onclick={() => j.entrar('gente')}>Jugar con quien esté</button>
				{:else}<p>Las salas ya están hechas, pero el servidor sigue apagado. Mientras tanto puedes salir con compañeros que maneja el juego.</p>{/if}
			{:else}<h2>Cómo se juega</h2>
				<p>Los muertos vienen a apagar el farol. Entre campanadas pones obras con los clavos que ganas y escoges una mejora.</p>
				{#if j.aparato === 'tactil'}<dl><dt>Pulgar izquierdo</dt><dd>Caminar</dd><dt>Pulgar derecho</dt><dd>Mirar, también arrastrando desde el botón de pegar</dd><dt>Martillo</dt><dd>Barricada, abrojos o torreta</dd></dl>
				{:else}<dl><dt>WASD y ratón</dt><dd>Caminar y mirar</dd><dt>Clic</dt><dd>Pegar o tirar. Dejado apretado, sigue</dd><dt>Clic derecho</dt><dd>El poder corto: Herradura, Corrientazo o Humo</dd><dt>Q</dt><dd>El poder grande: Yunque, Cortocircuito o Corro</dd><dt>Espacio</dt><dd>Esquivar. Mientras dura no te pegan</dd><dt>1, 2, 3</dt><dd>Barricada, abrojos, torreta. X la voltea</dd><dt>R</dt><dd>Recargar</dd><dt>Enter</dt><dd>Que suene la campana ya</dd></dl>{/if}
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
	.oficios { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
	.oficios button { display: grid; gap: 2px; justify-items: center; align-content: center; min-height: 62px; padding: 5px 2px; font-weight: 700; font-size: 16px; background: #1b1130d9; color: var(--humo); }
	.oficios .va { background: var(--violeta); color: #1d0b38; }
	.ficha { background: #1b1130d9; padding: 10px 12px; display: grid; grid-template-columns: minmax(0, 1fr);  gap: 8px; font-size: 15px; } ul { list-style: none; padding: 0; display: flex; flex-wrap: wrap; gap: 4px 14px; color: var(--flor); font-weight: 600; } li { display: flex; gap: 5px; align-items: center; }
	.grupo { display: flex; gap: 2px; } .grupo button { flex: 1 1 auto; min-height: 44px; padding: 4px 8px; background: #1b1130d9; color: var(--humo); font-weight: 600; font-size: 15px; } .grupo .va { background: #4b2f86; color: #fff; }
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
	@media (min-aspect-ratio: 1/1) and (max-height: 470px) { main { gap: 4px; padding-top: 6px; padding-bottom: 6px; } header p { display: none; } h1 { font-size: 52px; } section { gap: 5px; } .ficha p, .mejor { display: none; } .ficha { padding: 6px 10px; } .oficios button { display: flex; align-items: center; gap: 5px; } .oficios button, .jugar { min-height: 46px; } .jugar { padding: 4px; font-size: 20px; box-shadow: none; } }
	@media (max-aspect-ratio: 1/1) and (max-height: 640px) { h1 { font-size: 58px; } header p { margin-top: 6px; font-size: 14px; } .ficha { padding: 7px 10px; gap: 4px; } .ficha p span { display: none; } .oficios button { min-height: 54px; } section { gap: 7px; } }
</style>
