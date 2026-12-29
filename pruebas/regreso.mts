// Iniciar sesión desde el juego y volver: se abre la cuenta del sitio, se entra por PIN y por Google, y se regresa solo.
// El sitio es el de verdad; lo único de mentira es lo que contestan su servidor y Google, para no crear cuentas.
// Uso: bun pruebas/regreso.mts <cuál> [origen] [sin-juego]
import { chromium, firefox, webkit, type Page } from 'playwright';
const cual = (process.argv[2] ?? 'chromium') as 'chromium' | 'firefox' | 'webkit', sitio = process.argv[3] ?? 'https://ninidev20.dev', conJuego = process.argv[4] !== 'sin-juego', fallas: string[] = [];
const args = cual === 'chromium' ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : [], nav = await { chromium, firefox, webkit }[cual].launch({ args, headless: cual !== 'firefox' || !process.env.DISPLAY, firefoxUserPrefs: { 'webgl.force-enabled': true, 'webgl.disabled': false } });
const dice = (t: string) => console.log(`[${cual}] ${t}`), CUENTA = { nombre: 'Prueba', correo: 'prueba@ejemplo.test', juegos: [], logros: {} };
const prueba = async (que: string, f: (p: Page, d: { dentro: boolean; pidio: string[] }) => Promise<void>, dentro = false) => {
	const c = await nav.newContext({ locale: 'es-PA', viewport: { width: 390, height: 844 } }), p = await c.newPage(), d = { dentro, pidio: [] as string[] };
	p.on('pageerror', (e) => fallas.push(`${que}: ${e.message}`));
	await c.route('**/cuenta/api/**', (q) => {
		const a = new URL(q.request().url()).pathname.split('/').at(-1)!, json = (x: unknown) => q.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(x) }); d.pidio.push(a);
		if (a === 'yo') return json({ cuenta: d.dentro ? CUENTA : null, ventas: {}, puertas: { google: 'cliente', github: null, correo: true } });
		if (a === 'pin') return json({ correo: CUENTA.correo }); if (a === 'pin-listo' || a === 'google') { d.dentro = true; return json({ cuenta: CUENTA }); }
		if (a === 'partida') return json({ datos: null, version: q.request().method() === 'POST' ? 1 : 0 }); return json({ gustos: [], favoritos: [] });
	});
	// Google de mentira: devuelve a la página que se lo pidió, con su misma seña.
	await c.route('https://accounts.google.com/**', (q) => { const u = new URL(q.request().url()).searchParams; return q.fulfill({ status: 200, contentType: 'text/html', body: `<script>location.replace(${JSON.stringify(`${u.get('redirect_uri')}#state=${u.get('state')}&id_token=ficha`)})</script>` }); });
	try { await f(p, d); dice(`${que}: bien`); } catch (e) { fallas.push(`${que}: ${(e as Error).message.split('\n')[0]} (en ${p.url()})`); }
	await c.close();
};
const enJuego = (p: Page) => p.waitForURL((u) => u.pathname === '/zadkira/', { timeout: 40_000, waitUntil: 'commit' });
const empieza = async (p: Page) => {
	if (!conJuego) return void (await p.goto(`${sitio}/cuenta?volver=zadkira`));
	await p.goto(`${sitio}/zadkira/`, { waitUntil: 'commit' }); await p.waitForFunction('window.zadkira?.listo', undefined, { timeout: 60_000 });
	await p.evaluate('zadkira.progreso.hierro = 77; zadkira.vestir()'); await p.getByRole('link', { name: 'Iniciar sesión', exact: true }).click(); await p.waitForURL('**/cuenta?volver=zadkira');
};
const llega = async (p: Page) => {
	await enJuego(p); if (!conJuego) return;
	await p.waitForFunction('window.zadkira?.listo && window.zadkira.cuenta', undefined, { timeout: 60_000 }); await p.getByRole('link', { name: 'Tu cuenta: Prueba', exact: true }).waitFor();
	const h = await p.evaluate('zadkira.progreso.hierro'); if (h !== 77) throw new Error(`perdió lo ganado: ${h}`);
};
await prueba('con PIN', async (p) => { await empieza(p); await p.getByRole('heading', { name: 'Entra y sigue en Zadkira' }).waitFor(); await p.getByLabel('O con tu correo').fill(CUENTA.correo); await p.getByRole('button', { name: 'Mandarme un PIN' }).click(); await p.getByLabel('PIN', { exact: true }).fill('123456'); await p.getByRole('button', { name: 'Entrar', exact: true }).click(); await llega(p); });
await prueba('con Google', async (p) => { await empieza(p); await p.getByRole('button', { name: 'Continuar con Google' }).click(); await llega(p); });
await prueba('sin entrar', async (p, d) => { await empieza(p); await p.getByRole('link', { name: 'Volver a Zadkira sin entrar' }).click(); await enJuego(p); if (d.dentro) throw new Error('entró sin querer'); });
await prueba('ya con la sesión abierta', async (p) => { await p.goto(`${sitio}/cuenta?volver=zadkira`); await p.getByRole('heading', { name: 'La biblioteca de Prueba' }).waitFor(); await p.waitForTimeout(2500); if (!p.url().includes('/cuenta')) throw new Error('no dejó ver la cuenta'); await p.getByRole('link', { name: 'Volver a Zadkira', exact: true }).click(); await enJuego(p); }, true);
// La salida a los demás juegos, desde el menú y desde la pausa. La noche guardada sigue ahí al volver.
if (conJuego) await prueba('salir a los demás juegos', async (p) => {
	const abre = async () => { await p.goto(`${sitio}/zadkira/`, { waitUntil: 'commit' }); await p.waitForFunction('window.zadkira?.listo', undefined, { timeout: 60_000 }); }, enCasa = async () => { await p.waitForURL((u) => u.pathname.startsWith('/recreo'), { timeout: 40_000 }); await p.getByRole('link', { name: /Zadkira/ }).first().waitFor(); };
	await abre(); const a = p.locator('.barra a').first(); if (!/Más juegos/.test(await a.innerText()) || !(await a.locator('img').evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0))) throw new Error('falta el logo con «Más juegos»'); await a.click(); await enCasa();
	await abre(); await p.evaluate("zadkira.ajustes.guiada = true; zadkira.jugar(5); zadkira.pausar()"); await p.getByRole('button', { name: 'Salir a NiniDev20', exact: true }).click(); await p.getByText('Esta noche todavía no se puede guardar.').waitFor(); await p.getByRole('button', { name: 'No, me quedo' }).click();
	await p.evaluate("zadkira.p.oleada = 3; zadkira.p.fase = 'prepara'; zadkira.seguir()"); /* La hoja de la pausa se arma al abrirla. */ await p.waitForTimeout(400); await p.evaluate('zadkira.pausar()'); await p.getByRole('button', { name: /Salir a NiniDev20.*Tu noche queda guardada/s }).click(); await enCasa(); await abre(); await p.getByText('Sigue tu noche').waitFor(); const n = await p.evaluate('zadkira.guardada.oleada'); if (n !== 3) throw new Error(`guardó la campanada ${n}`);
});
// En inglés el letrero del poder corto decía «R», que es otra tecla: se lee, se aprieta y tiene que usarse.
if (conJuego) {
	const c = await nav.newContext({ locale: 'en-US', viewport: { width: 1280, height: 720 } }), p = await c.newPage();
	try {
		await p.goto(`${sitio}/zadkira/`, { waitUntil: 'commit' }); await p.waitForFunction('window.zadkira?.listo', undefined, { timeout: 60_000 });
		await p.evaluate("zadkira.ajustes.guiada = true; zadkira.ajustes.oficio = 'herrera'; zadkira.jugar(5)"); const q = (await p.locator('.habiles kbd').first().textContent())!.trim(); if (q !== 'F') throw new Error(`el letrero dice «${q}»`);
		let ya = false; for (let i = 0; i < 12 && !ya; i++) { await p.keyboard.press(`Key${q}`, { delay: 90 }); await p.waitForTimeout(450); ya = !!(await p.evaluate('zadkira.yo.e2 > 0')); } if (!ya) throw new Error('la F no usa el poder'); dice('el letrero en inglés dice F y la F lo usa: bien');
	} catch (e) { fallas.push(`letrero en inglés: ${(e as Error).message.split('\n')[0]}`); }
	await c.close();
}
for (const malo of ['https://malo.example', '//malo.example', '/zadkira/']) await prueba(`no acepta ${malo}`, async (p) => { await p.goto(`${sitio}/cuenta?volver=${encodeURIComponent(malo)}`); await p.getByRole('heading', { name: 'Una cuenta para todos los juegos' }).waitFor(); await p.getByLabel('O con tu correo').fill(CUENTA.correo); await p.getByRole('button', { name: 'Mandarme un PIN' }).click(); await p.getByLabel('PIN', { exact: true }).fill('123456'); await p.getByRole('button', { name: 'Entrar', exact: true }).click(); await p.getByRole('heading', { name: 'La biblioteca de Prueba' }).waitFor(); await p.waitForTimeout(2000); if (new URL(p.url()).pathname !== '/cuenta') throw new Error('se fue'); });
await nav.close(); for (const f of fallas) console.log(`✗ [${cual}] ${f}`); if (fallas.length) process.exit(1); dice('entrar y volver, todo bien');
