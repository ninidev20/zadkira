<script lang="ts">
	// El taller: donde el hierro se vuelve armas, mejoras y modificaciones, y los puntos abren el árbol de tu clase.
	import { onDestroy } from 'svelte';
	import { PRIVADA } from '../juego/ajustes';
	import type { Juego } from '../juego/juego.svelte';
	import { sonar } from '../juego/sonido';
	import { ARMAS, armasDe, costoNivel, costoRama, MAS_POR_NIVEL, MODS, modsDe, NIVEL_ARMA, NOMBRE_RAMA, puestos, RAMAS, ramasDe, type ClaveArma, type ClaveMod, type ClaveRama } from '../nucleo/armas';
	import { GENEROS, LISTA_OFICIOS, type Oficio } from '../nucleo/datos';
	import { abrirRama, comprarArma, comprarMod, nivelClase, NIVEL_CLASE, ponerMod, puntos, reiniciarRamas, subirArma, vestirse } from '../nucleo/progreso';
	import { LISTA_LOGROS, logro, ropero } from '../nucleo/logros';
	import { ESPALDAS, LISTA_ESPALDAS, LISTA_TRAJES, TRAJES, type Ropa } from '../nucleo/ropa';
	import { ventana } from './ventana';
	import Icono from './Icono.svelte';
	import type { Icono as Dibujo } from './iconos';
	let { j }: { j: Juego } = $props();
	let hoja = $state<'armas' | 'clase' | 'ropa'>('armas'), dice = $state(''), rama = $state<ClaveRama | null>(null), cierra: HTMLButtonElement;
	/** El dibujo de cada rama; sin dibujo, sale el arma que lleva. */
	const DE_RAMA: Record<Oficio, (Dibujo | undefined)[]> = { herrera: ['herradura', 'corazon', 'barricada'], electricista: ['corriente', undefined, 'torreta'], curandera: ['corro', 'humo', 'llama'], pescador: ['red', 'ola', 'clavo'], bombera: ['sirena', 'cortina', 'hacha'], cocinero: ['sazon', 'carnada', 'cuchillos'] };
	const p = $derived(j.mio), o = $derived(j.ajustes.oficio);
	/** La que se está viendo: empieza en la que lleva y cambia al tocar otra. */
	let mira = $derived<ClaveArma>(p.lleva[o]);
	const a = $derived(ARMAS[mira]), n = $derived(p.armas[mira] ?? 0), caben = $derived(puestos(n)), pone = $derived(p.puesto[mira] ?? []), libre = $derived(puntos(p, o)), xp = $derived(nivelClase(p.xp[o]));
	const costo = $derived(n ? costoNivel(n) : a.precio);
	function hace(no: string, si = '') { dice = no || si; sonar(no ? 'nope' : 'mejora', 0.6); if (!no) j.vestir(); }
	function clase(k: Oficio) { if (j.sala) j.cambiarOficio(k); else { j.ajustes.oficio = k; j.guardar(); } mira = j.mio.lleva[k]; rama = null; dice = ''; }
	function lleva(k: ClaveArma) { mira = k; dice = ''; if (p.armas[k]) { p.lleva[o] = k; j.vestir(); } sonar('boton', 0.5); }
	const potencia = (nivel: number) => Math.round(100 * (1 + MAS_POR_NIVEL * (nivel - 1)));
	function mejora() { if (!n) hace(comprarArma(p, mira), `${a.nombre}: ya es tuya`); else { const antes = n; hace(subirArma(p, mira), `${a.nombre} · Nivel ${antes + 1} · Daño base ${potencia(antes)}% → ${potencia(antes + 1)}%`); } }
	function mod(k: ClaveMod) { const es = p.mods.includes(k); hace(es ? ponerMod(p, mira, k) : comprarMod(p, k), es ? '' : `${MODS[k].nombre}: ya es tuya. Tócala para ponerla`); if (!es && p.mods.includes(k) && pone.length < caben) hace(ponerMod(p, mira, k), `${MODS[k].nombre}: puesta`); }
	const abierta = (k: ClaveRama) => p.ramas[o].includes(k), sigue = (k: ClaveRama) => !abierta(k) && ramasDe(o).every((x) => RAMAS[x].rama !== RAMAS[k].rama || RAMAS[x].paso >= RAMAS[k].paso || abierta(x));
	function cerrar() { j.taller = false; j.vestir(); }
	function prueba() { j.ajustes.prueba = !j.ajustes.prueba; mira = j.mio.lleva[o]; dice = j.ajustes.prueba ? 'Todo abierto. Lo tuyo de verdad no se toca.' : 'De vuelta a lo tuyo.'; j.vestir(); }
	const hay = $derived(ropero(p.hoja.logros)), puesta = $derived(p.hoja.ropa[o]);
	/** Con qué logro se gana cada prenda. */
	const conCual = (k: string) => { const l = LISTA_LOGROS.map(logro).find((q) => ('traje' in q.da && q.da.traje === k) || ('espalda' in q.da && q.da.espalda === k)); return l ? l.que : ''; };
	function ir(h: typeof hoja) { hoja = h; dice = ''; j.mostrar(h === 'ropa' ? 'ropa' : ''); }
	function poner(q: { traje?: string; espalda?: string }) { const no = vestirse(p, o, q), k = (q.traje || q.espalda) as string; j.mostrar('ropa', { atras: !!q.espalda }); hace(no && k ? `Se gana así: ${conCual(k)}` : no); if (no) j.probar({ ...$state.snapshot(puesta), ...q } as Ropa); }
	onDestroy(() => j.mostrar(''));
	$effect(() => { cierra.focus(); });
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape') cerrar(); }} />
<div class={['taller', { deja: hoja === 'ropa' }]} role="dialog" aria-modal="true" aria-label="Taller">
	<header>
		<h2>Taller</h2>
		<p class="hierro" aria-label="{p.hierro} de hierro"><Icono n="hierro" t={24} /><b>{p.hierro}</b></p>
		<button class="flaco" bind:this={cierra} onclick={cerrar}>Listo</button>
	</header>
	<div class="clases" role="group" aria-label="Clase">{#each LISTA_OFICIOS as k (k)}<button class={{ va: o === k, no: !j.abierto({ oficio: k }) }} aria-pressed={o === k} onclick={() => (j.abierto({ oficio: k }) ? clase(k) : (j.ofrece = true))}>{j.clase(k)}</button>{/each}</div>
	<div class="hojas" role="tablist"><button role="tab" aria-selected={hoja === 'armas'} onclick={() => ir('armas')}>Armas</button><button role="tab" aria-selected={hoja === 'ropa'} onclick={() => ir('ropa')}>Ropa</button><button role="tab" aria-selected={hoja === 'clase'} onclick={() => ir('clase')}>Clase{#if libre > 0}<i>{libre > 99 ? '' : libre}</i>{/if}</button></div>

	{#if hoja === 'ropa'}<div class="ventana" {@attach ventana(j)}></div>{/if}
	<div class="cuerpo">
		{#if hoja === 'ropa'}
			<div class="cuerpos" role="group" aria-label="Cómo se ve">{#each GENEROS as g (g)}<button class={{ va: j.cuerpo() === g }} aria-pressed={j.cuerpo() === g} onclick={() => j.cambiarCuerpo(g)}>{g === 'mujer' ? 'Mujer' : 'Hombre'}</button>{/each}</div>
			<h3>Trajes <small>{hay.trajes.length} de {LISTA_TRAJES.length}</small></h3>
			<div class="prendas" role="group" aria-label="Trajes"><button class={{ va: !puesta.traje }} aria-pressed={!puesta.traje} onclick={() => poner({ traje: '' })}><span class="telas"></span><b>El de siempre</b></button>
				{#each LISTA_TRAJES as k (k)}<button class={{ va: puesta.traje === k, no: !hay.trajes.includes(k) }} aria-pressed={puesta.traje === k} onclick={() => poner({ traje: k })}><span class="telas">{#each TRAJES[k].tela.slice(0, 4) as c, i (i)}<i style:background="#{c.toString(16).padStart(6, '0')}"></i>{/each}</span><b>{TRAJES[k].nombre}</b></button>{/each}</div>
			<h3>En la espalda <small>{hay.espaldas.length} de {LISTA_ESPALDAS.length}</small></h3>
			<div class="prendas" role="group" aria-label="En la espalda"><button class={{ va: !puesta.espalda }} aria-pressed={!puesta.espalda} onclick={() => poner({ espalda: '' })}><b>Nada</b></button>
				{#each LISTA_ESPALDAS as k (k)}<button class={{ va: puesta.espalda === k, no: !hay.espaldas.includes(k) }} aria-pressed={puesta.espalda === k} onclick={() => poner({ espalda: k })}><b>{ESPALDAS[k]}</b></button>{/each}</div>
		{:else if hoja === 'armas'}
			<div class="armas" role="group" aria-label="Armas de tu clase">
				{#each armasDe(o) as k (k)}<button class={{ va: mira === k, no: !p.armas[k] }} aria-pressed={mira === k} onclick={() => lleva(k)}><Icono n={k} t={34} /><b>{ARMAS[k].nombre}</b><small>{p.armas[k] ? (p.lleva[o] === k ? 'La llevas' : `Nivel ${p.armas[k]}`) : `${ARMAS[k].precio} hierro`}</small></button>{/each}
			</div>
			<section>
				<p>{a.que}</p>
				<div class="nivel"><span class="pips" role="img" aria-label="Nivel {n} de {NIVEL_ARMA}">{#each Array(NIVEL_ARMA) as _, i (i)}<i class={{ si: i < n }}></i>{/each}</span>
					{#if n < NIVEL_ARMA}<button class={['gordo', { no: p.hierro < costo }]} onclick={mejora}>{n ? 'Mejorar' : 'Comprar'}<span><Icono n="hierro" t={18} />{costo}</span></button>{:else}<b>Al máximo</b>{/if}</div>
				<div class="cambios">
					<b>{n ? 'Nivel ' + n : 'Al comprar'}{#if n && n < NIVEL_ARMA} → {n + 1}{/if}</b>
					<span>⚔ Daño respecto al nivel 1 · {potencia(n || 1)}%{#if n && n < NIVEL_ARMA} → <strong>{potencia(n + 1)}%</strong>{/if}</span>
					<span>⚙ Espacios para modificaciones · {caben}{#if n && puestos(n + 1) > caben} → <strong>{puestos(n + 1)}</strong>{/if}</span>
					{#if n < NIVEL_ARMA}<span><Icono n="hierro" t={16} /> Hierro · {p.hierro} {p.hierro >= costo ? '→ ' + (p.hierro - costo) : '· Faltan ' + (costo - p.hierro)}</span>{/if}
				</div>
			</section>
			{#if n}
				<h3>Modificaciones <small>{caben ? `${pone.length} de ${caben} puestas` : 'Desde el nivel 2'}</small></h3>
				<div class="mods">{#each modsDe(mira) as k (k)}
					<button class={{ va: pone.includes(k), no: !caben }} aria-pressed={pone.includes(k)} onclick={() => mod(k)}><b>{MODS[k].nombre}</b><span>{MODS[k].que}</span><small>{pone.includes(k) ? 'Puesta' : p.mods.includes(k) ? 'Ponerla' : `${MODS[k].precio} hierro`}</small></button>{/each}</div>
			{/if}
		{:else}
			<section class="sube">
				<p><b>Nivel {xp.nivel}</b>{xp.nivel < NIVEL_CLASE ? ` de ${NIVEL_CLASE}` : ', el más alto'}. {libre > 0 ? `Tienes ${libre} ${libre === 1 ? 'punto' : 'puntos'}.` : 'Cada nivel te da un punto.'}</p>
				{#if xp.falta}<i class="xp"><em style:width="{(xp.va / xp.falta) * 100}%"></em></i>{/if}
			</section>
			<section class="detalle">
				{#if rama}<p><b>{RAMAS[rama].nombre}.</b> {RAMAS[rama].que}</p>{#if !abierta(rama)}<button class={['gordo', { no: !sigue(rama) || libre < costoRama(rama) }]} onclick={() => hace(abrirRama(p, rama!), `${RAMAS[rama!].nombre}: abierta`)}>Abrir</button>{/if}
				{:else}<p>Toca una para ver qué hace.</p>{/if}
			</section>
			<div class="arbol">{#each NOMBRE_RAMA[o] as nombre, i (nombre)}
				<div><h3><Icono n={DE_RAMA[o][i] ?? p.lleva[o]} t={18} />{nombre}</h3>
					{#each ramasDe(o).filter((k) => RAMAS[k].rama === i) as k (k)}<button class={{ va: abierta(k), sigue: sigue(k), elegida: rama === k }} aria-pressed={abierta(k)} onclick={() => { if (rama === k && !abierta(k)) hace(abrirRama(p, k), `${RAMAS[k].nombre}: abierta`); else { rama = k; dice = ''; } }}>{RAMAS[k].nombre}{#if !abierta(k)}<small>{costoRama(k)} {costoRama(k) === 1 ? 'punto' : 'puntos'}</small>{/if}</button>{/each}</div>{/each}
			</div>
			{#if p.ramas[o].length}<button class="flaco" onclick={() => { reiniciarRamas(p, o); hace('', 'Puntos devueltos'); }}>Devolver los puntos</button>{/if}
		{/if}
		{#if PRIVADA}<label class="prueba"><input type="checkbox" checked={j.ajustes.prueba} onchange={prueba} />Abrir todo para probar</label>{/if}
	</div>
	<p class="dice" role="status">{dice}</p>
</div>

<style>
	.cuerpos { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; } .cuerpos button { min-height: 46px; font-weight: 700; background: #ffffff14; color: var(--humo); } .cuerpos .va { background: var(--violeta); color: #1d0b38; }
	.taller { position: absolute; inset: 0; z-index: 5; background: var(--noche); display: flex; flex-direction: column; gap: 8px; padding: max(10px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right)) max(10px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left)); }
	.taller > * { width: min(720px, 100%); margin: 0 auto; flex: none; }
	header { display: flex; align-items: center; gap: 12px; } h2 { flex: 1; } .hierro { display: flex; align-items: center; gap: 6px; color: var(--flor); } .hierro b { font-size: 22px; font-variant-numeric: tabular-nums; }
	.hojas, .clases { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 4px; } .clases button { min-height: 44px; font-weight: 700; font-size: clamp(13px, 4.2vw, 17px); background: #ffffff10; color: var(--humo); padding: 4px 2px; } .clases .va { background: var(--violeta); color: #1d0b38; }
	.hojas { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0; border-bottom: 2px solid #ffffff20; } .hojas button { min-height: 44px; font-weight: 700; font-size: 18px; color: var(--humo); margin-bottom: -2px; border-bottom: 3px solid transparent; } .hojas [aria-selected='true'] { color: var(--hueso); border-color: var(--flor); } .hojas i { font-style: normal; font-size: 14px; background: var(--flor); color: #2a1006; padding: 1px 6px; margin-left: 6px; }
	.deja { background: none; overflow: hidden; } .taller > .ventana { position: relative; z-index: -1; flex: 1 1 0; min-height: 130px; width: 100%; box-shadow: 0 0 0 200vmax var(--noche); }
	.prendas { display: grid; grid-template-columns: repeat(auto-fill, minmax(100px, 1fr)); gap: 5px; } .prendas button { display: grid; gap: 4px; align-content: center; min-height: 50px; padding: 5px 6px; background: #ffffff10; font-size: 15px; line-height: 1.1; } .prendas .no { color: var(--humo); } .prendas .no .telas { opacity: .45; } .prendas .va { box-shadow: inset 0 0 0 3px var(--flor); background: #ffffff1c; } .telas { display: flex; height: 12px; } .telas i { flex: 1; }
	.taller > .cuerpo { flex: 1; min-height: 0; overflow: auto; display: flex; flex-direction: column; gap: 10px; }
	.armas { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; } .armas button { display: grid; justify-items: center; gap: 2px; padding: 9px 2px; background: #ffffff10; min-width: 0; } .armas .no { color: var(--humo); } .armas .va { box-shadow: inset 0 0 0 3px var(--flor); background: #ffffff1c; } small { font-size: 14px; color: var(--flor); font-weight: 600; }
	.cuerpo > * { flex: none; } .detalle { grid-template-columns: minmax(0, 1fr) auto; align-items: center; min-height: 82px; }
	section { background: #ffffff0d; padding: 11px 12px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 9px; } .que { color: var(--humo); }
	.cambios { display: grid; gap: 5px; margin-top: 10px; font-size: .95rem; }
	.cambios strong { color: var(--flor); }
	.nivel { display: flex; align-items: center; justify-content: space-between; gap: 10px; } .pips { display: flex; gap: 4px; } .pips i { width: 18px; height: 12px; background: #ffffff22; } .pips .si { background: var(--flor); }
	.gordo { min-height: 46px; padding: 6px 14px; display: flex; align-items: center; justify-content: center; gap: 10px; font-size: 18px; } .gordo span { display: flex; align-items: center; gap: 3px; } .gordo.no { background: #6b5a86; color: #dcd0ee; box-shadow: 0 5px 0 #3b2d58; }
	h3 { font-size: 18px; font-weight: 700; display: flex; align-items: center; gap: 6px; } h3 small { color: var(--humo); }
	.mods { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr)); gap: 6px; } .mods button { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2px 10px; padding: 9px 12px; background: #ffffff10; text-align: left; line-height: 1.2; align-content: start; } .mods span { grid-row: 2; grid-column: 1 / 3; font-size: 15px; color: #dccfee; } .mods small { white-space: nowrap; } .mods .va { background: #4b2f86; box-shadow: inset 0 0 0 2px var(--violeta); } .mods .no { opacity: .72; }
	.xp { display: block; height: 10px; background: #0007; } .xp em { display: block; height: 100%; background: var(--violeta); }
	.arbol { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; } .arbol > div { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; align-content: start; } .arbol h3 { font-size: 16px; min-height: 24px; justify-content: center; } .arbol button { position: relative; min-height: 62px; padding: 4px; background: #ffffff0d; color: var(--humo); font-weight: 600; line-height: 1.1; font-size: 15px; } .arbol button small { display: block; font-size: 13px; color: inherit; } .arbol button + button::before { content: ''; position: absolute; left: calc(50% - 2px); top: -12px; width: 4px; height: 12px; background: #ffffff22; }
	.arbol .sigue { background: #ffffff1c; color: var(--hueso); } .arbol .sigue small { color: var(--flor); } .arbol .va { background: var(--violeta); color: #1d0b38; } .arbol .va + .va::before { background: var(--violeta); } .arbol .elegida { box-shadow: inset 0 0 0 3px var(--flor); }
	.prueba { display: flex; align-items: center; gap: 8px; min-height: 44px; color: var(--humo); font-size: 15px; } .prueba input { width: 20px; height: 20px; accent-color: var(--violeta); }
	.dice { min-height: 22px; text-align: center; font-weight: 600; color: var(--flor); }
	.deja > .cuerpo { flex: 1.25 1 0; }
	@media (min-aspect-ratio: 1/1) { .deja { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 5fr); grid-template-rows: auto auto auto minmax(0, 1fr) auto; column-gap: 16px; } .deja > * { grid-column: 2; width: 100%; } .deja > .ventana { grid-column: 1; grid-row: 1 / 6; margin: calc(-1 * max(10px, env(safe-area-inset-top))) 0 calc(-1 * max(10px, env(safe-area-inset-bottom))) calc(-1 * max(12px, env(safe-area-inset-left))); width: auto; } }
	@media (min-aspect-ratio: 1/1) and (max-width: 1250px) { .deja > .clases { grid-template-columns: repeat(3, minmax(0, 1fr)); } .deja > .clases button { min-height: 40px; font-size: 14px; } }
	@media (max-width: 560px) { .clases { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
	@media (max-height: 470px) { .taller { gap: 4px; } h2 { font-size: 28px; } header .flaco { min-height: 40px; padding: 6px 14px; } .dice { min-height: 18px; font-size: 14px; } }
</style>
