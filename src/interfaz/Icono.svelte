<script lang="ts">
	import { trazo, type Icono } from './iconos';
	let { n, t = 24 }: { n: Icono; t?: number } = $props();
	const d = $derived(trazo(n));
</script>

<svg viewBox="0 0 12 12" width={t} height={t} aria-hidden="true" shape-rendering="crispEdges"><path d={d[0]} fill="currentColor" /><path d={d[1]} fill="currentColor" opacity=".5" /></svg>
