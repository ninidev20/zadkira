// El juego compilado en un navegador de verdad: abre, cabe, se juega con teclado y con dedos, y deja fotos.
// Corre en GitHub con Chromium, Firefox y WebKit. Uso: bun run navegador <cuál>
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium, firefox, webkit, type Page } from 'playwright';
const cual = (process.argv[2] ?? 'chromium') as 'chromium' | 'firefox' | 'webkit', D = 'fotos';
mkdirSync(D, { recursive: true });
const html = await Bun.file('dist/index.html').text(), s = Bun.serve({ port: 0, fetch: () => new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } }) }), url = `http://localhost:${s.port}/`;
const args = cual === 'chromium' ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : [], nav = await { chromium, firefox, webkit }[cual].launch({ args, headless: cual !== 'firefox' || !process.env.DISPLAY, firefoxUserPrefs: { 'webgl.force-enabled': true, 'webgl.disabled': false } });
const dice = (t: string) => console.log(`[${cual}]`, t);
/** Nada se sale por los lados y ningún botón queda fuera de la pantalla ni más chico que un dedo. */
const cabe = async (p: Page) => { await p.waitForFunction(() => document.getAnimations().every((a) => a.playState === 'finished' || a.effect?.getComputedTiming().endTime === Infinity), undefined, { timeout: 8000 }).catch(() => {}); return p.evaluate(() => {
	const w = innerWidth, h = innerHeight, mal: string[] = [], hoja = [...document.querySelectorAll('[role=dialog]')].at(-1);
	if (document.documentElement.scrollWidth > w) mal.push('la página se corre de lado');
	for (const b of (hoja ?? document).querySelectorAll('button, a[href]')) { const r = b.getBoundingClientRect(); if (!r.width) continue; const n = (b.getAttribute('aria-label') ?? b.textContent ?? '').trim().slice(0, 24); if (r.left < -1 || r.right > w + 1 || (!hoja && (r.top < -1 || r.bottom > h + 1))) mal.push(`${n} se sale`); if (r.width < 40 || r.height < 40) mal.push(`${n} mide ${Math.round(r.width)}×${Math.round(r.height)}`); if (b.scrollWidth > b.clientWidth + 2) mal.push(`${n} corta su texto`); }
	// Dos textos no pueden caer uno encima del otro. Cuenta solo lo que se ve de una lista que se corre, y lo que se queda pegado abajo tapa a propósito.
	const visto = (n: Element) => { const r = n.getBoundingClientRect(), v = { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; for (let q = n.parentElement; q; q = q.parentElement) if (getComputedStyle(q).overflowY !== 'visible') { const c = q.getBoundingClientRect(); v.left = Math.max(v.left, c.left); v.right = Math.min(v.right, c.right); v.top = Math.max(v.top, c.top); v.bottom = Math.min(v.bottom, c.bottom); } return v; };
	const l = [...(hoja?.querySelectorAll('h2, h3, p, small, button') ?? [])].filter((n) => !n.closest('.botones, .gordo, .pie') && n.textContent?.trim()).map((n) => ({ n, r: visto(n) })).filter((q) => q.r.right > q.r.left && q.r.bottom > q.r.top);
	for (const [i, a] of l.entries()) for (const b of l.slice(i + 1)) if (!a.n.contains(b.n) && !b.n.contains(a.n) && Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 6 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 6) mal.push(`${a.n.textContent!.trim().slice(0, 18)} pisa ${b.n.textContent!.trim().slice(0, 18)}`);
	return mal.slice(0, 12);
}); };
/** Toca un botón; si algo lo tapa, dice qué y dónde. */
const toca = async (p: Page, name: string) => { const b = p.getByRole('button', { name, exact: true }); try { await b.click({ timeout: 12_000 }); } catch { const d = await b.evaluate((n) => { const r = n.getBoundingClientRect(), q = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2), c = (e: Element | null | undefined) => { const s = e?.getBoundingClientRect(); return s ? `${e!.className} ${[s.x, s.y, s.width, s.height].map(Math.round)}` : 'nada'; }; return `botón ${c(n)}; encima ${c(q)}; hoja ${c(n.closest('[role=dialog]'))} corrida ${n.closest('[role=dialog]')?.scrollTop}; pantalla ${innerWidth}×${innerHeight}`; }); throw new Error(`No se puede tocar ${name}: ${d}`); } };
const j = (p: Page, f: string) => p.evaluate(`(() => { const j = window.zadkira; ${f} })()`) as Promise<any>;
const fallas: string[] = [];
for (const [w, h, dedos] of [[320, 568, true], [360, 640, true], [390, 844, true], [844, 390, true], [1280, 720, false]] as const) {
	const c = await nav.newContext({ locale: 'es-PA', viewport: { width: w, height: h }, hasTouch: dedos, deviceScaleFactor: 1, ...(cual === 'firefox' ? {} : { isMobile: dedos }) }), p = await c.newPage(), n = `${D}/${cual}-${w}x${h}`;
	const errores: string[] = []; p.on('pageerror', (e) => errores.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g|ERR_|Failed to load/.test(m.text())) errores.push(m.text()); });
	// Una oreja en la salida: para saber si suena y si satura.
	await p.addInitScript(() => { const w = window as any, A = w.AudioContext; if (!A) return; w.AudioContext = class extends A { constructor(o?: unknown) { super(o); w.oreja = { ctx: this }; } }; const c = DynamicsCompressorNode.prototype.connect as any; (DynamicsCompressorNode.prototype as any).connect = function (this: AudioNode, ...a: unknown[]) { const o = w.oreja; if (o && !o.an) { o.an = o.ctx.createAnalyser(); o.an.fftSize = 32768; c.call(this, o.an); } return c.apply(this, a); }; });
	const t0 = Date.now(); await p.goto(url, { waitUntil: 'commit' }); await p.waitForFunction('window.zadkira?.listo || window.zadkira?.falla', undefined, { timeout: 60_000 }); const abre = Date.now() - t0;
	const falla = await j(p, 'return j.falla'); if (falla) { fallas.push(`${w}×${h}: ${falla} ${errores.join(' | ')}`); await c.close(); continue; }
	await p.waitForTimeout(1200); await p.screenshot({ path: `${n}-1-menu.png` });
	const revisa = async (donde: string) => { for (const m of await cabe(p)) fallas.push(`${w}×${h} ${donde}: ${m}`); };
	await revisa('menú');
	await p.locator('button.noche:not(.hoy, .sigue)').click(); await p.waitForTimeout(400); await p.screenshot({ path: `${n}-2-noche.png` }); await revisa('tu noche'); await p.getByRole('button', { name: 'Listo' }).click();
	await p.locator('.taller').first().click(); await p.waitForTimeout(400); await p.screenshot({ path: `${n}-2-taller.png` }); await revisa('taller'); await j(p, 'j.taller = false');
	await p.locator('.jugar').click(); await p.waitForTimeout(1500); assert.equal(await j(p, 'return j.pantalla'), 'jugando'); await p.screenshot({ path: `${n}-3-prepara.png` }); assert.equal(await j(p, 'return j.guiando'), true); if (dedos) await revisa('jugando');
	const antes = await j(p, 'return [j.yo.x, j.yo.z]');
	let toca = true;
	if (dedos) { toca = await p.evaluate(() => { const c = document.querySelector('.campo')!, x = 60, y = innerHeight - 80, t = (k: string, dx: number, dy: number) => { const q = document.elementFromPoint(x, y) ?? c; { const d = new Touch({ identifier: 1, target: q, clientX: x + dx, clientY: y + dy }); q.dispatchEvent(new TouchEvent(k, { bubbles: true, cancelable: true, touches: k === 'touchend' ? [] : [d], targetTouches: k === 'touchend' ? [] : [d], changedTouches: [d] })); } }; try { t('touchstart', 0, 0); } catch { return false; } t('touchmove', 0, -50); setTimeout(() => t('touchend', 0, -50), 900); return true; }); await p.waitForTimeout(1300); }
	else { await p.keyboard.down('KeyW'); await p.waitForTimeout(900); await p.keyboard.up('KeyW'); }
	const luego = await j(p, 'return [j.yo.x, j.yo.z]'), camino = Math.hypot(luego[0] - antes[0], luego[1] - antes[1]); if (!toca) dice('este navegador no deja fabricar toques: caminar con el dedo queda sin probar aquí'); else if (camino < 0.5) fallas.push(`${w}×${h}: no caminó (${camino.toFixed(2)} m)`);
	// La campana, y a pelear un rato con los que salgan cerca.
	await j(p, 'j.p.reloj = 2; j.yo.vida = j.yo.vidaMax = 9999;'); await p.waitForTimeout(3000);
	await j(p, 'let i = 0; for (const z of j.p.muertos) { z.sale = 0; z.x = j.yo.x - 1.5 + i * 0.9; z.z = j.yo.z - 2.2 - i * 0.4; i++; } j.controles.giro = 0;'); if (!dedos) await p.mouse.down(); await p.waitForTimeout(700); await p.screenshot({ path: `${n}-4-pelea.png` }); await p.waitForTimeout(1200); if (!dedos) await p.mouse.up();
	const c0 = await j(p, 'return j.cuadro'), q = Date.now(); await p.waitForTimeout(2000); const fps = ((await j(p, 'return j.cuadro')) - c0) / ((Date.now() - q) / 1000);
	const oye = await p.evaluate(() => { const o = (window as any).oreja; if (!o?.an) return null; const d = new Float32Array(o.an.fftSize); o.an.getFloatTimeDomainData(d); let s = 0, m = 0; for (const x of d) { s += x * x; m = Math.max(m, Math.abs(x)); } return { estado: o.ctx.state as string, medio: Math.sqrt(s / d.length), pico: m }; });
	if (oye?.estado !== 'running') fallas.push(`${w}×${h}: el sonido no arrancó (${oye?.estado ?? 'sin salida'})`);
	else { if (oye.medio < 0.004) fallas.push(`${w}×${h}: no suena (${oye.medio.toFixed(4)})`); if (oye.pico > 1.02) fallas.push(`${w}×${h}: el sonido satura (${oye.pico.toFixed(2)})`); }
	await j(p, 'j.p.farol.vida = 0;'); await p.waitForFunction('window.zadkira.pantalla === "fin"', undefined, { timeout: 30_000 }); await p.waitForTimeout(700); await p.screenshot({ path: `${n}-5-fin.png` }); await revisa('final'); const bajas = await j(p, 'return j.fin.bajas');
	// La Procesión: el vecino, y el farol en tus manos.
	await j(p, "j.ajustes.guiada = true; j.ajustes.modo = 'procesion'; j.fin = null; j.jugar(5); j.p.reloj = 2; j.yo.vida = j.yo.vidaMax = 9999;"); await p.waitForTimeout(2600); await p.screenshot({ path: `${n}-6-marcha.png` }); if (dedos) await revisa('procesión');
	// Se espera a que pase, no un tiempo fijo: esta máquina dibuja sin tarjeta y puede dar dos cuadros por segundo.
	let lleva = false; for (let i = 0; i < 4 && !lleva; i++) { await j(p, 'j.yo.x = j.p.farol.x + 0.8; j.yo.z = j.p.farol.z + 0.5; j.cargar();'); lleva = await p.waitForFunction('window.zadkira.hud.marcha?.llevas', undefined, { timeout: 6000 }).then(() => true, () => false); }
	if (!lleva) fallas.push(`${w}×${h}: no cargó el farol`); await p.screenshot({ path: `${n}-7-lleva.png` }); if (dedos) await revisa('con el farol');
	// El Cafetal, que tiene su propia ropa, sus sombreadores con neblina y sus muertos.
	await j(p, "j.ajustes.modo = 'noche'; j.fin = null; j.elegir({ mapa: 'cafetal' }); j.jugar(5); j.p.reloj = 2; j.yo.vida = j.yo.vidaMax = 9999; j.yo.x = 9; j.yo.z = 11.4; j.controles.giro = 0.5;"); await p.waitForFunction('window.zadkira.p.fase === "pelea" && window.zadkira.p.muertos.length > 0', undefined, { timeout: 30_000 }); await j(p, "const c = ['matojo', 'toldero', 'tieso']; j.p.muertos.slice(0, 3).forEach((z, i) => { z.clase = c[i % 3]; z.sale = 0; z.x = 5 + i * 1.6; z.z = 5.5 - i; });"); await p.waitForTimeout(700); await p.screenshot({ path: `${n}-8-cafetal.png` }); if (dedos) await revisa('en el Cafetal');
	// El Bombero con todo lo que construye a la vista, que es lo más apretado que se ve en un teléfono.
	await j(p, "j.fin = null; j.ajustes.oficio = 'bombera'; j.cambiarCuerpo('hombre'); j.elegir({ mapa: 'plaza' }); j.jugar(5); j.yo.clavos = 300; j.obrar(2);"); await p.waitForTimeout(900); await p.screenshot({ path: `${n}-9-obras.png` }); if (dedos) await revisa('con sus obras');
	// La Feria, con un juego prendido, los dos muertos nuevos y El Diablico.
	await j(p, "j.obrar(0); j.fin = null; j.ajustes.oficio = 'electricista'; j.elegir({ mapa: 'feria' }); j.jugar(5); j.p.reloj = 2; j.yo.vida = j.yo.vidaMax = 9999; j.yo.clavos = 300; j.yo.x = -11.6; j.yo.z = -5.4; j.controles.giro = 0;"); await p.waitForFunction('window.zadkira.p.fase === "pelea" && window.zadkira.p.muertos.length > 0', undefined, { timeout: 30_000 }); await j(p, "j.cargar(); const c = [['diablico', -8.8, -11], ['globero', -14, -8.6], ['tamborero', -13.6, -6.6]]; const m = j.p.muertos[0]; j.p.muertos = c.map(([clase, x, z], i) => ({ ...m, id: 900 + i, clase, x, z, sale: 0, globos: clase === 'globero' ? 3 : 0, vida: 9e3, vidaMax: 9e3, congela: 999, giro: Math.PI }));"); await p.waitForTimeout(1200); await p.screenshot({ path: `${n}-10-feria.png` }); if (dedos) await revisa('en la Feria');
	for (const e of errores) fallas.push(`${w}×${h}: ${e}`);
	dice(`${w}×${h} abre en ${abre} ms, caminó ${camino.toFixed(1)} m, ${fps.toFixed(0)} cuadros por segundo sin tarjeta gráfica, bajas ${bajas}, sonido ${oye ? `${oye.estado}, medio ${oye.medio.toFixed(3)}, pico ${oye.pico.toFixed(2)}` : 'sin salida'}`);
	await c.close();
}
// Las tres formas de jugar: el menú de cada una cabe, con las salas apagadas y prendidas.
const salas = Bun.spawn(['bun', 'servidor/local.ts'], { env: { ...process.env, PORT: '8799' }, stdout: 'ignore', stderr: 'inherit' }), nuevas: string[] = []; await Bun.sleep(1500);
const abre = async (w: number, h: number, en: string, locale = 'es-PA') => { const c = await nav.newContext({ locale, viewport: { width: w, height: h }, hasTouch: w < 900, deviceScaleFactor: 1, ...(cual === 'firefox' ? {} : { isMobile: w < 900 }) }), p = await c.newPage(); await p.addInitScript(() => { try { const k = 'juego-zombis:ajustes'; if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ guiada: true, sonido: 0, musica: 0, ambiente: 0 })); } catch { /* sin guardar */ } }); await p.goto(url + en, { waitUntil: 'commit' }); await p.waitForFunction('window.zadkira?.listo || window.zadkira?.falla', undefined, { timeout: 60_000 }); return { c, p }; };
const retrata = async (p: Page, f: string, l = nuevas) => { await p.screenshot({ path: `${D}/${cual}-juntos-${f}.png` }); l.push(f); };
const pegar = async (l: string[], hoja: string) => { const fotos = (await Promise.all(l.map(async (n) => `<img height=420 src="data:image/png;base64,${Buffer.from(await Bun.file(`${D}/${cual}-juntos-${n}.png`).arrayBuffer()).toString('base64')}">`))).join(''), p = await nav.newPage({ viewport: { width: 2600, height: 700 } }); await p.setContent(`<body style="margin:4px;background:#444;display:flex;flex-wrap:wrap;gap:4px">${fotos}`); await p.waitForTimeout(400); await p.screenshot({ path: `${D}/hoja-${cual}-${hoja}.jpg`, type: 'jpeg', quality: 80, fullPage: true }); await p.close(); };
for (const [w, h] of [[320, 568], [568, 320], [844, 390], [1280, 720]] as const) for (const en of ['', '#local-8799']) {
	const { c, p } = await abre(w, h, en); await p.waitForTimeout(600);
	for (const t of ['Solo', 'Con amigos', 'Con gente']) { await p.getByRole('button', { name: t, exact: true }).click(); await p.waitForTimeout(250); for (const m of await cabe(p)) fallas.push(`${w}×${h} ${t} ${en ? 'prendida' : 'apagada'}: ${m}`); if (w < 600) await retrata(p, `${w}x${h}-${en ? 'si' : 'no'}-${t.replace(' ', '-').toLowerCase()}`); }
	await c.close();
}
// Dos navegadores que se encuentran: uno sale solo, el otro llega a mitad de la noche; se ven caminar y se hacen señas.
{
	const a = await abre(360, 640, '#local-8799'), b = await abre(960, 540, '#local-8799'), busca = async (p: Page, n: string) => { await p.getByRole('button', { name: 'Con gente', exact: true }).click(); await p.locator('.datos input').fill(n); await p.getByRole('button', { name: 'Buscar gente' }).click(); }, listo = (p: Page, f: string, que: string) => p.waitForFunction(f, undefined, { timeout: 40_000 }).then(() => true, () => { fallas.push(`juntos: ${que}`); return false; });
	await busca(a.p, 'Ana'); await listo(a.p, 'window.zadkira.sala', 'Ana no llegó a la sala'); await a.p.waitForTimeout(300); for (const m of await cabe(a.p)) fallas.push(`sala: ${m}`); await retrata(a.p, 'sala'); await a.p.getByRole('button', { name: 'Salir ya con compañeros' }).click(); await listo(a.p, 'window.zadkira.pantalla === "jugando"', 'Ana no salió');
	await busca(b.p, 'Beto'); if (await listo(b.p, 'window.zadkira.pantalla === "jugando"', 'Beto no entró a mitad') && (await listo(a.p, 'window.zadkira.p.jugadores.some((q) => q.nombre === "Beto" && !q.bot)', 'Ana no vio llegar a Beto'))) {
		const donde = 'return (({ x, z }) => [x, z])(j.p.jugadores.find((q) => q.nombre === "Beto"))'; await b.p.waitForTimeout(1500); const d = (await j(a.p, donde)) as number[]; let anduvo = 0; await b.p.keyboard.down('KeyS'); /* En estas máquinas sin tarjeta gráfica un cuadro puede tardar un segundo: camina hasta que Ana lo vea. */ for (let i = 0; i < 40 && anduvo < 0.8; i++) { await a.p.waitForTimeout(500); const e = (await j(a.p, donde)) as number[]; anduvo = Math.hypot(e[0] - d[0], e[1] - d[1]); } await b.p.keyboard.up('KeyS'); if (anduvo < 0.8) fallas.push(`juntos: Ana no vio caminar a Beto (${anduvo.toFixed(2)} m)`);
		await j(b.p, 'j.abrirSenas()'); await b.p.waitForTimeout(500); await retrata(b.p, 'senas'); await j(b.p, 'j.hacerSena(1)'); await listo(a.p, 'window.zadkira.hud.gente.some((g) => g.sena === "¡Ayuda!")', 'Ana no oyó a Beto'); await retrata(a.p, 'llega'); await j(a.p, 'j.abrirSenas()'); await a.p.waitForTimeout(600); for (const m of await cabe(a.p)) fallas.push(`señas: ${m}`); await retrata(a.p, 'panel');
		dice(`dos navegadores juntos: Beto llegó a mitad, Ana lo vio caminar ${anduvo.toFixed(1)} m y oyó su seña`);
	}
	await a.c.close(); await b.c.close();
}
salas.kill(); await pegar(nuevas, 'juntos');
// Lo que da ganas de volver: la noche del día, el cuaderno, el ropero y el final, con la ventana por donde se ve la plaza.
{
	const volver: string[] = [];
	for (const [w, h] of [[320, 568], [390, 844], [568, 320], [844, 390], [1280, 720]] as const) {
		const { c, p } = await abre(w, h, ''), n = `${w}x${h}`, ve = async (q: string, espera = 900) => { await p.waitForTimeout(espera); for (const m of await cabe(p)) fallas.push(`${n} ${q}: ${m}`); await retrata(p, `${n}-${q}`, volver); };
		await j(p, "Object.assign(j.progreso.hoja, { logros: ['amanece', 'pala', 'capitan', 'intacto', 'nivel5'], visto: { tieso: 412, apurao: 96, soplon: 30, pala: 2, capitan: 1 }, con: ['herrera'] }); j.vestir();"); await ve('menu', 500);
		await p.locator('button.hoy').click(); await ve('hoy', 300); await p.getByRole('button', { name: 'Volver', exact: true }).click(); await p.getByRole('button', { name: 'Cuaderno', exact: true }).click(); await ve('logros', 300); await p.getByRole('tab', { name: /Muertos/ }).click(); await p.getByRole('button', { name: 'Don Pala' }).click(); await ve('muertos', 1500);
		const alto = await p.evaluate(() => document.querySelector('.ventana')!.getBoundingClientRect().height); if (alto < 110) fallas.push(`${n}: la ventana del cuaderno mide ${Math.round(alto)} de alto`); await p.getByRole('button', { name: 'Listo', exact: true }).click();
		await j(p, 'j.taller = true'); await p.getByRole('tab', { name: 'Ropa' }).click(); await p.getByRole('button', { name: 'Marea' }).click(); await ve('ropa', 1500); await p.getByRole('button', { name: 'Listo', exact: true }).click();
		await j(p, "j.jugar(4); j.fin = { gana: true, oleada: 8, bajas: 104, tiempo: 431, porque: '', de: 8, donde: 'La Feria', como: { modo: 'noche', dureza: 'normal' }, mejor: true, hierro: 114, xp: 172, nivel: 5, subio: true, logros: ['diablico', 'cien', 'mapas'], cerca: { k: 'mil', va: 541, pide: 1000 }, final: true, dia: true, gente: [{ nombre: 'Tú', oficio: 'herrera', bajas: 104, yo: true }] }; j.pantalla = 'fin'; j.controles.activo = false; j.controles.soltar();"); await ve('cierre', 5000); await toca(p, 'Seguir'); await ve('fin', 900);
		// Con la letra grande todo tiene que seguir cabiendo.
		await p.getByRole('button', { name: 'Menú', exact: true }).click(); await j(p, 'j.ajustes.letra = true; j.ajustes.claros = true; j.guardar();'); await ve('letra-menu', 500); await p.getByRole('button', { name: 'Con amigos', exact: true }).click(); await ve('letra-amigos', 300); await p.getByRole('button', { name: 'Solo', exact: true }).click(); await p.getByRole('button', { name: 'Ajustes', exact: true }).click(); await ve('letra-ajustes', 300); await p.getByRole('button', { name: 'Listo', exact: true }).click(); await j(p, 'j.taller = true'); await p.getByRole('tab', { name: 'Ropa' }).click(); await ve('letra-ropa', 900); await p.getByRole('button', { name: 'Listo', exact: true }).click(); await j(p, "j.ajustes.oficio = 'bombera'; j.jugar(5); j.yo.clavos = 300; j.p.muertos = [];"); await ve('letra-juego', 1500); await c.close();
	}
	await pegar(volver, 'volver');
}
// Cada poder se usa con la tecla que dice su letrero, en los dos idiomas y con las teclas cambiadas.
const letras: string[] = [];
for (const idioma of ['es-PA', 'en-US']) {
	const { c, p } = await abre(1280, 720, '', idioma);
	for (const suyas of [false, true]) {
		if (suyas) await j(p, "j.tecla('segundo', 'KeyZ'); j.tecla('habilidad', 'KeyR'); j.tecla('esquiva', 'KeyV');");
		// Al salir el navegador suelta el ratón un momento después: si ya se está jugando de nuevo, eso pone la pausa.
		await j(p, 'j.salir()'); await p.waitForFunction('!document.pointerLockElement'); await p.waitForTimeout(900); await j(p, "j.ajustes.guiada = true; j.ajustes.oficio = 'herrera'; j.elegir({ mapa: 'plaza' }); j.jugar(5); j.yo.vida = j.yo.vidaMax = 9999;"); await p.locator('.habiles kbd').first().waitFor().catch(async () => { throw new Error(`no salieron los letreros en ${idioma}: pantalla ${await j(p, 'return j.pantalla')}`); });
		const letreros = await p.locator('.habiles kbd').allTextContents(), usado = ['j.yo.e2 > 0', 'j.yo.e3 > 0', 'j.yo.esquive > 0 || j.hud.cargas < j.hud.tope'];
		for (const [i, q] of letreros.entries()) {
			const code = /^[A-Z]$/.test(q) ? `Key${q}` : /^(Espacio|Space)$/.test(q) ? 'Space' : ''; let ya = false;
			if (code) for (let v = 0; v < 12 && !ya; v++) { await p.keyboard.press(code, { delay: 90 }); await p.waitForTimeout(450); ya = !!(await j(p, `return ${usado[i]}`)); }
			if (!ya) fallas.push(`letrero ${i + 1} en ${idioma}${suyas ? ', con teclas cambiadas' : ''}: dice «${q}» y no hace nada`);
		}
		dice(`letreros en ${idioma}: ${letreros.join(', ')}`); const f = `letras-${idioma}-${suyas ? 'suyas' : 'base'}`; await p.screenshot({ path: `${D}/${cual}-juntos-${f}.png`, clip: { x: 980, y: 600, width: 300, height: 120 } }); letras.push(f);
	}
	await c.close();
}
await pegar(letras, 'letras');
// En inglés las palabras miden otra cosa: las mismas hojas tienen que caber.
{
	const ingles: string[] = [];
	for (const [w, h] of [[320, 568], [568, 320], [1280, 720]] as const) {
		const { c, p } = await abre(w, h, '#local-8799', 'en-US'), ve = async (q: string, espera = 400) => { await p.waitForTimeout(espera); for (const m of await cabe(p)) fallas.push(`inglés ${w}x${h} ${q}: ${m}`); await retrata(p, `en-${w}x${h}-${q}`, ingles); }, b = (name: string) => p.getByRole('button', { name, exact: true }).click();
		await ve('menu'); await b('Friends'); await ve('friends'); await b('Online'); await ve('online'); await b('Solo'); await p.locator('button.noche:not(.hoy, .sigue)').click(); await b('Procession'); await ve('noche'); await b('Night'); await b('Done'); await p.locator('button.hoy').click(); await ve('hoy'); await b('Back'); await b('Notebook'); await ve('logros'); await b('Done'); await b('How to play'); await ve('como'); await b('Done');
		await j(p, 'j.progreso.hierro = 500; j.taller = true'); await ve('armas'); await p.getByRole('tab', { name: 'Class', exact: true }).click(); await ve('clase'); await b('Done'); await j(p, "j.ajustes.oficio = 'bombera'; j.jugar(5); j.yo.clavos = 300; j.p.muertos = [];"); await ve('juego', 1500); await j(p, "j.yo.ofrece = ['corazon', 'cargador', 'pua']"); await ve('mejoras', 700); await j(p, "j.yo.ofrece = []; j.pausar()"); await ve('pausa'); await c.close();
	}
	await pegar(ingles, 'ingles');
}
// La demo, con un sitio de mentira que dice que el juego se vende: los candados y lo que trae el completo caben.
{
	const demo: string[] = [];
	/** El botón de la cuenta y el de los demás juegos se ven, se tocan, no pisan nada del menú y van a donde dicen. */
	const entrar = async (p: Page, donde: string, nombre: string) => { await chapa(p, donde, nombre, '/cuenta?volver=zadkira'); await chapa(p, donde, nombre === 'Sign in' ? 'NiniDev20 More games' : 'NiniDev20 Más juegos', '/recreo/'); };
	const chapa = async (p: Page, donde: string, nombre: string, va: string) => { const a = va === '/recreo/' ? p.locator('.barra a').first() : p.getByRole('link', { name: nombre, exact: true }); if (!(await a.isVisible())) return void fallas.push(`${donde}: no se ve «${nombre}»`); const m = await a.evaluate((n: HTMLAnchorElement, [va, nombre]: string[]) => { const r = n.getBoundingClientRect(), g = document.createRange(); const h = document.querySelector('h1'); if (h) g.selectNodeContents(h); /* La letra se ve dentro del renglón, que es más bajo que su caja. */ const l = g.getBoundingClientRect(), q = h?.getBoundingClientRect(), titulo = { left: l.left, right: l.right, width: l.width, top: q?.top ?? 0, bottom: q?.bottom ?? 0 }; const pisa = [['el título', titulo] as const, ...[...document.querySelectorAll('main button, main input, .ficha, main a')].filter((b) => b !== n).map((b) => [b.textContent!.trim().slice(0, 18), b.getBoundingClientRect()] as const)].filter(([, q]) => q.width && Math.min(q.right, r.right) - Math.max(q.left, r.left) > 1 && Math.min(q.bottom, r.bottom) - Math.max(q.top, r.top) > 1).map(([t]) => `pisa ${t}`); if (document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('a') !== n) pisa.push('algo lo tapa'); if (va === '/recreo/' && n.innerText.trim() !== nombre.replace('NiniDev20 ', '')) pisa.push(`dice ${n.innerText}`); if (n.scrollWidth > n.clientWidth + 2) pisa.push('se corta'); if (n.getAttribute('href') !== va || n.target) pisa.push(`va a ${n.getAttribute('href')} ${n.target}`); return pisa; }, [va, nombre]); fallas.push(...m.map((q) => `${donde}, «${nombre}»: ${q}`)); };
	for (const [w, h] of [[320, 568], [568, 320], [1280, 720]] as const) {
		const c = await nav.newContext({ locale: 'es-PA', viewport: { width: w, height: h }, hasTouch: w < 900, deviceScaleFactor: 1, ...(cual === 'firefox' ? {} : { isMobile: w < 900 }) }), p = await c.newPage(), ve = async (q: string) => { await p.waitForTimeout(400); for (const m of await cabe(p)) fallas.push(`demo ${w}x${h} ${q}: ${m}`); await retrata(p, `demo-${w}x${h}-${q}`, demo); };
		await p.route('**/cuenta/api/yo', (r) => r.fulfill({ json: { cuenta: null, ventas: { zadkira: { precio: '4.99 USD', pronto: false } }, puertas: { google: 'x' } } })); await p.goto(url + 'zadkira/', { waitUntil: 'commit' }); await p.waitForFunction('window.zadkira?.listo && window.zadkira.demo', undefined, { timeout: 60_000 });
		await ve('menu'); await entrar(p, `demo ${w}x${h}`, 'Iniciar sesión'); await toca(p, 'Con amigos'); await ve('amigos'); await entrar(p, `demo ${w}x${h} amigos`, 'Iniciar sesión'); await toca(p, 'Solo'); await j(p, 'j.ajustes.letra = true'); await ve('letra'); await entrar(p, `demo ${w}x${h} letra grande`, 'Iniciar sesión'); await j(p, "j.ajustes.letra = false; j.ajustes.idioma = 'en'"); await ve('ingles'); await entrar(p, `demo ${w}x${h} inglés`, 'Sign in'); await j(p, "j.ajustes.idioma = 'es'; j.noticia = { ...j.noticia, cuenta: { nombre: 'Maximiliana de los Ángeles', comprado: false } }"); await ve('sesion'); await entrar(p, `demo ${w}x${h} con sesión`, 'Tu cuenta: Maximiliana de los Ángeles'); await j(p, 'j.noticia = { ...j.noticia, cuenta: null }');
		await p.locator('button.noche:not(.hoy, .sigue)').click(); await ve('noche'); await toca(p, 'La Feria'); await ve('completo'); if (!(await p.getByRole('link', { name: 'Comprar', exact: true }).isVisible())) fallas.push(`demo ${w}x${h}: no se ve Comprar`); await toca(p, 'Seguir con la demo'); await toca(p, 'Listo'); await toca(p, 'Cocinero'); await ve('candado'); await toca(p, 'Seguir con la demo');
		// La salida a los demás juegos: pregunta si algo se pierde, y si se puede guardar la noche se va de una vez.
		await j(p, "j.ajustes.guiada = true; j.jugar(5); j.pausar()"); await ve('pausa'); if (await p.getByRole('button', { name: 'Salir a NiniDev20', exact: true }).evaluate((b) => b.getBoundingClientRect().bottom > innerHeight)) fallas.push(`demo ${w}x${h}: en la pausa hay que bajar para encontrar la salida`); await toca(p, 'Salir a NiniDev20'); await ve('sales'); if (!(await p.getByText('Esta noche todavía no se puede guardar.').isVisible())) fallas.push(`demo ${w}x${h}: sale de la noche sin preguntar`); await toca(p, 'No, me quedo');
		await j(p, "j.fin = { gana: false, oleada: 3, bajas: 21, tiempo: 131, porque: 'farol', de: 8, donde: 'La Plaza', como: { modo: 'noche', dureza: 'normal' }, mejor: false, hierro: 14, xp: 32, nivel: 1, subio: false, logros: [], cerca: null, final: false, dia: false, gente: [{ nombre: 'Tú', oficio: 'herrera', bajas: 21, yo: true }] }; j.pantalla = 'fin'"); await ve('fin'); if ((await p.getByRole('link', { name: 'Más juegos', exact: true }).getAttribute('href')) !== '/recreo/') fallas.push(`demo ${w}x${h}: el final no lleva a los demás juegos`);
		await toca(p, 'Menú'); await j(p, "j.jugar(5); j.p.oleada = 3; j.p.fase = 'prepara'; j.progreso.hierro = 31; j.pausar()"); await p.waitForTimeout(300); await ve('pausa-guarda'); await p.getByRole('button', { name: 'Salir a NiniDev20 Tu noche queda guardada' }).click(); await p.waitForURL('**/recreo/', { waitUntil: 'commit' });
		await p.goto(url + 'zadkira/', { waitUntil: 'commit' }); await p.waitForFunction('window.zadkira?.listo', undefined, { timeout: 60_000 }); const g = await j(p, 'return j.guardada && j.guardada.oleada'); if (g !== 3) fallas.push(`demo ${w}x${h}: no guardó la noche al salir (${g})`); await ve('sigue'); await entrar(p, `demo ${w}x${h} con una noche a medias`, 'Iniciar sesión'); await toca(p, 'Con gente'); await ve('gente'); await entrar(p, `demo ${w}x${h} con gente`, 'Iniciar sesión'); await c.close();
	}
	await pegar(demo, 'demo');
}
// Dos hojas con todas las fotos, para revisarlas de un vistazo.
for (const [hoja, l, alto] of [['parado', ['320x568', '360x640', '390x844'], 620], ['acostado', ['844x390', '1280x720'], 330]] as const) {
	const fotos = (await Promise.all(l.flatMap((t) => ['1-menu', '2-noche', '2-taller', '3-prepara', '4-pelea', '5-fin', '6-marcha', '7-lleva', '8-cafetal', '9-obras', '10-feria'].map(async (n) => { const f = Bun.file(`${D}/${cual}-${t}-${n}.png`); return (await f.exists()) ? `<img height=${alto} src="data:image/png;base64,${Buffer.from(await f.arrayBuffer()).toString('base64')}">` : ''; })))).join('');
	const p = await nav.newPage({ viewport: { width: hoja === 'parado' ? 2860 : 4900, height: 700 } }); await p.setContent(`<body style="margin:4px;background:#444;display:flex;flex-wrap:wrap;gap:4px">${fotos}`); await p.waitForTimeout(500); await p.screenshot({ path: `${D}/hoja-${cual}-${hoja}.jpg`, type: 'jpeg', quality: 78, fullPage: true });
}
await nav.close(); s.stop(true);
for (const f of fallas) console.error('✗', f);
if (fallas.length) process.exit(1);
dice('todo cabe y se juega');
