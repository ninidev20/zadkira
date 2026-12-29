// El juego ya publicado, como lo abre cualquiera: carga, se juega solo, y dos navegadores se encuentran con
// el código y en la fila. Es una partida corta en las salas de verdad. Uso: bun pruebas/envivo.mts <cuál> [dirección]
import { mkdirSync } from 'node:fs';
import { chromium, firefox, webkit, type Page } from 'playwright';
const cual = (process.argv[2] ?? 'chromium') as 'chromium' | 'firefox' | 'webkit', url = process.argv[3] ?? 'https://ninidev20.dev/zadkira/', D = 'fotos', fallas: string[] = [], l: string[] = [];
mkdirSync(D, { recursive: true });
const args = cual === 'chromium' ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : [], nav = await { chromium, firefox, webkit }[cual].launch({ args, headless: cual !== 'firefox' || !process.env.DISPLAY, firefoxUserPrefs: { 'webgl.force-enabled': true, 'webgl.disabled': false } });
const dice = (t: string) => console.log(`[${cual}] ${t}`), j = (p: Page, f: string) => p.evaluate(`(() => { const j = window.zadkira; ${f} })()`) as Promise<any>;
const abre = async (w: number, h: number, en = '') => {
	const c = await nav.newContext({ locale: 'es-PA', viewport: { width: w, height: h }, hasTouch: w < 900, ...(cual === 'firefox' ? {} : { isMobile: w < 900 }) }), p = await c.newPage(); p.on('pageerror', (e) => fallas.push(`error: ${e.message}`));
	await p.addInitScript(() => { try { const k = 'juego-zombis:ajustes'; if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ guiada: true, sonido: 0, musica: 0, ambiente: 0 })); } catch { /* sin guardar */ } });
	const t = Date.now(), r = await p.goto(url + en, { waitUntil: 'commit' }); await p.waitForFunction('window.zadkira?.listo || window.zadkira?.falla', undefined, { timeout: 60_000 }); const falla = await j(p, 'return j.falla'); if (falla) fallas.push(falla);
	return { c, p, ms: Date.now() - t, r };
};
const listo = (p: Page, f: string, que: string) => p.waitForFunction(f, undefined, { timeout: 40_000 }).then(() => true, () => { fallas.push(que); return false; });
const retrata = async (p: Page, f: string) => { await p.screenshot({ path: `${D}/${cual}-vivo-${f}.png` }); l.push(f); };
const boton = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).click();
// Solo.
{
	const { c, p, ms, r } = await abre(390, 844); dice(`abre en ${ms} ms, respuesta ${r?.status()}, ${(await r?.allHeaders())?.['content-encoding'] ?? 'sin comprimir'}`); if (await p.getByText('Abrir todo para probar').count()) fallas.push('se ve el interruptor de probar'); await retrata(p, 'menu');
	if (await listo(p, 'window.zadkira.demo === true', 'no salió la demo')) { await boton(p, 'Cocinero'); if (!(await p.getByText('Muy pronto. Todavía no se puede comprar.').isVisible())) fallas.push('demo: no dice «Muy pronto»'); if (await p.getByText('USD').count()) fallas.push('demo: enseña un precio'); await retrata(p, 'completo'); await boton(p, 'Seguir con la demo'); dice('demo: con candados y «Muy pronto»'); }
	await boton(p, 'Solo'); await boton(p, 'A la plaza'); if (await listo(p, 'window.zadkira.pantalla === "jugando"', 'solo: no entró a la plaza')) { const a = await j(p, 'return [j.yo.x, j.yo.z]'); await p.keyboard.down('KeyS'); await p.waitForTimeout(2500); await p.keyboard.up('KeyS'); const b = await j(p, 'return [j.yo.x, j.yo.z]'), m = Math.hypot(a[0] - b[0], a[1] - b[1]); if (m < 0.8) fallas.push('solo: no camina'); dice(`solo: entró y caminó ${m.toFixed(1)} m`); await retrata(p, 'solo'); } await c.close();
}
const junta = async (con: string, a: Page, b: Page) => {
	if (!(await listo(b, 'window.zadkira.pantalla === "jugando"', `${con}: Beto no entró`)) || !(await listo(a, 'window.zadkira.p.jugadores.some((q) => q.nombre === "Beto" && !q.bot)', `${con}: Ana no vio llegar a Beto`))) return;
	const donde = 'return (({ x, z }) => [x, z])(j.p.jugadores.find((q) => q.nombre === "Beto"))'; await b.waitForTimeout(1500); const d = await j(a, donde); let m = 0; await b.keyboard.down('KeyS'); for (let i = 0; i < 40 && m < 0.8; i++) { await a.waitForTimeout(500); const e = await j(a, donde); m = Math.hypot(e[0] - d[0], e[1] - d[1]); } await b.keyboard.up('KeyS'); if (m < 0.8) fallas.push(`${con}: Ana no vio caminar a Beto`); await retrata(a, con); dice(`${con}: se encontraron y Ana vio caminar a Beto ${m.toFixed(1)} m`);
};
// Con el juego en su cuenta (comprado o por invitación) se abre completo, y lo ganado en la demo sigue ahí. La cuenta es de
// mentira: el juego es el publicado, y lo único que se le contesta a mano es lo que diría el sitio.
{
	const { c, p } = await abre(960, 540); await p.waitForTimeout(500); await j(p, "j.progreso.hierro = 77; j.progreso.xp.herrera = 900; j.vestir()"); let guardada: { datos: any; version: number } = { datos: null, version: 0 };
	if (!(await j(p, 'return j.demo'))) fallas.push('cuenta: antes de entrar no era demo');
	await c.route('**/cuenta/api/**', async (q) => { const u = q.request().url(), json = (x: unknown) => q.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(x) }); if (u.endsWith('/yo')) return json({ cuenta: { nombre: 'Prueba', correo: '', juegos: ['zadkira'], logros: {} }, ventas: {}, puertas: { google: true } }); if (u.includes('/partida')) { if (q.request().method() === 'POST') { guardada = { datos: q.request().postDataJSON().datos, version: guardada.version + 1 }; return json({ version: guardada.version }); } return json(guardada); } return q.abort(); });
	await p.reload(); await p.waitForFunction('window.zadkira?.listo', undefined, { timeout: 60_000 }); if (await listo(p, 'window.zadkira.demo === false', 'cuenta: siguió en demo')) {
		await boton(p, 'Cocinero'); if (await p.getByText('Muy pronto').count()) fallas.push('cuenta: el Cocinero sigue con candado'); const [h, x, o] = await j(p, 'return [j.progreso.hierro, j.progreso.xp.herrera, j.ajustes.oficio]'); if (h !== 77 || x !== 900) fallas.push(`cuenta: perdió lo ganado (${h}, ${x})`); if (o !== 'cocinero') fallas.push('cuenta: no deja escoger Cocinero'); await p.waitForTimeout(1500); if (guardada.datos?.hierro !== 77) fallas.push('cuenta: no subió lo ganado a la cuenta');
		await j(p, "j.elegir({ mapa: 'feria', modo: 'desvelo', dureza: 'brava' }); j.jugar(3)"); if (await listo(p, 'window.zadkira.pantalla === "jugando"', 'cuenta: no entró a La Feria')) { const m = await j(p, 'return [j.p.mundo.datos.id, j.p.reglas.modo, j.yo.oficio].join(" ")'); if (m !== 'feria desvelo cocinero') fallas.push(`cuenta: salió ${m}`); await p.waitForTimeout(1200); await retrata(p, 'completa'); dice(`con el juego en su cuenta: abre completo (${m}) y conserva lo ganado`); }
	} await c.close();
}
// Con amigos: Ana hace la sala y Beto entra con el código.
{
	const a = await abre(390, 844); await boton(a.p, 'Con amigos'); await a.p.locator('.datos input').first().fill('Ana'); await boton(a.p, 'Hacer una sala');
	if (await listo(a.p, 'window.zadkira.sala', 'amigos: Ana no llegó a su sala')) { const cod = await j(a.p, 'return j.sala.codigo'), b = await abre(960, 540); await boton(b.p, 'Con amigos'); await b.p.locator('.datos input').first().fill('Beto'); await b.p.locator('.datos input').nth(1).fill(cod); await boton(b.p, 'Entrar a la sala'); if (await listo(a.p, 'window.zadkira.sala.gente.length === 2', 'amigos: Beto no llegó a la sala')) { await retrata(a.p, 'sala'); await boton(a.p, 'A la plaza'); await junta('amigos', a.p, b.p); } await b.c.close(); } await a.c.close();
}
// Con gente: los dos hacen la fila.
{
	const a = await abre(390, 844), b = await abre(960, 540), busca = async (p: Page, n: string) => { await boton(p, 'Con gente'); await p.locator('.datos input').first().fill(n); await boton(p, 'Buscar gente'); };
	await busca(a.p, 'Ana'); if (await listo(a.p, 'window.zadkira.sala || window.zadkira.pantalla === "jugando"', 'fila: Ana no llegó')) { const x = a.p.getByRole('button', { name: 'Salir ya con compañeros' }); if (await x.count()) await x.click(); await listo(a.p, 'window.zadkira.pantalla === "jugando"', 'fila: Ana no salió'); await busca(b.p, 'Beto'); await junta('fila', a.p, b.p); } await a.c.close(); await b.c.close();
}
const fotos = (await Promise.all(l.map(async (n) => `<img height=420 src="data:image/png;base64,${Buffer.from(await Bun.file(`${D}/${cual}-vivo-${n}.png`).arrayBuffer()).toString('base64')}">`))).join(''), h = await nav.newPage({ viewport: { width: 2200, height: 440 } }); await h.setContent(`<body style="margin:4px;background:#444;display:flex;flex-wrap:wrap;gap:4px">${fotos}`); await h.waitForTimeout(400); await h.screenshot({ path: `${D}/hoja-${cual}-vivo.jpg`, type: 'jpeg', quality: 80, fullPage: true });
await nav.close(); for (const f of fallas) console.log(`✗ ${f}`); if (fallas.length) process.exit(1); dice('en vivo, todo bien');
