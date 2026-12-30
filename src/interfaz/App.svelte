<script lang="ts">
	import { onMount } from 'svelte';
	import { miSala, oirAmigos } from '../juego/amigos';
	import { Juego } from '../juego/juego.svelte';
	import Ajustes from './Ajustes.svelte';
	import Fin from './Fin.svelte';
	import Mando from './Mando.svelte';
	import Menu from './Menu.svelte';
	import Sala from './Sala.svelte';
	import Taller from './Taller.svelte';
	import Completo from './Completo.svelte';
	import nini from './nini.webp';
	const j = new Juego();
	let lienzo: HTMLCanvasElement, campo = $state<HTMLElement>(), w = $state(innerWidth), h = $state(innerHeight), sale = $state<'' | 'menu' | 'casa'>('');
	onMount(() => { (window as unknown as { zadkira: Juego }).zadkira = j; return j.montar(lienzo); });
	import { aumento } from '../juego/comodo';
	import { hablar, t } from '../idioma/idioma';
	const habla = $derived(hablar(j.ajustes.idioma));
	const z = $derived(aumento(j.ajustes.letra, w, h)), capa = $derived(z > 1 ? `width:${w / z}px;height:${h / z}px;transform:scale(${z})` : '');
	const jugando = $derived(j.pantalla === 'jugando');
	$effect(() => { if (j.pantalla !== 'pausa') sale = ''; });
	onMount(() => void oirAmigos());
	// Tus amigos de NiniDev20 pueden entrar mientras la sala espera; con la noche empezada ya no.
	$effect(() => { const s = j.sala; miSala(s && !s.publica && s.estado === 'espera' ? { codigo: s.codigo, gente: s.gente.length, caben: 4 } : null); });
</script>

<svelte:window onresize={() => { w = innerWidth; h = innerHeight; }} />
<div class={['todo', { asoma: !!j.muestra, claros: j.ajustes.claros, control: j.aparato === 'control', grande: z > 1 }]}>
	<div class="campo" bind:this={campo}>
		<canvas bind:this={lienzo} aria-label="La plaza, en 3D"></canvas>
		{#key habla}
		{#if j.enLinea && j.red}<p class="red" role="status">{j.red}</p>{/if}
		{#if jugando && campo}<div class="capa" style={capa}><Mando {j} {campo} w={w / z} h={h / z} {z} /></div>{/if}
		{/key}
	</div>
	{#key habla}
	<div class="capa" style={capa}>
	{#if j.falla}<div class="hoja"><div role="alert"><h2>No abrió</h2><p>{j.falla}</p></div></div>
	{:else if j.pantalla === 'menu' && j.listo}<Menu {j} />
	{:else if j.pantalla === 'sala'}<Sala {j} />
	{:else if j.pantalla === 'fin'}<Fin {j} />
	{:else if j.pantalla === 'pausa'}
		<div class="hoja" role="dialog" aria-modal="true" aria-label="Pausa"><div>
			<h2>{j.enLinea ? 'La noche sigue' : 'En pausa'}</h2>
			<button class="gordo" onclick={() => j.seguir()}>Seguir</button>
			{#if sale === 'casa'}<p>{j.enLinea ? 'Tu puesto lo cuidará el juego. ¿Te vas?' : 'Esta noche todavía no se puede guardar. Te llevas lo ganado. ¿Sales?'}</p><div class="dos"><button class="flaco" onclick={() => j.irACasa()}>Sí, salir</button><button class="flaco" onclick={() => (sale = '')}>No, me quedo</button></div>
			{:else if sale}<p>{j.enLinea ? 'Tu puesto lo cuidará el juego. ¿Te vas?' : 'Te llevas lo ganado hasta aquí. ¿Terminas?'}</p><div class="dos"><button class="flaco" onclick={() => (j.enLinea ? j.salir() : j.dormir())}>{j.enLinea ? 'Sí, al menú' : 'Sí, terminar'}</button><button class="flaco" onclick={() => (sale = '')}>No, me quedo</button></div>
			{:else}<div class={{ dos: j.sePuedeGuardar }}>{#if j.sePuedeGuardar}<button class="flaco" onclick={() => j.guardarYSalir()}>Seguirla después</button>{/if}<button class="flaco ancho" onclick={() => (sale = 'menu')}>{j.enLinea ? 'Salir al menú' : 'Terminar por hoy'}</button></div>
				{#if j.sitio}<button class="flaco casa" onclick={() => (j.sePuedeGuardar ? j.irACasa() : (sale = 'casa'))}><img src={nini} width="30" height="30" alt="" /><span>Salir a NiniDev20{#if j.sePuedeGuardar}<small>Tu noche queda guardada</small>{/if}</span></button>{/if}{/if}
			{#if j.hud.mias.length}<p class="mias">Llevas: {j.hud.mias.map((m) => t(m.nombre) + (m.n > 1 ? ` ×${m.n}` : '')).join(', ')}</p>{/if}
			{#if j.guiando}<button class="flaco" onclick={() => { j.saltarGuia(); j.seguir(); }}>Saltar la guía</button>{/if}
			<Ajustes {j} />
		</div></div>
	{/if}
	{#if j.taller}<Taller {j} />{/if}
	{#if j.ofrece}<Completo {j} />{/if}
	</div>
	{/key}
</div>

<style>
	.red { position: absolute; left: 50%; top: 45%; translate: -50% 0; background: var(--noche); padding: 8px 14px; font-weight: 600; z-index: 2; }
	.mias { color: var(--humo); font-size: 15px; } .ancho { width: 100%; } .casa { display: flex; align-items: center; justify-content: center; gap: 10px; line-height: 1.2; } .casa img { border-radius: 50%; flex: none; } .casa small { display: block; font-size: 14px; color: var(--humo); } .dos { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
</style>
