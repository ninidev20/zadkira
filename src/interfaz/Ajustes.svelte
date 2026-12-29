<script lang="ts">
	import type { Juego } from '../juego/juego.svelte';
	import Teclas from './Teclas.svelte';
	let { j }: { j: Juego } = $props();
	const a = $derived(j.ajustes);
	let abre = $state<'' | 'teclas' | 'copia'>(''), copia = $state(''), dice = $state('');
	const abrir = (q: 'teclas' | 'copia') => { abre = abre === q ? '' : q; dice = ''; copia = q === 'copia' && abre ? j.copia() : ''; };
	async function llevar() { copia = j.copia(); try { await navigator.clipboard.writeText(copia); dice = 'Copiado. Pégalo en el otro navegador.'; } catch { dice = 'Cópialo tú: ya está marcado.'; (document.getElementById('copia') as HTMLTextAreaElement | null)?.select(); } }
	function traer() { dice = j.meterCopia(copia) ? 'Listo: ya tienes todo lo de esa copia.' : 'Ese texto no es una copia de Zadkira, o llegó cortado.'; }
</script>

<div class="lista" onchange={() => j.guardar()} oninput={() => j.guardar()}>
	<label><span>Efectos</span><input type="range" min="0" max="1" step="0.05" bind:value={a.sonido} /></label>
	<label><span>Música</span><input type="range" min="0" max="1" step="0.05" bind:value={a.musica} /></label>
	<label><span>Ambiente</span><input type="range" min="0" max="1" step="0.05" bind:value={a.ambiente} /></label>
	{#if j.aparato === 'tactil'}<label><span>Rapidez del dedo</span><input type="range" min="0.4" max="2.2" step="0.05" bind:value={a.dedo} /></label>
	{:else}<label><span>Rapidez del ratón</span><input type="range" min="0.2" max="3" step="0.05" bind:value={a.raton} /></label>{/if}
	<label><span>Idioma</span><select bind:value={a.idioma}><option value="auto">Automático</option><option value="es">Español</option><option value="en">English</option></select></label>
	<label><span>Gráficos</span><select bind:value={a.calidad}><option value="auto">Automáticos</option><option value="alta">Altos</option><option value="media">Medios</option><option value="baja">Sencillos</option><option value="minima">Mínimos</option></select></label>
	<label><span>Gastar menos batería</span><input type="checkbox" bind:checked={a.ahorra} /></label>
	<label><span>Letra grande</span><input type="checkbox" bind:checked={a.letra} /></label>
	<label><span>Amarillo y azul en vez de rojo y verde</span><input type="checkbox" bind:checked={a.claros} /></label>
	<label><span>Jugar con una mano<small>Tú caminas; mirar y pegar van solos</small></span><input type="checkbox" bind:checked={a.unaMano} /></label>
	<label><span>Mirar al revés</span><input type="checkbox" bind:checked={a.invertir} /></label>
	<label><span>La pantalla se mueve y tiembla</span><input type="checkbox" bind:checked={a.temblor} /></label>
	{#if j.aparato === 'tactil'}<label><span>Soy de mano izquierda</span><input type="checkbox" bind:checked={a.zurdo} /></label>{/if}
</div>
<div class="mas">
	{#if j.aparato !== 'tactil'}<button class="flaco" aria-expanded={abre === 'teclas'} onclick={() => abrir('teclas')}>Teclas</button>{/if}
	<button class="flaco" aria-expanded={abre === 'copia'} onclick={() => abrir('copia')}>Copia de lo tuyo</button>
</div>
{#if j.cuenta}<p>Entraste como {j.cuenta.nombre}: lo que ganas también se guarda en tu cuenta.</p>{:else if j.hayCuenta}<p><a {...j.puerta}>Entra a tu cuenta</a> y lo que ganas te sigue a otros aparatos.</p>{/if}
<p><a href="https://ninidev20.dev/privacidad" target="_blank">Contamos cuánta gente juega, sin saber quién eres</a></p>
{#if abre === 'teclas'}<Teclas {j} />
{:else if abre === 'copia'}
	<p>Lo que ganas vive en este navegador. Con este texto te lo llevas a otro.</p>
	<textarea id="copia" rows="3" spellcheck="false" autocapitalize="off" aria-label="Copia de lo tuyo" bind:value={copia}></textarea>
	<div class="mas"><button class="flaco" onclick={llevar}>Copiar la mía</button><button class="flaco" onclick={traer}>Usar esta copia</button></div>
	{#if dice}<p role="status">{dice}</p>{/if}
{/if}

<style>
	.lista { display: grid; grid-template-columns: minmax(0, 1fr);  gap: 4px; }
	label { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr); align-items: center; gap: 12px; min-height: 44px; }
	input[type='range'] { width: 100%; accent-color: var(--flor); height: 32px; }
	input[type='checkbox'] { width: 24px; height: 24px; accent-color: var(--flor); justify-self: end; }
	.mas { display: flex; gap: 8px; } .mas button { flex: 1 1 0; } p { font-size: 15px; } /* Los enlaces miden lo que un dedo sin separar los renglones. */ p a { display: inline-block; padding: 13px 0; margin: -13px 0; } textarea { font: 14px/1.3 ui-monospace, monospace; color: inherit; background: #ffffff14; border: 0; padding: 10px; width: 100%; resize: vertical; user-select: text; }
	small { display: block; font-size: 14px; color: var(--humo); } label:has([type='checkbox']) { grid-template-columns: minmax(0, 1fr) auto; }
	select { font: inherit; color: inherit; background: #ffffff14; border: 0; padding: 10px; min-height: 44px; } option { background: var(--noche2); }
</style>
