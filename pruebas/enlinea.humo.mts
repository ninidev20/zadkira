// Dos juegos compilados, cada uno en su proceso, contra un servidor de verdad y por sockets de verdad.
// Uso, dos veces a la vez: tsx pruebas/enlinea.humo.mts <puerto> <nombre> <a|b> <amigos|gente|marcha|tarde>
// Con un puerto suelto habla con `bun run servidor`. Con `sitio-8790`, con lo que iría a Cloudflare: `bun run sitio`.
import assert from 'node:assert/strict';
import { abrir } from '../herramientas/mesa';
const [donde, nombre, rol, modo] = process.argv.slice(2), sitio = donde.startsWith('sitio-') ? `http://localhost:${donde.slice(6)}` : '', amigos = modo === 'amigos' || modo === 'marcha', tarde = modo === 'tarde', como = modo === 'marcha' ? 'procesion' : 'desvelo';
// Un navegador siempre dice de qué página viene; aquí hay que decirlo a mano.
if (sitio) { const W = globalThis.WebSocket, F = globalThis.fetch; (globalThis as any).WebSocket = function (u: string) { return new (W as any)(u, { headers: { origin: sitio } }); }; globalThis.fetch = ((u: string, o: RequestInit = {}) => F(u, { ...o, headers: { ...o.headers, origin: sitio } })) as typeof fetch; }
const m = await abrir(320, 180, false, sitio ? '.cloudflare/output/v1/workers/default/assets/index.html' : 'dist/index.html', sitio ? `${sitio}/zadkira/` : `https://juego.prueba/#local-${donde}`), j = m.j, paso = (t: string) => console.log(`✓ ${nombre}: ${t}`), D = m.win.document;
const espera = async (f: () => boolean, s: number, que: string) => { for (let i = 0; i < s * 5 && !f(); i++) await m.vivir(0.2); assert.ok(f(), `${nombre}: ${que} (${j.red}, ${j.pantalla})`); };
const escribe = (i: number, t: string) => { const q = D.querySelectorAll('.datos input')[i]; q.value = t; q.dispatchEvent(new m.win.Event('input', { bubbles: true })); };
if (sitio) assert.equal(j.servidor, `${sitio}/zadkira`);
j.ajustes.oficio = rol === 'a' ? 'herrera' : 'curandera'; if (!sitio) { j.ajustes.prueba = true; j.mio.lleva.herrera = 'machete'; j.mio.puesto.machete = ['eco']; j.mio.puesto.honda = ['miel']; j.vestir(); }
// Se escoge con quién en el menú, como cualquiera.
m.boton('Solo'); await m.vivir(0.1); assert.match(m.texto(), /A la plaza/); m.boton(amigos ? 'Con amigos' : 'Con gente'); await m.vivir(0.1); escribe(0, nombre); await m.vivir(0.1);
if (rol === 'b') await m.vivir(tarde ? 5 : 1.2);
if (amigos) { m.boton('Hacer una sala'); await espera(() => !!j.sala, 8, 'hace su sala'); assert.equal(j.sala.publica, false); assert.match(j.sala.codigo, /^[a-z2-9]{6}$/); assert.ok(m.texto().includes(j.sala.codigo)); m.boton('Salir'); await m.vivir(0.2); escribe(1, 'zadpr'); await m.vivir(0.1); assert.ok([...D.querySelectorAll('button')].find((q: any) => q.textContent.trim() === 'Entrar a la sala').disabled, 'un código corto no entra'); escribe(1, 'ZAD-pru'); await m.vivir(0.1); m.boton('Entrar a la sala'); }
else m.boton('Buscar gente');
if (tarde) {
	// El primero sale ya, con compañeros; el segundo llega con la noche andando y toma un puesto.
	if (rol === 'a') { await espera(() => j.sala?.gente.length === 1, 8, 'llega a la sala'); assert.match(m.texto(), /Buscando gente/); m.boton('Salir ya con compañeros'); await espera(() => j.pantalla === 'jugando', 6, 'sale de una vez'); paso('salió con tres compañeros'); await espera(() => j.p.jugadores.some((q: any) => !q.bot && q !== j.yo), 20, 've llegar al otro'); assert.match(j.letrero.t, /Llegó Beto/); }
	else { await espera(() => j.pantalla === 'jugando', 8, 'entra a mitad'); assert.match(j.letrero.s, /Van por la campanada 1/); }
	assert.equal(j.p.jugadores.length, 4); assert.equal(j.p.jugadores.filter((q: any) => q.bot).length, 2); paso(`juega con ${j.p.jugadores.filter((q: any) => q !== j.yo).map((q: any) => q.nombre).join(', ')}`);
	const el = j.p.jugadores.find((q: any) => q !== j.yo && !q.bot), x = j.yo.x, z = j.yo.z, ex = el.x, ez = el.z; await m.vivir(rol === 'a' ? 0.1 : 1); m.tecla('KeyS'); await m.vivir(1.2); m.tecla('KeyS', false); await m.vivir(1.6); assert.ok(Math.hypot(j.yo.x - x, j.yo.z - z) > 1.5, 'camina'); assert.ok(Math.hypot(el.x - ex, el.z - ez) > 1, 've caminar al otro'); paso('se ven caminar');
	m.tecla('KeyT'); await m.vivir(0.1); m.tecla('KeyT', false); await m.vivir(0.1); assert.match(m.texto(), /Al farol/); m.tecla(rol === 'a' ? 'Digit2' : 'Digit3'); await espera(() => m.texto().includes(rol === 'a' ? '¡Al farol!' : '¡Ayuda!'), 4, 'oye la seña del otro'); paso('oyó la seña del otro'); assert.deepEqual(m.errores, []); await m.vivir(1.5); process.exit(0);
}
await espera(() => j.sala?.gente.length === 2, 8, 'se ven los dos en la sala'); paso(`en la sala con ${j.sala.gente.map((g: { nombre: string }) => g.nombre).join(' y ')}`); assert.deepEqual(j.sala.gente.map((g: any) => g.nombre).sort(), ['Ana', 'Beto']);
if (amigos) { if (j.sala.manda === j.sala.yo) { m.boton('El Puerto'); m.boton(como === 'procesion' ? 'Procesión' : 'Desvelo'); m.boton('Brava'); } await espera(() => j.sala.mapa === 'puerto' && j.sala.reglas.modo === como && j.sala.reglas.dureza === 'brava' && j.mundo.datos.id === 'puerto', 5, 'los dos ven el mapa escogido'); paso('van al Puerto'); await m.vivir(0.8); if (j.sala.manda === j.sala.yo) m.boton('Al puerto'); }
else { await m.vivir(1); m.boton('Estoy listo'); }
await espera(() => j.pantalla === 'jugando', 6, 'entra a la plaza'); assert.equal(j.p.jugadores.length, amigos ? 2 : 4); if (amigos) assert.equal(j.p.reglas.modo + j.p.reglas.dureza, como + 'brava'); paso(`juega con ${j.p.jugadores.length - 1} más`);
const x = j.yo.x, z = j.yo.z; m.tecla('KeyS'); await m.vivir(1); m.tecla('KeyS', false); await m.vivir(0.4); assert.ok(Math.hypot(j.yo.x - x, j.yo.z - z) > 1.5, 'camina');
const otro = j.p.jugadores.find((q: any) => q !== j.yo && !q.bot); if (!sitio) { assert.equal(otro.equipo.arma, rol === 'a' ? 'honda' : 'machete'); assert.deepEqual(otro.equipo.mods, [rol === 'a' ? 'miel' : 'eco']); paso(`el otro lleva ${otro.equipo.arma} con ${otro.equipo.mods}`); }
await m.vivir(0.5); j.sonarCampana(); await m.vivir(0.3); m.tecla('Enter'); await m.vivir(0.2); m.tecla('Enter', false);
await espera(() => j.p.fase === 'pelea' && j.p.muertos.some((q: any) => q.sale <= 0), 26, 'salen los muertos'); paso('sonó la campana y salen los muertos');
if (modo === 'marcha') {
	// Uno lo lleva y el otro lo ve en sus manos, en el mismo sitio.
	const f = j.p.farol, de = rol === 'a' ? j.yo : otro, x0 = f.x, z0 = f.z;
	if (rol === 'a') { const va = () => { const dx = f.x - j.yo.x, dz = f.z - j.yo.z; j.controles.giro = Math.atan2(-dx, -dz); m.tecla('KeyW', Math.hypot(dx, dz) > 1.4); }; await m.vivir(2.5, va); m.tecla('KeyW', false); m.tecla('KeyC'); await m.vivir(0.1); m.tecla('KeyC', false); }
	await espera(() => f.lleva === de.id, 10, 'el farol está en manos de la herrera'); paso('la herrera carga el farol'); if (rol === 'a') { j.controles.giro += 2; m.tecla('KeyW'); } await m.vivir(3); if (rol === 'a') m.tecla('KeyW', false);
	assert.ok(Math.hypot(f.x - de.x, f.z - de.z) < 0.8, 'el farol va con ella'); assert.ok(Math.hypot(f.x - x0, f.z - z0) > 1.5, 'se movió'); paso(`va por ${f.x.toFixed(1)}, ${f.z.toFixed(1)}`); assert.match(m.texto(), /Altar 1 de 7/); assert.deepEqual(m.errores, []); assert.equal(m.gl.getError(), 0); await m.vivir(1); process.exit(0);
}
m.clic(0); await m.vivir(18, () => { let b = 99, q: any; for (const o of j.p.muertos) { const d = Math.hypot(o.x - j.yo.x, o.z - j.yo.z); if (o.sale <= 0 && d < b) { b = d; q = o; } } if (q) j.controles.giro = Math.atan2(-(q.x - j.yo.x), -(q.z - j.yo.z)); m.tecla('KeyW', b > (rol === 'a' ? 1.8 : 7)); m.tecla('KeyD', b > 2 && Math.hypot(j.yo.x, j.yo.z) < 4); }); m.clic(0, false);
assert.ok(j.yo.bajas > 0, 'tumba a alguno'); paso(`tumbó a ${j.yo.bajas}; ve al otro con ${otro.bajas}`); assert.deepEqual(m.errores, []); assert.equal(m.gl.getError(), 0);
if (rol === 'b') { j.salir(); await m.vivir(0.3); paso('se fue'); } else { await espera(() => j.sala.gente.some((g: any) => !g.esta), 8, 'nota que el otro se fue'); const oxx = otro.x; await m.vivir(3); paso(`el juego cuida el puesto de ${otro.nombre} (se movió ${Math.abs(otro.x - oxx).toFixed(1)} m)`); }
process.exit(0);
