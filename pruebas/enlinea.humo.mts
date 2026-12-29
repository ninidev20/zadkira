// Dos juegos compilados, cada uno en su proceso, contra el servidor local y por sockets de verdad.
// Uso: bun servidor/local.ts en PORT, y esto dos veces: tsx pruebas/enlinea.humo.mts <puerto> <nombre> <a|b> <amigos|gente|marcha>
import assert from 'node:assert/strict';
import { abrir } from '../herramientas/mesa';
const [puerto, nombre, rol, modo] = process.argv.slice(2), amigos = modo !== 'gente', como = modo === 'marcha' ? 'procesion' : 'desvelo', m = await abrir(320, 180, false, 'dist/index.html', `https://juego.prueba/#local-${puerto}`), j = m.j, paso = (t: string) => console.log(`✓ ${nombre}: ${t}`);
j.ajustes.nombre = nombre; j.ajustes.oficio = rol === 'a' ? 'herrera' : 'curandera'; j.ajustes.prueba = true; j.mio.lleva.herrera = 'machete'; j.mio.puesto.machete = ['eco']; j.mio.puesto.honda = ['miel']; j.vestir();
if (rol === 'b') await m.vivir(1.2);
void j.entrar(amigos ? 'zadpru' : 'gente');
const espera = async (f: () => boolean, s: number, que: string) => { for (let i = 0; i < s * 5 && !f(); i++) await m.vivir(0.2); assert.ok(f(), `${nombre}: ${que} (${j.red}, ${j.pantalla})`); };
await espera(() => j.sala?.gente.length === 2, 8, 'se ven los dos en la sala'); paso(`en la sala con ${j.sala.gente.map((g: { nombre: string }) => g.nombre).join(' y ')}`);
if (amigos) { if (rol === 'a') { m.boton('El Puerto'); m.boton(como === 'procesion' ? 'Procesión' : 'Desvelo'); m.boton('Brava'); } await espera(() => j.sala.mapa === 'puerto' && j.sala.reglas.modo === como && j.sala.reglas.dureza === 'brava' && j.mundo.datos.id === 'puerto', 5, 'los dos ven el mapa escogido'); paso('van al Puerto'); }
if (rol === 'a' && amigos) { await m.vivir(0.8); m.boton('Al puerto'); }
await espera(() => j.pantalla === 'jugando', amigos ? 6 : 26, 'entra a la plaza'); assert.equal(j.p.jugadores.length, amigos ? 2 : 4); if (amigos) assert.equal(j.p.reglas.modo + j.p.reglas.dureza, como + 'brava'); paso(`juega con ${j.p.jugadores.length - 1} más`);
const x = j.yo.x, z = j.yo.z; m.tecla('KeyS'); await m.vivir(1); m.tecla('KeyS', false); await m.vivir(0.4); assert.ok(Math.hypot(j.yo.x - x, j.yo.z - z) > 1.5, 'camina'); 
const otro = j.p.jugadores.find((q: any) => q !== j.yo && !q.bot); assert.equal(otro.equipo.arma, rol === 'a' ? 'honda' : 'machete'); assert.deepEqual(otro.equipo.mods, [rol === 'a' ? 'miel' : 'eco']); paso(`el otro lleva ${otro.equipo.arma} con ${otro.equipo.mods}`);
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
