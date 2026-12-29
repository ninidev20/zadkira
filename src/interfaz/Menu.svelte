<script lang="ts">
	import { onMount } from 'svelte';
	import type { Juego } from '../juego/juego.svelte';
	import { cual } from '../idioma/idioma';
	import { cuantaGente } from '../juego/latido';
	import { NOMBRE } from '../nombre';
	import { LISTA_OFICIOS, OFICIOS, type Oficio } from '../nucleo/datos';
	import type { Con } from '../juego/ajustes';
	import { esCodigo } from '../red/cable';
	import Ajustes from './Ajustes.svelte';
	import Elegir from './Elegir.svelte';
	import Icono from './Icono.svelte';
	import { ARMAS } from '../nucleo/armas';
	import { DUREZAS, MODOS } from '../nucleo/modos';
	import { MAPAS } from '../nucleo/mundo';
	import { nivelClase, puntos } from '../nucleo/progreso';
	import { nocheDelDia } from '../nucleo/logros';
	import Cuaderno from './Cuaderno.svelte';
	import { IR, PODERES } from './iconos';
	import { CASA } from '../juego/tienda';
	import nini from './nini.webp';
	let { j }: { j: Juego } = $props();
	let hoja = $state<'' | 'ajustes' | 'como' | 'noche' | 'hoy' | 'cuaderno'>(''), codigo = $state('');
	let gente = $state(''); onMount(async () => { gente = await cuantaGente(cual(j.ajustes.idioma)); });
	const o = $derived(OFICIOS[j.ajustes.oficio]);
	const donde = $derived(MAPAS[j.ajustes.mapa]().nombre), junta = $derived(j.ajustes.companeros ? (j.ajustes.companeros === 1 ? 'con un compañero' : 'con tres compañeros') : 'sin compañeros');
	const con = $derived(j.ajustes.con), limpio = $derived(codigo.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 6));
	const CON: [Con, string][] = [['solo', 'Solo'], ['amigos', 'Con amigos'], ['gente', 'Con gente']];
	const TITULOS = { '': '', ajustes: 'Ajustes', como: 'Cómo se juega', noche: 'Tu noche', hoy: 'La de hoy', cuaderno: 'Cuaderno' };
	const hoy = $derived(nocheDelDia(j.hoy)), dias = $derived(j.progreso.hoja.dias), jugada = $derived(dias.ultimo === j.hoy), fecha = new Date().toLocaleDateString(document.documentElement.lang, { day: 'numeric', month: 'short' });
	const lleva = $derived(j.mio.lleva[j.ajustes.oficio]), sobra = $derived(puntos(j.mio, j.ajustes.oficio));
	const pone = (k: Oficio) => j.cambiarOficio(k);
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape') hoja = ''; }} />
<main class={{ junta: con !== 'solo', sigueotra: con === 'solo' && !!j.guardada }}>
	<header>
		{#if j.sitio}<div class="barra">
			<a class="chapa" href={CASA}><img src={nini} width="30" height="30" alt="NiniDev20" /><span>Más juegos</span></a>
			{#if j.cuenta}<a class="chapa entrar" {...j.puerta} aria-label={`Tu cuenta: ${j.cuenta.nombre}`}><Icono n="solo" t={18} /><span translate="no">{j.cuenta.nombre}</span></a>
			{:else if j.hayCuenta}<a class="chapa entrar" {...j.puerta}><span>Iniciar sesión</span></a>{/if}
		</div>{/if}
		<h1>{NOMBRE}</h1>
		<p>{j.ajustes.modo === 'desvelo' ? 'Esta noche no amanece. Que no se apague el farol.' : j.ajustes.modo === 'procesion' ? 'Siete altares y de vuelta. Que no se apague el farol.' : 'Ocho campanadas hasta que amanezca. Que no se apague el farol.'}</p>
	</header>
	<section>
		<div class="oficios" role="group" aria-label="Escoge tu oficio">
			{#each LISTA_OFICIOS as k (k)}<button class={{ va: j.ajustes.oficio === k, no: !j.abierto({ oficio: k }) }} aria-pressed={j.ajustes.oficio === k} onclick={() => pone(k)}><Icono n={j.abierto({ oficio: k }) ? j.mio.lleva[k] : 'candado'} t={22} />{j.clase(k)}</button>{/each}
		</div>
		<div class="ficha">
			<p><b>{o.rol}.</b> <span>{o.que}</span></p>
			<button class="cuerpo" aria-label={j.cuerpo() === 'mujer' ? 'Es mujer. Tócalo para cambiar a hombre' : 'Es hombre. Tócalo para cambiar a mujer'} onclick={() => j.cambiarCuerpo(j.cuerpo() === 'mujer' ? 'hombre' : 'mujer')}>{j.cuerpo() === 'mujer' ? 'Mujer' : 'Hombre'}<Icono n="voltear" t={16} /></button>
			<ul>{#each [ARMAS[lleva].nombre, o.segundo, o.habilidad] as n, i (n)}<li><Icono n={i ? PODERES[j.ajustes.oficio][i - 1] : lleva} t={18} />{n}</li>{/each}</ul>
		</div>
		<div class="con" role="group" aria-label="Con quién juegas">{#each CON as [k, t] (k)}<button class={{ va: con === k }} aria-pressed={con === k} onclick={() => { j.ajustes.con = k; j.guardar(); }}>{t}</button>{/each}</div>
		{#if con === 'solo'}
		<div class="cual"><button class="noche" onclick={() => (hoja = 'noche')}><span><b>{MODOS[j.ajustes.modo].nombre} en {donde}</b><small>{DUREZAS[j.ajustes.dureza].nombre}, {junta}</small></span><i>Cambiar</i></button><button class="noche hoy" onclick={() => (j.demo ? (j.ofrece = true) : (hoja = 'hoy'))}><span><b>La de hoy</b><small>{jugada ? 'Ya la jugaste' : fecha}</small></span></button></div>
		{#if j.guardada}<button class="noche sigue" onclick={() => j.seguirNoche()}><span><b>Sigue tu noche</b><small>{MODOS[j.guardada.reglas.modo].nombre} en {MAPAS[j.guardada.mapa]().nombre}, campanada {j.guardada.oleada}</small></span><i>Seguir</i></button>{/if}
		{:else if !j.servidor}<p class="apagado">Las salas {con === 'amigos' ? 'para amigos' : 'con desconocidos'} todavía no están encendidas. Por ahora sales con tres compañeros del juego.</p>
		{:else}
			<div class="datos"><label><span>Tu nombre</span><input maxlength="14" bind:value={j.ajustes.nombre} placeholder="Tu nombre" autocomplete="off" /></label>
			{#if con === 'amigos'}<label><span>Código, si tienes</span><input maxlength="7" bind:value={codigo} placeholder="Código" autocomplete="off" autocapitalize="off" spellcheck="false" /></label>{/if}</div>
			<p class={['explica', con]}>{con === 'amigos' ? 'Hasta cuatro. Haces una sala y mandas el enlace o el código.' : 'Hasta cuatro, en La Plaza. Si falta gente, completa el juego.'}</p>
		{/if}
		<div class="salir">{#if con === 'solo'}<button class="gordo jugar" onclick={() => j.jugar()}>{IR[j.ajustes.mapa]}</button>
			{:else if !j.servidor}<button class="gordo jugar" onclick={() => j.conCompaneros()}>Salir con tres</button>
			{:else if con === 'gente'}<button class="gordo jugar" onclick={() => j.entrar('gente')}>Buscar gente</button>
			{:else}<button class="gordo jugar" disabled={!!limpio && !esCodigo(limpio)} onclick={() => j.entrar(limpio)}>{limpio ? 'Entrar a la sala' : 'Hacer una sala'}</button>{/if}
		<button class="flaco taller" onclick={() => (j.taller = true)}>Taller<small>{sobra ? `${sobra} ${sobra === 1 ? 'punto' : 'puntos'} por usar` : `Nivel ${nivelClase(j.mio.xp[j.ajustes.oficio]).nivel}`}</small></button></div>
		<nav>
			<button onclick={() => (hoja = 'como')}>Cómo se juega</button>
			<button onclick={() => (hoja = 'cuaderno')}>Cuaderno</button>
			<button onclick={() => (hoja = 'ajustes')}>Ajustes</button>
		</nav>
		{#if j.marca}<p class="mejor">{j.marca.gano ? `Aquí has visto amanecer ${j.marca.gano === 1 ? 'una vez' : `${j.marca.gano} veces`}` : `Lo más lejos aquí: campanada ${j.marca.llego}`}{gente && ` · ${gente}`}</p>{:else if gente}<p class="mejor">{gente}</p>{/if}
	</section>
</main>

{#if hoja === 'cuaderno'}<Cuaderno {j} cerrar={() => (hoja = '')} />
{:else if hoja}
	<div class="hoja" role="dialog" aria-modal="true" aria-label={TITULOS[hoja]}>
		<div>
			{#if hoja === 'ajustes'}<h2>Ajustes</h2><Ajustes {j} />
			{:else if hoja === 'noche'}<h2>Tu noche</h2><Elegir {j} mapa={j.ajustes.mapa} reglas={j.reglas} />
				<div class="grupo" role="group" aria-label="Quién te acompaña">
					{#each [[0, 'Nadie más'], [1, 'Uno más'], [3, 'Tres más']] as [n, t] (n)}<button class={{ va: j.ajustes.companeros === n }} aria-pressed={j.ajustes.companeros === n} onclick={() => { j.ajustes.companeros = n as 0 | 1 | 3; j.guardar(); }}>{t}</button>{/each}
				</div>
				<p class="nota">A los compañeros los maneja el juego, y completan las clases que falten.</p>
			{:else if hoja === 'hoy'}<h2>La de hoy</h2>
				<p><b>{MODOS[hoy.reglas.modo].nombre} en {MAPAS[hoy.mapa]().nombre}</b>, {DUREZAS[hoy.reglas.dureza].nombre.toLowerCase()}, con {j.clase(hoy.oficio)} y un compañero del juego.</p>
				<p>Es la misma noche para todo el mundo y mañana cambia. Tus armas y mejoras son las tuyas.</p>
				{#if jugada}<p class="van">{dias.mejor > 90 ? 'Hoy ya la viste amanecer.' : `Hoy llegaste ${hoy.reglas.modo === 'procesion' ? 'al altar' : 'a la campanada'} ${dias.mejor}.`}</p>{/if}
				{#if dias.van}<p class="nota">Has jugado {dias.van === 1 ? 'una noche del día' : `${dias.van} noches del día`}.</p>{/if}
				<button class="gordo" onclick={() => j.jugarDia()}>{jugada ? 'Jugarla otra vez' : 'Jugar la de hoy'}</button>
			{:else}<h2>Cómo se juega</h2>
				<p>Los muertos vienen a apagar el farol: si se apaga, se pierde. Con los clavos que ganas construyes para defenderlo, cuando quieras, y entre campanadas escoges una mejora.</p>
				<p>En Procesión el farol camina: un vecino lo lleva de altar en altar mientras lo acompañen. {j.aparato === 'tactil' ? 'Junto a él, el botón de la llama lo pone en tus manos' : `Junto a él, ${j.aparato === 'control' ? 'LB' : j.nombreTecla('cargar')} lo pone en tus manos`}: vas más rápido, pero no puedes pelear.</p>
				{#if j.aparato === 'tactil'}<dl><dt>Pulgar izquierdo</dt><dd>Caminar</dd><dt>Pulgar derecho</dt><dd>Mirar, también arrastrando desde el botón de pegar</dd><dt>Martillo</dt><dd>Barricadas y las tres cosas que solo construye tu clase. La mano las recoge</dd></dl>
				{:else if j.aparato === 'control'}<dl><dt>Palancas</dt><dd>Caminar con la izquierda y mirar con la derecha</dd><dt>RT</dt><dd>Pegar o tirar. Dejado apretado, sigue</dd><dt>LT</dt><dd>El poder corto de tu clase</dd><dt>RB</dt><dd>El poder grande de tu clase</dd><dt>A</dt><dd>Esquivar. Mientras dura no te pegan</dd><dt>Cruceta</dt><dd>Barricadas y las tres cosas que solo construye tu clase. LB las voltea y X las recoge</dd><dt>X</dt><dd>Recargar</dd><dt>Select</dt><dd>Que suene la campana ya</dd></dl>
				{:else}<dl><dt>{j.paso4} y ratón</dt><dd>Caminar y mirar</dd><dt>Clic</dt><dd>Pegar o tirar. Dejado apretado, sigue</dd><dt>{j.nombreTecla('segundo')} o clic derecho</dt><dd>El poder corto de tu clase</dd><dt>{j.nombreTecla('habilidad')}</dt><dd>El poder grande de tu clase</dd><dt>{j.nombreTecla('esquiva')}</dt><dd>Esquivar. Mientras dura no te pegan</dd><dt>1 a 4</dt><dd>Barricadas y las tres cosas que solo construye tu clase. {j.nombreTecla('voltear')} las voltea</dd><dt>5</dt><dd>Recoger lo que pusiste, con sus clavos, para moverlo</dd><dt>{j.nombreTecla('recarga')}</dt><dd>Recargar</dd><dt>{j.nombreTecla('listo')}</dt><dd>Que suene la campana ya</dd></dl>{/if}
				<button class="flaco" onclick={() => { hoja = ''; j.repetirGuia(); }}>Jugar la guía</button>
			{/if}
			<button class={hoja === 'hoy' ? 'flaco' : 'gordo'} onclick={() => (hoja = '')}>{hoja === 'hoy' ? 'Volver' : 'Listo'}</button>
		</div>
	</div>
{/if}

<style>
	main { position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: space-between; padding: max(18px, env(safe-area-inset-top)) max(18px, env(safe-area-inset-right)) max(16px, env(safe-area-inset-bottom)) max(18px, env(safe-area-inset-left)); pointer-events: none; }
	main > * { pointer-events: auto; }
	h1 { font: 800 clamp(64px, 21vw, 132px)/.8 var(--titulo); color: #efe0ff; letter-spacing: -.01em; text-shadow: 0 0 34px #8d45ff, 0 4px 0 #4a1d93; }
	header { text-align: center; } header p { margin: 14px auto 0; max-width: 30ch; color: var(--hueso); text-shadow: 0 1px 6px #000; text-wrap: balance; }
	/* Arriba: la salida a los demás juegos y la cuenta. Parado va sobre el título; acostado, en la esquina derecha. */
	.barra { display: flex; justify-content: space-between; gap: 8px; margin-bottom: 8px; }
	.chapa { display: flex; align-items: center; gap: 7px; min-width: 0; min-height: 44px; padding: 4px 11px; background: #1b1130d9; color: var(--hueso); font-weight: 700; font-size: 15px; letter-spacing: -.01em; white-space: nowrap; text-decoration: none; } .chapa:first-child { flex: none; padding-left: 7px; } .chapa img { border-radius: 50%; } .chapa:hover { background: #2b1c4ce6; } .chapa:focus-visible { outline: 3px solid var(--violeta); outline-offset: 2px; } .chapa :global(svg) { flex: none; } .chapa span { overflow: hidden; text-overflow: ellipsis; }
	.entrar { background: #4b2f86; } .entrar:hover { background: #5d3ca3; }
	section { display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; width: min(440px, 100%); margin: 0 auto; }
	.oficios { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 5px; }
	.oficios button { display: flex; gap: 5px; align-items: center; justify-content: center; min-height: 48px; padding: 4px 2px; font-weight: 700; font-size: 16px; letter-spacing: -0.01em; background: #1b1130d9; color: var(--humo); }
	.oficios .va { background: var(--violeta); color: #1d0b38; }
	.ficha { background: #1b1130d9; padding: 10px 12px; display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 8px; font-size: 15px; } .ficha ul { grid-column: span 2; } .cuerpo { display: flex; align-items: center; gap: 6px; align-self: start; min-height: 44px; padding: 4px 10px; font-weight: 700; background: #ffffff1c; color: var(--flor); } ul { list-style: none; padding: 0; display: flex; flex-wrap: wrap; gap: 4px 14px; color: var(--flor); font-weight: 600; } li { display: flex; gap: 5px; align-items: center; }
	.grupo { display: flex; gap: 4px; } .grupo button { flex: 1 1 0; min-width: 0; min-height: 48px; padding: 4px 6px; background: #ffffff14; color: var(--humo); font-weight: 700; font-size: 17px; } .grupo .va { background: var(--violeta); color: #1d0b38; } .nota { font-size: 15px; }
	.noche { display: flex; justify-content: space-between; align-items: center; gap: 10px; min-height: 54px; padding: 6px 12px; background: #1b1130d9; text-align: left; line-height: 1.2; } .sigue { background: #4b2f86; } .sigue small { color: var(--flor); } .sigue i { color: #fff; } .noche:hover { background: #2b1c4ce6; } .noche b { display: block; font-size: 18px; } .noche small { font-size: 15px; color: var(--humo); } .noche i { font-style: normal; font-weight: 600; color: var(--flor); }
	.salir { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; } .jugar { font-size: 24px; min-height: 60px; } .taller { background: #4b2f86; line-height: 1.1; font-size: 18px; } .taller small { display: block; font-size: 13px; color: var(--flor); }
	.cual { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px; } .hoy b { white-space: nowrap; } .hoy small { color: var(--flor); white-space: nowrap; } .van { color: var(--flor); font-weight: 700; }
	.ficha b { color: var(--flor); }
	nav { display: flex; justify-content: space-between; } nav button { min-height: 44px; padding: 4px 6px; font-weight: 600; text-shadow: 0 1px 4px #000; } nav button:hover { color: var(--flor); }
	.mejor { text-align: center; color: var(--hueso); font-size: 14px; text-shadow: 0 1px 4px #000; }
	.con { display: grid; grid-template-columns: 2fr 3fr 3fr; gap: 4px; } .con button { min-height: 46px; padding: 4px 2px; font-weight: 700; font-size: 17px; background: #1b1130d9; color: var(--humo); } .con .va { background: var(--flor); color: #1d0b38; }
	.datos { display: flex; gap: 8px; } .datos label { flex: 1 1 0; min-width: 0; font-size: 14px; color: var(--humo); gap: 2px; } .explica, .apagado { font-size: 15px; background: #1b1130d9; padding: 7px 12px; } .jugar:disabled { opacity: .5; }
	label { display: grid; gap: 4px; } .datos input { background: #1b1130e6; color: var(--hueso); } input { font: inherit; color: inherit; background: #ffffff14; border: 0; padding: 10px; min-height: 46px; width: 100%; }
	dl { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 6px 14px; } dt { color: var(--flor); font-weight: 700; }
	@media (min-aspect-ratio: 1/1) {
		main { justify-content: center; gap: clamp(8px, 3vh, 30px); padding-left: max(5vw, env(safe-area-inset-left)); }
		.barra { position: absolute; top: max(16px, env(safe-area-inset-top)); right: max(18px, env(safe-area-inset-right)); max-width: 46%; margin: 0; }
		@media (min-height: 471px) { .chapa { font-size: 18px; min-height: 48px; padding-inline: 14px; } }
		header { text-align: left; } header p { margin-left: 0; max-width: 40ch; } h1 { font-size: clamp(54px, 19vh, 170px); } section { margin: 0; width: min(420px, 46vw); }
	}
	@media (min-aspect-ratio: 1/1) and (max-height: 470px) { nav { position: absolute; top: max(4px, env(safe-area-inset-top)); right: max(14px, env(safe-area-inset-right)); gap: 14px; } .barra { top: calc(max(4px, env(safe-area-inset-top)) + 48px); right: max(14px, env(safe-area-inset-right)); } .con button { min-height: 44px; font-size: 16px; } .datos span, .explica { display: none; } .apagado { font-size: 13px; line-height: 1.25; padding: 4px 10px; } .sigueotra h1 { display: none; } main { gap: 4px; padding-top: 6px; padding-bottom: 6px; } header p, .cual i { display: none; } .noche { padding: 6px 10px; } h1 { font-size: 52px; } section { gap: 5px; } .ficha p, .mejor { display: none; } .ficha { padding: 2px 2px 2px 10px; } .ficha ul { grid-column: 1; grid-row: 1; } .cuerpo { align-self: center; min-height: 40px; } .oficios button { padding: 2px 0; gap: 3px; font-size: 14px; min-height: 44px; } .jugar { min-height: 46px; } .jugar { padding: 4px; font-size: 20px; box-shadow: none; } .noche { min-height: 46px; padding: 2px 10px; } .noche b { font-size: 16px; } .noche small { font-size: 13px; } }
	/* Con la letra grande sobra menos alto: se va lo que solo adorna. */
	:global(.grande) :is(.junta, .sigueotra) :is(header p, .ficha p span), :global(.grande) .explica { display: none; } :global(.grande) .datos label { display: flex; align-items: center; } :global(.grande) .datos span { white-space: nowrap; }
	@media (min-aspect-ratio: 1/1) and (max-height: 340px) { .ficha { display: none; } }
	@media (max-aspect-ratio: 1/1) and (max-height: 640px) { .junta .datos label { display: flex; align-items: center; } .junta .datos label + label span, .junta .datos label:has(+ label) span, .explica, .sigueotra header p { display: none; } .datos span { white-space: nowrap; } h1 { font-size: 58px; } header p { margin-top: 6px; font-size: 14px; } .ficha { padding: 7px 10px; gap: 4px; } .ficha p span { display: none; } .oficios button { min-height: 44px; } section { gap: 7px; } }
	@media (max-aspect-ratio: 1/1) and (max-height: 600px) { header p { display: none; } .barra { margin-bottom: 4px; } .sigueotra .barra ~ h1 { display: none; } }
	@media (max-width: 400px) { .cual i { display: none; } .noche { padding: 6px 10px; } .noche b { font-size: 17px; } }
	@media (max-width: 380px) { .oficios { gap: 4px; } .oficios button { font-size: 14px; padding: 4px 0; gap: 3px; } }
	@media (max-width: 340px) { .oficios button { font-size: 13px; } }
</style>
