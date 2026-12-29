<script lang="ts">
	import type { Juego } from '../juego/juego.svelte';
	import { DUREZAS, MODOS } from '../nucleo/modos';
	import { premio } from '../nucleo/cuaderno';
	import { logro } from '../nucleo/logros';
	import Icono from './Icono.svelte';
	import { ventana } from './ventana';
	import { CASA } from '../juego/tienda';
	let { j }: { j: Juego } = $props();
	const f = $derived(j.fin);
	const POR = { '': ['Amaneció', 'El farol sigue prendido y el pueblo ya descansa.'], farol: ['Se apagó el farol', 'Sin su llama, los muertos se quedan con el pueblo.'], gente: ['Cayeron todos', 'No quedó nadie de pie para cuidar la llama.'], sueno: ['Hasta aquí por hoy', 'El farol queda prendido. Te llevas lo ganado.'] };
	const marcha = $derived(f?.como.modo === 'procesion');
	const dice = $derived(!f ? ['', ''] : marcha && f.gana ? ['El farol volvió', 'Siete altares prendidos y el pueblo descansa.'] : marcha && f.porque === 'gente' ? ['Cayeron todos', 'No quedó nadie que acompañara al farol.'] : POR[f.porque]);
	let seguir = $state(false); const cierre = $derived(!!f?.final && !seguir), descansan = $derived(Object.values(j.progreso.hoja.visto).reduce((a, n) => a + (n ?? 0), 0));
	$effect(() => { if (cierre) { j.mostrar('final'); return () => j.mostrar(''); } });
	const t = (n: number) => `${Math.floor(n / 60)} min ${n % 60} s`;
</script>

{#if cierre}
	<div class="cierre" role="dialog" aria-modal="true" aria-label="El pueblo descansa">
		<div class="ventana" {@attach ventana(j)}></div>
		<div class="cuento">
			<h2>El pueblo descansa</h2>
			<p>La Plaza, El Puerto, El Cafetal y La Feria amanecieron con el farol prendido. Hoy nadie tiene que cuidar la llama.</p>
			<p>Contigo {descansan === 1 ? 'descansó un muerto' : `descansaron ${descansan} muertos`}. Te quedas con el traje De gala, y el farol sigue ahí para cuando quieras una noche más brava.</p>
			<p class="firma">Zadkira, un juego de NiniDev20. Gracias por jugarlo hasta aquí.</p>
			<button class="gordo" onclick={() => (seguir = true)}>Seguir</button>
		</div>
	</div>
{:else if f}
	<div class={['fin', { gana: f.gana || f.porque === 'sueno' }]} role="dialog" aria-modal="true" aria-label="Final">
		<div>
			<h2>{dice[0]}</h2>
			<p>{dice[1]}</p>
			<dl>
				<div><dt>{marcha ? 'Altar' : 'Campanada'}</dt><dd>{marcha ? (f.oleada > 7 ? (f.gana ? 'Los 7' : 'La vuelta') : `${f.oleada} de 7`) : f.de ? `${f.oleada} de ${f.de}` : f.oleada}</dd></div>
				<div><dt>{MODOS[f.como.modo].nombre}</dt><dd>{f.donde}, {DUREZAS[f.como.dureza].nombre.toLowerCase()}</dd></div>
				<div><dt>Ya descansan</dt><dd>{f.bajas}</dd></div>
				<div><dt>Aguantaste</dt><dd>{t(f.tiempo)}</dd></div>
			</dl>
			{#if f.mejor && f.oleada > 1}<p class="nuevo">{f.gana ? (marcha ? 'Tu primera procesión completa aquí.' : 'Tu primera noche completa aquí.') : f.de ? 'Nunca habías llegado tan lejos aquí.' : `Marca nueva en ${f.donde}: campanada ${f.oleada}.`}</p>{/if}
			{#if f.gana && f.como.dureza === 'tranquila' && f.mejor}<p class="nuevo">Ya puedes con la Normal, que paga más.</p>{/if}
			<p class="paga"><Icono n="hierro" t={22} /><b>+{f.hierro} de hierro</b><span>{f.subio ? `¡Subiste a nivel ${f.nivel}! Tienes un punto nuevo para tu clase.` : `+${f.xp} de experiencia`}</span></p>
			{#if f.logros.length}<div class="logros">{#each f.logros as k (k)}<p><b>{logro(k).nombre}</b><span>{logro(k).que}</span><small>{premio(logro(k).da)}</small></p>{/each}</div>{/if}
			{#if f.cerca && f.cerca.va}<p class="cerca">Ya casi: <b>{logro(f.cerca.k).nombre}</b>, {f.cerca.va} de {f.cerca.pide}. {logro(f.cerca.k).que}.</p>{/if}
			{#if f.gente.length > 1}<ul>{#each f.gente as g (g.nombre)}<li class={{ yo: g.yo }}><span>{g.nombre}, {g.clase.toLowerCase()}</span><b>{g.bajas}</b></li>{/each}</ul>{/if}
			{#if j.demo && !j.enLinea}<p class="cerca">Hay tres mapas, cuatro clases y dos modos más. <button class="enlace" onclick={() => (j.ofrece = true)}>Ver el juego completo</button></p>{/if}
			<div class="botones"><button class="gordo" onclick={() => j.otra()}>{j.enLinea ? 'Volver a la sala' : f.dia ? 'La misma otra vez' : 'Otra noche'}</button><button class="flaco" onclick={() => (j.taller = true)}>Taller</button><button class="flaco" onclick={() => j.salir()}>Menú</button>{#if j.sitio}<a class="casa" href={CASA}>Más juegos</a>{/if}</div>
		</div>
	</div>
{/if}

<style>
	.fin { position: absolute; inset: 0; display: grid; grid-template-columns: minmax(0, 1fr); place-items: safe center; padding: 16px; overflow: auto; background: linear-gradient(#0d071940, #0d0719d8 60%); animation: ya .5s; } .gana { background: linear-gradient(#ff9d3c10, #2b1238c0 70%); } @keyframes ya { from { opacity: 0; } }
	.fin > div { width: min(420px, 100%); display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; text-align: center; } h2 { font-size: clamp(52px, 15vmin, 88px); text-shadow: 0 3px 14px #000; }
	p { text-wrap: balance; } dl { display: grid; gap: 2px; } dl div { display: flex; justify-content: space-between; background: #150c27c8; padding: 9px 14px; } dt { color: var(--humo); } dd { font-weight: 700; font-variant-numeric: tabular-nums; } 	.paga { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 2px 8px; color: var(--flor); font-size: 19px; } .paga span { color: var(--hueso); font-size: 16px; } .botones { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 8px; } .botones .gordo, .casa { grid-column: 1 / 3; } .casa { justify-self: center; display: grid; place-items: center; min-height: 44px; padding: 4px 18px; margin-top: -4px; color: var(--humo); font-weight: 600; } .casa:hover { color: var(--flor); }
	.logros { display: grid; gap: 4px; } .logros p { background: #4b2f86; padding: 8px 14px; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0 10px; text-align: left; line-height: 1.25; animation: salta .5s backwards; } .logros p:nth-child(2) { animation-delay: .15s; } .logros p:nth-child(n + 3) { animation-delay: .3s; } .logros span { grid-column: 1 / 3; font-size: 15px; color: #dccfee; } .logros small { font-size: 14px; font-weight: 600; color: var(--flor); } @keyframes salta { from { opacity: 0; translate: 0 14px; } }
	.cerca { font-size: 15px; background: #150c27c8; padding: 7px 14px; }
	.cuento .gordo { position: sticky; bottom: max(12px, env(safe-area-inset-bottom)); }
	.cierre { position: absolute; inset: 0; display: flex; flex-direction: column; overflow: auto; background: linear-gradient(#0000 40%, #3a1a4de0 66%); animation: ya 1.2s; } .ventana { flex: 1 1 0; min-height: 150px; pointer-events: none; } .cuento { position: relative; width: min(520px, 100%); margin: 0 auto; padding: 0 18px max(18px, env(safe-area-inset-bottom)); display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; text-align: center; } .cuento h2 { font-size: clamp(42px, 12vmin, 72px); } .firma { color: var(--flor); font-weight: 600; font-size: 15px; }
	.botones { position: sticky; bottom: -16px; padding: 8px 0 16px; margin-bottom: -16px; background: linear-gradient(#0000, #1c1030 14px); }
	.nuevo { color: var(--flor); font-weight: 700; }
	ul { list-style: none; padding: 0; } li { display: flex; justify-content: space-between; padding: 4px 14px; } .yo { color: var(--flor); }
	@media (min-aspect-ratio: 1/1) and (max-height: 470px) { .cierre { flex-direction: row; background: linear-gradient(90deg, #0000 40%, #3a1a4de0 58%); } .cuento { margin: 0; flex: 1 1 0; align-content: center; gap: 7px; padding-top: 8px; } .cuento h2 { font-size: 34px; } .cuento p { font-size: 15px; line-height: 1.25; } .cuento .gordo { min-height: 46px; padding: 6px; } }
	@media (max-height: 470px) { .botones { grid-template-columns: 2fr 1fr 1fr; } .botones:has(.casa) { grid-template-columns: 2fr 1fr 1fr 1fr; } .casa { grid-column: auto; justify-self: stretch; padding: 4px; margin: 0; } .botones .gordo { grid-column: auto; padding: 6px; min-height: 46px; } .fin > div { gap: 6px; } h2 { font-size: 40px; } dl { grid-template-columns: repeat(4, minmax(0, 1fr)); } dl div { display: grid; padding: 4px; } }
</style>
