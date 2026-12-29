<script lang="ts">
	// Lo que se ve mientras juegas: tu vida, el farol, los clavos, los botones y las mejoras.
	import { onMount } from 'svelte';
	import { acomodar, ESTRECHO, ORILLA, type Sitio } from '../juego/acomodo';
	import { Dedos, RADIO, type Boton, type Palanca } from '../juego/dedos';
	import type { Juego } from '../juego/juego.svelte';
	import { OFICIOS } from '../nucleo/datos';
	import Icono from './Icono.svelte';
	import { PODERES, type Icono as Dibujo } from './iconos';
	import { ARMAS } from '../nucleo/armas';
	import { NOMBRES_SENAS } from '../red/cable';
	let { j, campo, w, h, z }: { j: Juego; campo: HTMLElement; w: number; h: number; z: number } = $props();
	let palanca = $state.raw<Palanca | null>(null), orilla = $state.raw(ORILLA), sonda: HTMLElement;
	const u = $derived(j.hud), dedos = $derived(j.aparato === 'tactil'), s = $derived(acomodar(w, h, dedos, orilla, j.ajustes.zurdo)), her = $derived(!u.tiro), of = $derived(OFICIOS[j.ajustes.oficio]);
	const en = (q: Sitio) => `left:${q.x}px;top:${q.y}px;width:${q.w}px;height:${q.h}px`;
	const deObra = (n: number) => u.obras[n]?.clase ?? 'obras', cuenta = (o: (typeof u.obras)[number]) => (o.clase === 'recoger' ? (o.precio ? `+${o.precio} clavos` : 'y mover') : o.hay >= o.tope ? `Ya van ${o.tope}` : `${o.precio} clavos`);
	const iconos = $derived<[Dibujo, Dibujo, Dibujo]>([u.arma, ...PODERES[j.ajustes.oficio]]);
	const eligiendo = $derived(u.ofrece.length > 0), sobra = $derived(u.fase === 'prepara' && !eligiendo);
	const teclas = $derived(j.aparato === 'control' ? ['RT', 'LT', 'RB', 'A'] : ['Clic', j.nombreTecla('segundo'), j.nombreTecla('habilidad'), j.nombreTecla('esquiva')]);
	const M = $derived(u.marcha), llevas = $derived(!!M?.llevas), carga = $derived(!!M && (M.puedes || llevas)), R = $derived(carga || u.obra || u.tumbado ? null : u.juego), Q = $derived(j.aparato === 'control' ? 'LB' : j.nombreTecla('cargar'));
	const mmss = (n: number) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
	const poderes = $derived<[Dibujo, string, number, number, string][]>([...(llevas ? [['llama', 'Alzar el farol', u.marcha!.alza, 0, teclas[0]]] : [[iconos[1], of.segundo, u.e2, 0, teclas[1]], [iconos[2], of.habilidad, u.e3, 0, teclas[2]]]), ...(carga ? [[llevas ? 'abajo' : 'llama', llevas ? 'Devolver el farol' : 'Cargar el farol', 0, 0, Q]] : []), ['esquive', 'Esquivar', u.cargas ? 0 : 1, u.cargas, teclas[3]]] as [Dibujo, string, number, number, string][]);
	function toca(b: Boton) {
		if (b === 'pausa') j.pausar(); else if (b === 'listo') j.sonarCampana(); else if (b === 'obras') j.obrar(u.obra || 1); else if (b === 'voltear') j.voltear(); else if (b === 'cargar') j.cargar(); else if (b === 'senas') j.abrirSenas(); else if (b.startsWith('sena')) j.hacerSena(+b.slice(4) - 1); else if (b.startsWith('obra')) j.obrar(+b.slice(4)); else if (b.startsWith('carta')) j.escoger(+b.slice(5) - 1); else j.controles.tocar(b === 'esquivar' ? 'esquiva' : 'recarga');
	}
	onMount(() => {
		const c = getComputedStyle(sonda), n = (v: string) => parseFloat(v) || 0;
		orilla = { arriba: Math.max(ORILLA.arriba, n(c.paddingTop) + 4), abajo: Math.max(ORILLA.abajo, n(c.paddingBottom) + 4), izq: Math.max(ORILLA.izq, n(c.paddingLeft) + 4), der: Math.max(ORILLA.der, n(c.paddingRight) + 4) };
		const d = new Dedos(campo, j.controles, { toca, palanca: (p) => (palanca = p), zurdo: () => j.ajustes.zurdo, unaMano: () => j.ajustes.unaMano }); return () => d.cerrar();
	});
	const DICE = { aguarda: '', espera: 'Te espera', miedo: 'Tiene miedo', anda: '', prende: '', sitio: 'Falta el jefe' };
	const titulo = $derived(M ? (u.oleada > 7 ? 'De vuelta' : `Altar ${u.oleada} de 7`) : `Campanada ${u.oleada}${u.de ? ` de ${u.de}` : ''}`);
	const va = $derived(u.fase === 'prepara' ? (u.sinPrisa ? 'Sin prisa' : `${M ? 'Sale' : 'Suena'} en ${mmss(u.reloj)}`) : u.fase !== 'pelea' ? '' : M ? DICE[M.paso] || (M.paso === 'prende' ? `Prende ${Math.round(M.prende * 100)} %` : `Faltan ${M.falta} m`) : u.jefe ? u.jefe.nombre : `Quedan ${u.quedan}`);
</script>

<div class="sonda" bind:this={sonda}></div>
<div class="dolor" style:opacity={Math.max(j.dolor, u.vida / u.vidaMax < 0.3 && u.tumbado === 0 ? 0.5 : 0)}></div>

<!-- La cruz, y por dónde te llegan los que no ves -->
{#if u.tumbado === 0 && !u.obra}
	<div class={['cruz', { sobre: u.mira, her }]}></div>
{/if}
{#each u.peligros as a, i (i)}<div class="peligro" style:rotate="{a}rad"></div>{/each}
{#each u.puertas as p (p.nombre)}<div class="hacia" style:rotate="{p.ang}rad" style:--r="{Math.min(w, h) * 0.27}px"><i></i></div>{/each}
{#each u.llaman as a, i (i)}<div class="hacia llama" style:rotate="{a}rad" style:--r="{Math.min(w, h) * 0.27}px"><i></i></div>{/each}
{#if M?.hacia && u.tumbado === 0}<div class="hacia {M.hacia.que}" style:rotate="{M.hacia.ang}rad" style:--r="{Math.min(w, h) * 0.27}px"><i></i></div>{/if}

<div class={['barra vida', { mal: u.vida / u.vidaMax < 0.3 }]} style={en(s.vida)}><Icono n="corazon" t={24} /><div><b>{u.vida}</b><i><em style:width="{(u.vida / u.vidaMax) * 100}%"></em></i></div>{#if u.velas && !u.gente.length}<Icono n="vela" t={22} />{/if}</div>
<div class={['barra farol', { mal: u.farol < 0.3, sopla: u.soplan }]} style={en(s.farol)}><Icono n="llama" t={24} /><div><b>Farol {Math.round(u.farol * 100)} %</b><i><em style:width="{u.farol * 100}%"></em></i></div></div>
{#if dedos}<button class="pausa" data-b="pausa" aria-label="Pausa" style={en(s.pausa)}><Icono n="pausa" t={22} /></button>{/if}
<div class="clavos" style={en(dedos ? s.clavos : { ...s.clavos, x: s.vida.x })} aria-label="Clavos"><Icono n="clavo" t={20} />{u.clavos}</div>
<div class={['oleada', { apura: M?.paso === 'miedo' }]} style={en(s.oleada)}><b>{titulo}</b><span>{va}</span>{#if M?.paso === 'prende'}<i style:width="{M.prende * 100}%"></i>{/if}</div>

{#if u.jefe}<div class={['jefe', { cansado: u.jefe.rendido }]} style={en(s.jefe)}><b>{u.jefe.nombre}</b><i><em style:width="{u.jefe.vida * 100}%"></em></i></div>{/if}
{#if !eligiendo && !u.jefe && u.consejo}<p class="aviso" style="left:{s.aviso.x}px;top:{s.aviso.y}px;width:{s.aviso.w}px">{#key u.paso}<span class={{ paso: u.paso >= 0 }}>{u.consejo}</span>{/key}{#if u.paso >= 0}<i class="pasos" style:--k={u.paso / u.pasos}></i>{/if}</p>{/if}
{#if sobra && !u.listo}
	{#if dedos}<button class="gordo listo" data-b="listo" style={en(s.listo)}><Icono n="campana" t={22} />{M ? 'Que salga ya' : 'Que suene ya'}</button>
	{:else}<p class="listo tecla" style={en(s.listo)}><kbd>{j.aparato === 'control' ? 'Select' : j.nombreTecla('listo')}</kbd> para que {M ? 'salga' : 'suene la campana'} ya</p>{/if}
{/if}

{#if eligiendo}
	<div class={['cartas', { dedos }]} style={en(s.cartas)}>
		{#each u.ofrece as c, i (c.k)}
			<button data-b="carta{i + 1}" onclick={() => j.escoger(i)} style:animation-delay="{1.1 + i * 0.09}s">
				{#if !dedos}<kbd>{j.aparato === 'control' ? ['←', '↑', '→'][i] : i + 1}</kbd>{/if}<b>{c.nombre}</b><span>{c.que}</span>{#if c.tiene}<small>Tienes {c.tiene} de {c.max}</small>{/if}
			</button>
		{/each}
	</div>
{/if}

<!-- Las obras: en el teclado siempre a la vista; con dedos, al tocar el martillo -->
{#if (!dedos || u.obra) && !llevas && u.tumbado === 0 && !(eligiendo && !dedos)}
	{#each u.obras as o, i (o.nombre)}
		<button class={['obra', { va: u.obra === i + 1, no: o.no, flaca: s.obra1.w < 116 }]} data-b="obra{i + 1}" style={en(s[`obra${(i + 1) as 1 | 2 | 3 | 4 | 5}`])} onclick={() => j.obrar(i + 1)}>
			<Icono n={o.clase} t={s.obra1.h < 50 ? 16 : s.obra1.w < 116 ? 20 : 26} /><span><b>{o.nombre}</b><small>{cuenta(o)}</small></span>{#if o.tope}<em class={['van', { lleno: o.hay >= o.tope }]}>{o.hay}/{o.tope}</em>{/if}{#if !dedos}<kbd>{i + 1}</kbd>{/if}
		</button>
	{/each}
	{#if u.obra}<p class="noobra" style:top="{dedos ? s.obra1.y - 24 : h * 0.5 + 40}px">{u.noObra || (u.obra === 5 ? `Recogerla te devuelve ${u.obras[4].precio} clavos` : dedos ? '' : j.aparato === 'control' ? 'Gatillo derecho la pone, LB la voltea, X recoge' : `Clic la pone. ${j.nombreTecla('voltear')} la voltea. Clic derecho, soltarla`)}</p>{/if}
{/if}

{#if j.enLinea && (!eligiendo || dedos)}
	{#if dedos}<button class={['mano senas', { va: j.senando }]} data-b="senas" aria-label="Señas" aria-expanded={j.senando} style={en(s.senas)}><Icono n="sena" t={26} /></button>{/if}
	{#if j.senando}{#if dedos}{#each NOMBRES_SENAS as t, i (t)}<button class="dice" data-b="sena{i + 1}" style={en(s[`sena${(i + 1) as 1 | 2 | 3 | 4}`])}>{t}</button>{/each}
		{:else}<div class="diles" style:top="{h * 0.5 + 60}px">{#each NOMBRES_SENAS as t, i (t)}<span><kbd>{j.aparato === 'control' ? ['←', '↑', '→', '↓'][i] : i + 1}</kbd> {t}</span>{/each}</div>{/if}{/if}
{/if}
{#if dedos}
	{#if u.tumbado === 0}
		<button class={['mano atacar', { alza: llevas }]} data-b="atacar" aria-label={llevas ? 'Alzar el farol' : u.obra === 5 ? 'Recoger' : u.obra ? 'Poner' : ARMAS[u.arma].nombre} style="{en(s.atacar)};--k:{llevas ? M!.alza : 0}"><Icono n={llevas ? 'llama' : u.obra ? deObra(u.obra - 1) : iconos[0]} t={44} /></button>
		{#if u.obra}<button class="mano" data-b="voltear" aria-label="Voltear" style={en(s.voltear)}><Icono n="voltear" t={26} /></button>{/if}
		{#if carga && !u.obra}<button class="mano cargar" data-b="cargar" aria-label={llevas ? 'Devolver el farol' : 'Cargar el farol'} style={en(s.voltear)}><Icono n={llevas ? 'abajo' : 'llama'} t={28} /></button>{/if}
		{#if R}<button class={['mano juego', { ya: !R.falta && R.alcanza }]} data-b="cargar" aria-label="Prender {R.nombre}" style="{en(s.voltear)};--k:{R.k}"><Icono n="boleto" t={28} /><small>{R.falta || R.precio}</small></button>{/if}
		{#if !llevas}<button class="mano" data-b="segundo" aria-label={of.segundo} style="{en(s.segundo)};--k:{u.e2}"><Icono n={iconos[1]} t={30} /></button>
		<button class={['mano habil', { ya: u.e3 <= 0 }]} data-b="habilidad" aria-label={of.habilidad} style="{en(s.habilidad)};--k:{u.e3}"><Icono n={iconos[2]} t={34} /></button>{/if}
		<button class={['mano', { no: !u.cargas }]} data-b="esquivar" aria-label="Esquivar" style={en(s.esquivar)}><Icono n="esquive" t={30} /><small>{u.cargas}</small></button>
		{#if !her && !llevas}<button class="mano" data-b="recargar" aria-label="Recargar" style="{en(s.recargar)};--k:{u.recarga ? 1 - u.recarga : 0}"><small class="balas">{u.balas}</small></button>{/if}
		{#if !llevas}<button class={['mano obras', { va: u.obra > 0 }]} data-b="obras" aria-label="Obras" style={en(s.obras)}><Icono n="obras" t={28} /></button>{/if}
	{/if}
	{#if palanca}<div class="palanca" style="left:{palanca.x / z}px;top:{palanca.y / z}px;--r:{RADIO / z}px"><i style="translate:{palanca.dx / z}px {palanca.dy / z}px"></i></div>
	{:else}<div class="palanca quieta" style="left:{s.palanca.x + s.palanca.w / 2}px;top:{s.palanca.y + s.palanca.h / 2}px;--r:{s.palanca.w / 2}px"><i></i></div>{/if}
{:else if !eligiendo}
	<div class={['habiles', { sube: w < ESTRECHO }]}>
		{#if !her && !llevas}<div class={['municion', { poco: u.balas <= u.cargador * 0.25 }]}><b>{u.recarga ? '···' : u.balas}</b><small>de {u.cargador}</small></div>{/if}
		{#each poderes as [n, t, k, c, q], i (t)}
			<div class={['habil', { ya: !k }]} style:--k={k} title={t as string}><Icono n={n as Dibujo} t={30} /><kbd>{q}{#if !i && !llevas && j.aparato === 'teclado'}<svg viewBox="0 0 10 14" aria-hidden="true"><path d="M5.5 1.2V6h3.3V4.5C8.8 2.7 7.4 1.3 5.5 1.2z" /><path class="cuerpo" d="M5 .7C2.700 .7 1 2.400 1 4.700v4.600c0 2.300 1.700 4 4 4s4-1.700 4-4V4.700C9 2.400 7.300 .7 5 .7zM1 6h8M5 .7V6" /></svg>{/if}</kbd>{#if c}<small>{c}</small>{/if}</div>
		{/each}
	</div>
{/if}

{#if R && !dedos && !eligiendo}<p class={['prende', { no: R.falta || !R.alcanza }]} style:top="{h * 0.5 + 44}px"><b>{R.nombre}</b>{#if R.va}<span>¡Prendido!</span>{:else if R.falta}<span>Vuelve en {R.falta}</span>{:else}<span><kbd>{Q}</kbd> Prender por {R.precio} clavos</span>{/if}</p>{/if}
{#if u.gente.length && !(dedos && j.senando)}<ul class="gente" style="left:{s.vida.x}px;top:{s.clavos.y + s.clavos.h + (h > w && dedos ? 124 : 8)}px">{#each u.gente as g, i (i)}<li class={[g.oficio, { caido: g.caido, bot: g.bot && j.enLinea }]}><b>{g.nombre}</b>{#if g.sena}<q>{g.sena}</q>{/if}<i><em style:width="{g.caido ? 0 : g.vida * 100}%"></em></i></li>{/each}{#if j.enLinea && !dedos}<li class="pista"><kbd>{j.aparato === 'control' ? 'R3' : j.nombreTecla('senas')}</kbd> Señas</li>{/if}</ul>{/if}
{#if u.tumbado !== 0}<div class="tumbado"><b>{u.tumbado < 0 ? M ? 'Vuelves en el próximo altar' : 'Vuelves con la próxima campanada' : u.gente.length ? 'Aguanta' : 'Prendiendo la vela'}</b>{#if u.tumbado > 0}<i><em style:width="{Math.max(0, u.tumbado) * 100}%"></em></i>{/if}</div>{/if}
{#key j.letrero.n}{#if j.letrero.t}<div class={['letrero', { tapa: (dedos && u.obra) || j.senando }]} style:top="{dedos ? s.listo.y + s.listo.h + 10 : h * 0.31}px"><b>{j.letrero.t}</b><span>{j.letrero.s}</span></div>{/if}{/key}

<style>
	.sonda { position: absolute; visibility: hidden; padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left); }
	div, p, ul { pointer-events: none; } button { pointer-events: auto; position: absolute; touch-action: none; }
	kbd { font: 700 13px/1 var(--letra); background: var(--hueso); color: var(--noche); padding: 3px 5px; }
	.dolor { position: absolute; inset: 0; background: radial-gradient(ellipse at center, transparent 52%, #d5123fb0 118%); }
	.cruz { position: absolute; left: 50%; top: 50%; width: 22px; height: 22px; translate: -50% -50%; background: linear-gradient(#fff, #fff) 50% 0/2px 7px, linear-gradient(#fff, #fff) 50% 100%/2px 7px, linear-gradient(#fff, #fff) 0 50%/7px 2px, linear-gradient(#fff, #fff) 100% 50%/7px 2px; background-repeat: no-repeat; filter: drop-shadow(0 0 1px #000); opacity: .85; }
	.cruz.her { width: 8px; height: 8px; background: #fff; rotate: 45deg; opacity: .7; } .cruz.sobre { filter: drop-shadow(0 0 1px #000) sepia(1) saturate(9) hue-rotate(-30deg); opacity: 1; }
	.peligro { position: absolute; left: 50%; top: 50%; width: 0; height: 0; } .peligro::before { content: ''; position: absolute; left: -34px; top: -112px; width: 68px; height: 12px; background: var(--rojo); clip-path: polygon(0 100%, 12% 30%, 50% 0, 88% 30%, 100% 100%, 50% 55%); opacity: .75; }
	.hacia { position: absolute; left: 50%; top: 50%; width: 0; height: 0; } .hacia i { position: absolute; left: -13px; top: calc(var(--r) * -1); width: 26px; height: 18px; background: #ff6b80; clip-path: polygon(50% 0, 100% 100%, 50% 68%, 0 100%); animation: late 1s infinite alternate; } @keyframes late { to { translate: 0 -7px; } }
	.hacia.altar i { background: var(--flor); } .hacia.farol i { background: var(--violeta); width: 32px; left: -16px; }
	.oleada i { position: absolute; left: 0; bottom: 0; height: 4px; background: var(--violeta); } .oleada.apura { animation: aviso .5s infinite alternate; }
	.atacar.alza { background: conic-gradient(#000a calc(var(--k, 0) * 360deg), transparent 0), #7a35ffb8; box-shadow: inset 0 0 0 3px var(--violeta); } .cargar { background: #7a35ffd0; box-shadow: inset 0 0 0 2px var(--hueso); animation: late .8s infinite alternate; }
	.barra { position: absolute; display: flex; gap: 7px; align-items: center; padding: 3px 8px; background: #150c27b8; } .barra div { flex: 1; min-width: 0; } .barra b { display: block; font-size: 14px; line-height: 16px; white-space: nowrap; font-variant-numeric: tabular-nums; }
	.barra i, .jefe i, .gente i, .tumbado i { display: block; height: 8px; background: #000a; } em { display: block; height: 100%; background: var(--rojo); transition: width .15s; }
	.vida { color: #ff8a8a; } .vida b, .farol b { color: var(--hueso); } .farol { color: var(--violeta); } .farol em { background: linear-gradient(90deg, #7a35ff, #d6a6ff); }
	.barra.mal { animation: aviso .5s infinite alternate; } .farol.sopla { animation: tiembla .09s infinite alternate; background: #5a1d7ad0; } @keyframes aviso { to { background: #8d1238d0; } } @keyframes tiembla { from { translate: -2px 0; } to { translate: 2px 1px; } }
	.pausa { display: grid; place-items: center; background: #150c27b8; }
	.clavos { position: absolute; display: flex; gap: 5px; align-items: center; padding: 0 8px; background: #150c27b8; font-weight: 700; font-size: 20px; color: var(--flor); font-variant-numeric: tabular-nums; }
	.oleada { position: absolute; text-align: center; background: #150c27b8; display: grid; align-content: center; line-height: 1.15; } .oleada b { font-size: 14px; white-space: nowrap; } .oleada span { font-size: 15px; color: var(--flor); font-weight: 600; font-variant-numeric: tabular-nums; }
	.jefe { position: absolute; background: #150c27c8; padding: 3px 8px; } .jefe b { font-size: 14px; line-height: 16px; display: block; } .jefe i { height: 11px; } .jefe em { background: linear-gradient(90deg, #c4261d, #ff8b3d); } .jefe.cansado em { background: var(--flor); animation: late 0s; }
	.aviso { position: absolute; display: grid; place-items: center; padding: 7px 12px; text-align: center; font-weight: 600; font-size: 16px; line-height: 1.2; background: #150c27b8; text-wrap: balance; }
	.pasos { position: absolute; left: 0; bottom: 0; height: 4px; width: calc(var(--k) * 100%); background: var(--flor); transition: width .4s; } .paso { animation: llega .45s cubic-bezier(.2, 1.4, .5, 1); } @keyframes llega { from { opacity: 0; translate: 0 8px; } }
	.listo { position: absolute; display: flex; align-items: center; justify-content: center; gap: 8px; } .gordo.listo { min-height: 0; padding: 0 10px; font-size: 17px; } .tecla { font-size: 15px; gap: 6px; text-shadow: 0 1px 4px #000; white-space: nowrap; }
	.cartas { position: absolute; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
	.cartas button { position: relative; background: var(--hueso); color: #241338; padding: 12px; display: grid; gap: 4px; align-content: center; justify-items: start; text-align: left; line-height: 1.15; min-width: 0; animation: entra .35s backwards cubic-bezier(.2, 1.4, .5, 1); } .cartas button:hover { background: #fff; } @keyframes entra { from { opacity: 0; translate: 0 26px; } }
	.cartas b { font-size: 19px; } .cartas span { font-size: 15px; } .cartas small { font-size: 13px; color: #6c3fb8; font-weight: 600; } .cartas kbd { position: absolute; right: 8px; top: 8px; background: #241338; color: var(--hueso); }
	.cartas.dedos b { font-size: 15px; } .cartas.dedos span { font-size: 13px; } .cartas.dedos small { display: none; } .cartas.dedos button { padding: 5px 9px; gap: 1px; }
	@media (max-aspect-ratio: 1/1) { .cartas { grid-template-columns: minmax(0, 1fr); grid-auto-rows: 1fr; } }
	.obra { display: flex; align-items: center; justify-content: center; gap: 7px; padding: 4px 6px; background: #150c27b8; text-align: left; line-height: 1.1; } .obra b { display: block; font-size: 15px; } .obra small { font-size: 13px; color: var(--flor); white-space: nowrap; } .obra.flaca { flex-direction: column; gap: 0; padding: 2px; text-align: center; line-height: 1.05; } .flaca b, .flaca small { font-size: 13px; } .obra.no { opacity: .5; } .obra.va { background: #4b2f86; opacity: 1; box-shadow: inset 0 0 0 2px var(--violeta); }
	.obra .van { position: absolute; right: 3px; top: 2px; width: auto; height: auto; background: none; font: 700 12px/1 var(--letra); color: var(--hueso); opacity: .85; } .van.lleno { color: var(--flor); opacity: 1; }
	.noobra { position: absolute; left: 0; right: 0; text-align: center; font-weight: 600; text-shadow: 0 1px 4px #000, 0 0 2px #000; }
	.mano { border-radius: 50%; display: grid; place-items: center; background: conic-gradient(#000a calc(var(--k, 0) * 360deg), transparent 0), #2a1a4bb8; box-shadow: inset 0 0 0 2px #ffffff3a; } .mano:active { background-color: #5b3a9c; } .atacar { background: #c4561bb0; box-shadow: inset 0 0 0 3px #ffb87a90; } .habil.ya { box-shadow: inset 0 0 0 3px var(--violeta); } .mano.no { opacity: .45; } .mano.va { background: #7a4fd0; }
	.mano small { position: absolute; right: 2px; bottom: 0; font-weight: 700; font-size: 14px; background: var(--noche); padding: 0 5px; } .mano small.balas { position: static; font-size: 19px; background: none; }
	.palanca { position: absolute; width: calc(var(--r) * 2); height: calc(var(--r) * 2); margin: calc(var(--r) * -1); border-radius: 50%; background: #ffffff14; box-shadow: inset 0 0 0 2px #ffffff40; } .palanca i { position: absolute; left: 50%; top: 50%; width: 46px; height: 46px; margin: -23px; border-radius: 50%; background: #ffffff70; } .quieta { opacity: .45; }
	.habiles { position: absolute; right: 12px; bottom: 12px; display: flex; gap: 8px; align-items: end; } .habiles.sube { bottom: 74px; } .habil:not(button) { position: relative; width: 56px; height: 56px; display: grid; place-items: center; background: conic-gradient(#000b calc(var(--k, 0) * 360deg), transparent 0), #2a1a4bc8; } .habil kbd { position: absolute; left: 50%; bottom: -5px; translate: -50% 0; font-size: 12px; display: flex; gap: 4px; align-items: center; } .habil kbd svg { width: 9px; height: 13px; fill: var(--noche); } .habil .cuerpo { fill: none; stroke: var(--noche); stroke-width: 1.2; } .habil small { position: absolute; right: 3px; top: 1px; font-weight: 700; }
	.municion { text-align: right; padding-right: 6px; line-height: 1; text-shadow: 0 1px 4px #000; } .municion b { font-size: 38px; font-variant-numeric: tabular-nums; } .municion small { display: block; } .poco b { color: var(--rojo); }
	.gente { position: absolute; list-style: none; padding: 0; display: grid; gap: 4px; width: 116px; font-size: 13px; line-height: 1.1; text-shadow: 0 1px 3px #000; } .gente i { height: 5px; } .gente em { background: var(--cian); } .gente .herrera em { background: var(--flor); } .gente .curandera em { background: var(--verde); } .caido b { color: var(--rojo); } .caido b::after { content: ' en el piso'; }
	.gente q { display: block; width: max-content; max-width: 150px; margin: 2px 0; padding: 2px 6px; background: var(--hueso); color: var(--noche); font-size: 15px; font-weight: 700; text-shadow: none; quotes: none; animation: llega .3s; } .bot b { color: var(--humo); font-weight: 500; } .pista { margin-top: 4px; color: var(--humo); }
	.hacia.llama i { background: var(--cian); width: 32px; left: -16px; } .senas { background: #2a1a4bb8; } .dice { display: grid; place-items: center; background: #4b2f86e8; font-weight: 700; font-size: 16px; box-shadow: inset 0 0 0 2px var(--violeta); }
	.diles { position: absolute; left: 50%; translate: -50% 0; display: flex; gap: 16px; padding: 10px 16px; background: #150c27d0; font-weight: 700; white-space: nowrap; }
	.tumbado { position: absolute; left: 50%; top: 60%; translate: -50% 0; width: min(280px, 80%); text-align: center; background: #150c27d0; padding: 10px; } .tumbado b { font-size: 18px; } .tumbado em { background: var(--violeta); }
	.letrero.tapa { visibility: hidden; } .juego { background: conic-gradient(#000a calc(var(--k, 0) * 360deg), transparent 0), #6a5a86b8; } .juego.ya { background: #d98a1ed8; box-shadow: inset 0 0 0 2px var(--hueso); animation: late .8s infinite alternate; }
	.prende { position: absolute; left: 50%; translate: -50% 0; display: grid; justify-items: center; gap: 5px; padding: 6px 12px; background: #150c27b8; white-space: nowrap; line-height: 1.1; } .prende b { font-size: 17px; color: var(--flor); } .prende span { font-size: 15px; font-weight: 600; } .prende.no span { color: var(--humo); }
	.letrero { position: absolute; left: 12px; right: 12px; text-align: center; display: grid; gap: 4px; animation: letrero 2.9s both; text-shadow: 0 2px 10px #000, 0 0 3px #000; } .letrero b { font: 700 clamp(34px, 10vmin, 78px)/.95 var(--titulo); text-wrap: balance; } .letrero span { font-size: 18px; font-weight: 600; text-wrap: balance; }
	@keyframes letrero { 0% { opacity: 0; scale: 1.25; } 8%, 78% { opacity: 1; scale: 1; } 100% { opacity: 0; } }
</style>
