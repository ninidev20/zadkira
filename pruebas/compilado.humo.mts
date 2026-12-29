// Juega el juego compilado (dist/) de punta a punta, sin navegador. Se corre con `bun run humo`.
import assert from 'node:assert/strict';
import { logro, type ClaveLogro } from '../src/nucleo/logros';
import { paga } from '../src/nucleo/progreso';
import { abrir } from '../herramientas/mesa';
const parte = process.argv[2] ?? '';
const m = await abrir(parte === '2' ? 240 : 480, parte === '2' ? 135 : 270), paso = (n: string) => console.log('✓', n), j = m.j;
await m.pasar(0.4);
assert.equal(j.falla, ''); assert.equal(j.pantalla, 'menu'); assert.match(m.texto(), /Zadkira/);
paso(`abre en el menú (${Math.round(m.arranque)} ms con gráficos por software)`);
j.ajustes.guiada = parte !== '5'; let yo = j.yo;
const sano = () => { yo.vida = yo.vidaMax; j.p.farol.vida = j.p.farol.max; };
if (parte === '1' || !parte) {
m.boton('A la plaza'); await m.pasar(0.4);
assert.equal(j.pantalla, 'jugando');
yo = j.yo; const x = yo.x, z = yo.z;
m.tecla('KeyW'); await m.pasar(0.8); m.tecla('KeyW', false);
assert.ok(Math.hypot(yo.x - x, yo.z - z) > 2, 'W camina');
paso('A la plaza entra a la partida y W camina');
m.tecla('Digit1'); await m.pasar(0.2); m.tecla('Digit1', false); assert.equal(j.obrando(), 1);
m.raton(0, 60); for (let i = 0; i < 12 && !j.p.obras.length; i++) { m.raton(180, 0); m.clic(0); await m.pasar(0.3); m.clic(0, false); }
assert.ok(j.p.obras.length > 0, 'pone la barricada'); m.clic(2); await m.pasar(0.1); m.clic(2, false); assert.equal(j.obrando(), 0);
paso('pone una barricada con 1 y clic, y la suelta con clic derecho');
m.tecla('Enter'); await m.pasar(0.2); m.tecla('Enter', false); await m.pasar(5);
assert.equal(j.p.fase, 'pelea'); assert.ok(j.p.muertos.length > 0, 'salen');
const cerca = () => { let q: any, b = 99; for (const o of j.p.muertos) { const d = Math.hypot(o.x - yo.x, o.z - yo.z); if (o.sale <= 0 && d < b) { b = d; q = o; } } return q; };
m.clic(0); await m.pasar(14, () => { sano(); const q = cerca(); if (q) { const d = Math.hypot(q.x - yo.x, q.z - yo.z); j.controles.giro = Math.atan2(-(q.x - yo.x), -(q.z - yo.z)); if (d > 2) { yo.x += ((q.x - yo.x) / d) * 0.12; yo.z += ((q.z - yo.z) / d) * 0.12; } } }); m.clic(0, false);
assert.ok(yo.bajas > 3, `el mazo tumba (${yo.bajas})`);
paso(`suena la campana, salen y el mazo tumba a ${yo.bajas}`);
j.pausar(); await m.pasar(0.1); assert.equal(j.pantalla, 'pausa'); assert.match(m.texto(), /En pausa/); m.boton('Seguir'); await m.pasar(0.1); assert.equal(j.pantalla, 'jugando');
paso('pausa y sigue');
for (let i = 0; i < 40 && j.p.fase === 'pelea'; i++) await m.pasar(2, () => { sano(); for (const q of j.p.muertos) if (q.sale <= 0) q.vida = 0.1; const q = cerca(); if (q) { yo.x = q.x; yo.z = q.z + 1.2; j.controles.giro = 0; m.clic(0); } });
m.clic(0, false); assert.equal(j.p.fase, 'prepara'); assert.equal(j.p.oleada, 2); await m.pasar(1.4);
assert.equal(j.hud.ofrece.length, 3); m.tecla('Digit2'); await m.pasar(0.2); m.tecla('Digit2', false); await m.pasar(0.2);
assert.equal(Object.keys(yo.mejoras).length, 1); assert.equal(j.hud.ofrece.length, 0);
paso('acaba la primera campanada y se escoge una mejora con el 2');
j.p.reloj = 2; await m.pasar(3); assert.equal(j.p.fase, 'pelea'); j.p.farol.vida = 0; await m.pasar(3.5);
assert.equal(j.pantalla, 'fin'); assert.match(m.texto(), /Se apagó el farol/);
m.boton('Otra noche'); await m.pasar(0.3); assert.equal(j.pantalla, 'jugando'); yo = j.yo;
paso('se apaga el farol, sale el final y deja echar otra');
}
// La electricista, el jefe y el amanecer.
if (parte === '2' || !parte) {
j.salir(); j.ajustes.oficio = 'electricista'; j.ajustes.companeros = 3; j.jugar(3); await m.pasar(0.3); yo = j.yo; assert.equal(j.p.jugadores.length, 4);
const balas = yo.balas; m.clic(0); await m.pasar(0.6, sano); m.clic(0, false); assert.ok(yo.balas < balas, 'el clic clava');
j.p.oleada = 8; j.p.reloj = 2; let jefe = false; await m.pasar(12, () => { sano(); jefe ||= j.p.muertos.some((q: any) => q.clase === 'pala'); });
assert.ok(jefe, 'sale Don Pala'); assert.match(m.texto(), /Don Pala/);
await m.pasar(100, () => { sano(); for (const q of j.p.jugadores) q.vida = q.vidaMax; for (const q of j.p.muertos) if (q.sale <= 0) q.vida = Math.min(q.vida, q.clase === 'pala' ? 40 : 5); }, 20);
assert.equal(j.p.fase, 'gana'); await m.pasar(1); assert.equal(j.pantalla, 'fin'); assert.match(m.texto(), /Amaneció/);
paso('con tres compañeros sale Don Pala, cae y amanece');
}
// El taller, la Curandera, el Puerto y El Capitán.
if (parte === '3' || !parte) {
if (parte !== '3') j.salir(); j.progreso.hierro = 300; const boton = (t: RegExp) => { const b = [...m.win.document.querySelectorAll('.taller button')].find((q: any) => t.test(q.textContent)) as any; assert.ok(b, 'botón ' + t); b.click(); };
([...m.win.document.querySelectorAll('nav ~ button, .salir button')].find((q: any) => q.textContent.startsWith('Taller')) as any).click(); await m.pasar(0.1); assert.match(m.texto(), /Machete/); boton(/^Machete/); await m.pasar(0.05); boton(/^Comprar/); await m.pasar(0.05); assert.equal(j.progreso.lleva.herrera, 'machete'); boton(/^Mejorar/); await m.pasar(0.05); boton(/^Eco/); await m.pasar(0.05);
assert.equal(j.progreso.hierro, 300 - 90 - 40 - 80); assert.deepEqual(j.equipo(), { arma: 'machete', nivel: 2, mods: ['eco'], ramas: [] }); assert.equal(j.p.jugadores[0].equipo.arma, 'machete'); paso('en el taller compra el machete, lo sube y le pone Eco');
j.progreso.xp.curandera = 400; boton(/^Curandera/); await m.pasar(0.05); boton(/^Clase/); await m.pasar(0.05); assert.match(m.texto(), /Buenas manos/); boton(/^Buenas manos/); await m.pasar(0.05); boton(/^Abrir/); await m.pasar(0.05); assert.deepEqual(j.progreso.ramas.curandera, ['c1']); boton(/^Listo/); await m.pasar(0.1); assert.equal(j.taller, false);
const guardado = JSON.parse(m.win.localStorage.getItem('juego-zombis:progreso') ?? 'null'); assert.ok(guardado?.mods.includes('eco'), 'queda guardado'); paso('abre una mejora del árbol y queda guardado');
const hojear = async (...t: string[]) => { m.win.document.querySelector('button.noche').click(); await m.pasar(0.1); for (const q of t) { m.boton(q); await m.pasar(0.05); } m.boton('Listo'); await m.pasar(0.3); };
await hojear('El Puerto'); assert.equal(j.mundo.datos.id, 'puerto'); m.boton('Al puerto'); await m.pasar(0.4); yo = j.yo; assert.equal(yo.oficio, 'curandera'); assert.equal(j.p.obras.length, 8); const h = j.progreso.hierro;
m.clic(0); await m.pasar(1.2, sano); m.clic(0, false); m.clic(2); await m.pasar(0.1); m.clic(2, false); await m.pasar(0.4); assert.ok(j.p.nubes.length > 0, 'suelta humo'); m.tecla('KeyQ'); await m.pasar(0.2); m.tecla('KeyQ', false); assert.ok(j.p.nubes.some((n: any) => n.clase === 5), 'hace el corro'); paso('en el Puerto la Curandera tira frascos, humo y corro');
j.p.oleada = 8; j.p.reloj = 2; let cap = false; await m.pasar(9, () => { sano(); cap ||= j.p.muertos.some((q: any) => q.clase === 'capitan'); }); assert.ok(cap, 'sale El Capitán'); assert.match(m.texto(), /El Capitán/);
await m.pasar(60, () => { sano(); for (const q of j.p.muertos) if (q.sale <= 0) { q.vida = Math.min(q.vida, q.clase === 'capitan' ? 40 : 1); if (q.clase === 'capitan') { q.quema = 90; q.mal = yo.id; } } }, 20); assert.equal(j.p.fase, 'gana'); await m.pasar(1); assert.equal(j.pantalla, 'fin'); assert.match(m.texto(), /de hierro/); const extra = j.fin.logros.reduce((n: number, k: ClaveLogro) => { const da = logro(k).da; return n + ('hierro' in da ? da.hierro : 0); }, 0); assert.ok(extra > 0); assert.equal(j.progreso.hierro - h, paga(8, true, yo.bajas, j.p.reglas).hierro + extra, 'paga la noche según la dificultad'); paso(`cae El Capitán, amanece y la noche paga ${j.progreso.hierro - h} de hierro`);
}
// Desvelo: escoger, las señas, el jefe de la quinta, seguir de largo y terminar por hoy.
if (parte === '4' || !parte) {
if (parte !== '4') j.salir(); m.win.document.querySelector('button.noche').click(); await m.pasar(0.1); for (const t of ['El Puerto', 'Desvelo', 'Tranquila', 'Nadie más', 'Listo']) { m.boton(t); await m.pasar(0.05); } await m.pasar(0.2); assert.match(m.texto(), /Desvelo en El Puerto/); m.boton('Al puerto'); await m.pasar(0.4); yo = j.yo;
assert.deepEqual({ ...j.p.reglas }, { modo: 'desvelo', dureza: 'tranquila' }); assert.match(m.texto(), /Campanada 1(?! de)/); paso('se escoge Desvelo en El Puerto, tranquila, y se entra');
j.p.semilla = 1; j.p.arma = undefined; let n = 3; const senas = new Set<string>();
for (let s = 1; s < 400 && senas.size < 6; s++) for (n = 3; n < 9; n++) { j.p.semilla = s; j.p.arma = undefined; j.p.oleada = n; j.contar(); const t = /(Vienen corriendo|Van por la llama|Día de losas|Se fue la luna|Cuatro vientos|Bolsillos llenos)/.exec(j.hud.consejo)?.[1]; if (t) senas.add(t); if (t === 'Se fue la luna' && senas.size > 4) break; }
assert.ok(senas.size >= 5, 'se anuncian las señas: ' + [...senas]); paso(`antes de cada campanada se anuncia su seña (${senas.size} vistas)`);
j.p.reloj = 2; await m.pasar(5, sano); assert.equal(j.p.fase, 'pelea'); if (/luna/.test([...senas].at(-1)!)) assert.ok(j.alba < -0.3, 'se oscurece');
j.p.oleada = 5; j.p.arma = undefined; j.p.fase = 'prepara'; j.p.muertos = []; j.p.cola = []; j.p.reloj = 2; yo.velas = 0; await m.pasar(5, sano); assert.match(m.texto(), /El Capitán/); assert.ok(j.hud.jefe);
await m.pasar(40, () => { sano(); if (j.p.oleada === 5) for (const q of j.p.muertos) if (q.sale <= 0) { q.vida = Math.min(q.vida, 1); q.quema = 90; q.mal = yo.id; } }, 20); assert.equal(j.p.oleada, 6); assert.notEqual(j.p.fase, 'gana'); assert.equal(yo.velas, 1); paso('en la quinta viene El Capitán, devuelve la vela y la noche sigue');
const h = j.progreso.hierro; j.pausar(); await m.pasar(0.1); m.boton('Terminar por hoy'); await m.pasar(0.1); m.boton('Sí, terminar'); await m.pasar(0.3); assert.equal(j.pantalla, 'fin'); assert.match(m.texto(), /Hasta aquí por hoy/); assert.match(m.texto(), /Marca nueva en El Puerto: campanada 6/); assert.ok(j.progreso.hierro > h); m.boton('Menú'); await m.pasar(0.3); assert.match(m.texto(), /Lo más lejos aquí: campanada 6/); paso(`terminar por hoy paga ${j.progreso.hierro - h} de hierro y deja la marca`);
}
// El primer rato: la guía entera, guardar la noche, seguirla, cambiar una tecla y la copia.
if (parte === '5' || !parte) {
if (parte !== '5') { j.salir(); j.ajustes.guiada = false; j.elegir({ mapa: 'plaza', modo: 'noche', dureza: 'tranquila' }); j.ajustes.oficio = 'herrera'; j.ajustes.companeros = 0; }
m.boton('A la plaza'); await m.pasar(0.4); yo = j.yo; assert.match(m.texto(), /Camina con WASD/); assert.match(m.texto(), /Sin prisa/);
await m.pasar(25, undefined, 20); assert.equal(j.p.fase, 'prepara'); paso('la guía espera: a los 25 segundos nadie ha salido');
m.tecla('KeyS'); await m.pasar(1); m.tecla('KeyS', false); await m.pasar(0.2); assert.match(m.texto(), /Mira alrededor/);
for (let i = 0; i < 8; i++) { m.raton(90, 0); await m.pasar(0.05); } await m.pasar(0.2); assert.match(m.texto(), /pon una barricada/);
m.tecla('Digit1'); await m.pasar(0.2); m.tecla('Digit1', false); m.raton(0, 60); for (let i = 0; i < 12 && !j.p.obras.length; i++) { m.raton(180, 0); m.clic(0); await m.pasar(0.3); m.clic(0, false); } m.clic(2); await m.pasar(0.1); m.clic(2, false); await m.pasar(0.3); assert.match(m.texto(), /Enter para que suene/);
m.tecla('Enter'); await m.pasar(0.2); m.tecla('Enter', false); await m.pasar(4.5); assert.equal(j.p.fase, 'pelea'); assert.match(m.texto(), /tercer golpe/);
const pega = () => { sano(); const q = j.p.muertos.find((o: any) => o.sale <= 0); if (q) { yo.x = q.x; yo.z = q.z + 1.2; q.vida = 0.1; j.controles.giro = 0; } }; m.clic(0); for (let i = 0; i < 20 && yo.bajas < 2; i++) await m.pasar(1, pega); m.clic(0, false); await m.pasar(0.3, sano); assert.match(m.texto(), /clic derecho/);
m.clic(2); await m.pasar(0.1, sano); m.clic(2, false); await m.pasar(0.9, sano); assert.match(m.texto(), /Yunque: Q/); m.tecla('KeyQ'); await m.pasar(0.1, sano); m.tecla('KeyQ', false); await m.pasar(1.2, sano); assert.match(m.texto(), /Esquiva con Espacio/); m.tecla('Space'); await m.pasar(0.1, sano); m.tecla('Space', false); await m.pasar(0.6, sano); assert.match(m.texto(), /Ya sabes todo/); paso('camina, mira, construye, campana, pega, poderes y esquive, uno por uno');
m.clic(0); for (let i = 0; i < 40 && j.p.fase === 'pelea'; i++) await m.pasar(1.5, pega, 30); m.clic(0, false); await m.pasar(0.3); assert.equal(j.p.oleada, 2); assert.equal(j.ajustes.guiada, true); assert.equal(j.guiando, false); paso('al acabar la campanada la guía termina y no vuelve a salir');
const clavos = yo.clavos; j.pausar(); await m.pasar(0.1); m.boton('Seguirla después'); await m.pasar(0.3); assert.equal(j.pantalla, 'menu'); assert.match(m.texto(), /Sigue tu noche/); assert.ok(m.win.localStorage.getItem('juego-zombis:noche')); m.win.document.querySelector('button.sigue').click(); await m.pasar(0.4); yo = j.yo; assert.equal(j.pantalla, 'jugando'); assert.equal(j.p.oleada, 2); assert.equal(yo.clavos, clavos); assert.equal(yo.ofrece.length, 3); paso('se guarda la noche y se sigue desde la misma campanada');
j.pausar(); await m.pasar(0.1); m.boton('Teclas'); await m.pasar(0.1); ([...m.win.document.querySelectorAll('.teclas button')].find((q: any) => q.textContent.startsWith('Esquivar')) as any).click(); await m.pasar(0.05); m.tecla('KeyC'); await m.pasar(0.1); assert.equal(j.nombreTecla('esquiva'), 'C'); m.boton('Copia de lo tuyo'); await m.pasar(0.1); assert.match(m.win.document.getElementById('copia').value, /^ZADKIRA1\./); m.boton('Seguir'); await m.pasar(0.2); m.tecla('KeyC'); await m.pasar(0.05); assert.ok(yo.esquive > 0, 'la C esquiva'); m.tecla('KeyC', false); paso('se cambia una tecla y sirve de una vez');
yo.ofrece = []; j.p.reloj = 2; await m.pasar(0.5); j.p.farol.vida = 0; await m.pasar(3.5); assert.equal(j.pantalla, 'fin'); assert.equal(m.win.localStorage.getItem('juego-zombis:noche'), null); m.boton('Menú'); await m.pasar(0.2); assert.doesNotMatch(m.texto(), /Sigue tu noche/); paso('al perderla ya no queda guardada');
}
// Procesión: el vecino, cargar el farol, alzarlo, prender un altar y la vuelta.
if (parte === '6' || !parte) {
if (parte !== '6') j.salir(); Object.assign(j.ajustes, { oficio: 'herrera', companeros: 0, guiada: true }); m.win.document.querySelector('button.noche').click(); await m.pasar(0.1); for (const t of ['La Plaza', 'Procesión', 'Tranquila', 'Nadie más', 'Listo']) { m.boton(t); await m.pasar(0.05); } await m.pasar(0.2); assert.match(m.texto(), /Procesión en La Plaza/); assert.match(m.texto(), /Siete altares/); m.boton('A la plaza'); await m.pasar(0.4); yo = j.yo;
const p = j.p, f = p.farol, solo = () => { sano(); p.muertos = []; p.cola = []; p.sale = 1e6; yo.x = f.x + 1; yo.z = f.z; }; assert.match(m.texto(), /Altar 1 de 7/); assert.match(m.texto(), /El vecino lleva el farol/); p.reloj = 2; await m.pasar(0.3); assert.equal(p.fase, 'pelea');
const x = f.x, z = f.z; await m.pasar(3, solo); assert.ok(Math.hypot(f.x - x, f.z - z) > 3); assert.match(m.texto(), /Faltan \d+ m/); paso('el vecino camina si lo acompañas');
yo.x = 19; yo.z = 19; await m.pasar(0.4, () => { sano(); p.muertos = []; p.cola = []; }); assert.match(m.texto(), /Te espera/); paso('solo, se queda esperando');
await m.pasar(0.3, solo); m.tecla('KeyC'); await m.pasar(0.1, sano); m.tecla('KeyC', false); await m.pasar(0.2, sano); assert.equal(f.lleva, yo.id); assert.match(m.texto(), /Llevas el farol/); m.clic(0); await m.pasar(0.2, sano); m.clic(0, false); assert.ok(f.alza > 300); assert.equal(yo.accion, 0); m.tecla('KeyC'); await m.pasar(0.1, sano); m.tecla('KeyC', false); await m.pasar(0.2, sano); assert.equal(f.lleva, 0); paso('se toma, se alza y se devuelve');
for (let i = 0; i < 40 && p.oleada === 1; i++) await m.pasar(1.5, solo, 30); assert.equal(p.oleada, 2); assert.match(m.texto(), /Altar 1 prendido/); assert.equal(yo.ofrece.length, 3); paso('se prende el primer altar y toca escoger mejora');
yo.ofrece = []; p.oleada = 8; p.arma = undefined; p.reloj = 2; f.x = 0; f.z = 3; await m.pasar(0.2, sano); assert.match(m.texto(), /De vuelta/); await m.pasar(16, solo, 30); await m.pasar(1); assert.equal(p.fase, 'gana'); await m.pasar(4); assert.equal(j.pantalla, 'fin'); assert.match(m.texto(), /El farol volvió/); assert.match(m.texto(), /Los 7/); m.boton('Menú'); await m.pasar(0.2); paso('el farol vuelve a su sitio y se gana');
}
// El Pescador: el arpón trae, la Red amarra, la Ola se los lleva.
if (parte === '7' || !parte) {
if (parte !== '7') j.salir(); Object.assign(j.ajustes, { companeros: 0, guiada: true, prueba: false }); j.elegir({ mapa: 'plaza', modo: 'noche', dureza: 'tranquila' }); await m.pasar(0.1); m.boton('Pescador'); await m.pasar(0.2); assert.match(m.texto(), /Arpón/); m.boton('A la plaza'); await m.pasar(0.4); yo = j.yo; assert.equal(yo.oficio, 'pescador');
const p = j.p; p.reloj = 2; await m.pasar(1.6, sano); p.cola = [p.cola[0]]; p.sale = 1e9; yo.x = 3; yo.z = 14; j.controles.giro = 0; j.controles.alza = -0.1; const q = p.muertos[0]; Object.assign(q, { x: 3, z: 7, sale: 0, vida: 900, vidaMax: 900 }); for (let i = 1; i < 4; i++) p.muertos.push({ ...q, id: p.sigue++, x: 3 + (i - 2) * 1.2, z: 6 });
await m.pasar(0.1, sano); m.clic(0); await m.pasar(0.1, sano); m.clic(0, false); await m.pasar(0.4, sano); assert.ok(yo.z - q.z < 5 && q.vida < 900); paso('el arpón lo trae');
m.clic(2); await m.pasar(0.15, sano); m.clic(2, false); await m.pasar(0.3, sano); assert.ok(p.muertos.filter((z: any) => z.red > 0).length >= 2); paso('la Red los amarra');
const z = q.z; m.tecla('KeyQ'); await m.pasar(0.1, sano); m.tecla('KeyQ', false); await m.pasar(1, sano); assert.ok(q.moja > 0 && q.z < z - 1); paso('la Ola se los lleva y los moja');
}
// El Cafetal: se escoge, las matas tapan, el Reflector delata y La Tulivieja cierra la noche.
if (parte === '8' || !parte) {
if (parte !== '8') j.salir(); Object.assign(j.ajustes, { oficio: 'electricista', companeros: 0, guiada: true, prueba: false }); j.elegir({ mapa: 'plaza', modo: 'noche', dureza: 'tranquila' }); await m.pasar(0.1); m.win.document.querySelector('button.noche').click(); await m.pasar(0.1); for (const t of ['El Cafetal', 'Listo']) { m.boton(t); await m.pasar(0.1); } assert.match(m.texto(), /Noche en El Cafetal/); m.boton('Al cafetal'); await m.pasar(0.4); yo = j.yo; assert.equal(j.mundo.datos.id, 'cafetal');
const p = j.p; yo.clavos = 500; yo.x = 0; yo.z = 14; j.controles.giro = 0; j.controles.alza = -0.3; m.tecla('Digit4'); await m.pasar(0.1); m.tecla('Digit4', false); assert.match(m.texto(), /Reflector/); m.clic(0); await m.pasar(0.3); m.clic(0, false); assert.equal(p.obras.filter((o: any) => o.clase === 'reflector').length, 1); m.clic(2); await m.pasar(0.1); m.clic(2, false); paso('la tecla 4 pone el Reflector');
p.reloj = 2; await m.pasar(1.6, sano); p.cola = [p.cola[0]]; p.sale = 1e9; const q = p.muertos[0]; p.muertos = [Object.assign(q, { clase: 'matojo', x: -9, z: 14, sale: 0, vida: 900, vidaMax: 900, dolio: -999 })]; yo.x = 0; yo.z = 14; j.controles.giro = Math.PI / 2; await m.pasar(0.5, sano); assert.equal(q.oculto, true); j.controles.giro = -Math.PI / 2; await m.pasar(0.6, sano); assert.equal(q.oculto, false); paso('el Matojo es mata mientras lo miras');
p.muertos = []; p.cola = []; p.oleada = 8; p.fase = 'prepara'; p.reloj = 2; p.arma = undefined; yo.ofrece = []; await m.pasar(4, sano); const t = p.muertos.find((z: any) => z.clase === 'tuli'); assert.ok(t, 'sale La Tulivieja'); assert.match(m.texto(), /La Tulivieja/); for (const plan of [1, 2, 3, 4]) { Object.assign(t, { plan, pt: 0, sale: 0 }); await m.pasar(1.8, sano); } await m.pasar(20, () => { sano(); p.cola = []; for (const z of p.muertos) if (z.sale <= 0) { z.vida = Math.min(z.vida, 1); z.quema = 90; z.mal = yo.id; } }, 30); assert.equal(p.fase, 'gana'); await m.pasar(5); assert.equal(j.pantalla, 'fin'); m.boton('Menú'); await m.pasar(0.2); paso('La Tulivieja pelea, cae y amanece');
}
// La Bombera y el Cocinero: la Sirena los llama, la Cortina los saca, la Carnada los junta y revienta, y las dos obras nuevas.
if (parte === '9' || !parte) {
if (parte !== '9') j.salir(); Object.assign(j.ajustes, { companeros: 0, guiada: true, prueba: false }); j.elegir({ mapa: 'plaza', modo: 'noche', dureza: 'tranquila' }); await m.pasar(0.1); m.boton('Bombera'); await m.pasar(0.2); assert.match(m.texto(), /Hacha/); m.boton('A la plaza'); await m.pasar(0.4); yo = j.yo; assert.equal(yo.oficio, 'bombera');
const listos = () => { const p = j.p; p.reloj = 2; return m.pasar(1.6, sano).then(() => { p.cola = [p.cola[0]]; p.sale = 1e9; yo.x = 3; yo.z = 14; j.controles.giro = 0; j.controles.alza = -0.1; const q = p.muertos[0]; p.muertos = [q]; Object.assign(q, { x: 3, z: 8, sale: 0, vida: 900, vidaMax: 900 }); for (let i = 1; i < 4; i++) p.muertos.push({ ...q, id: p.sigue++, x: 3 + (i - 2) * 1.2, z: 7 }); return p; }); };
let p = await listos(); m.clic(2); await m.pasar(0.3, sano); m.clic(2, false); assert.ok(p.muertos.every((z: any) => z.tras === yo.id && z.llama > 0) && yo.escudo > 0); paso('la Sirena los llama a todos');
m.tecla('KeyQ'); await m.pasar(0.2, sano); m.tecla('KeyQ', false); await m.pasar(1.5, sano); assert.ok(p.nubes.some((n: any) => n.clase === 6)); assert.ok(p.muertos.every((z: any) => Math.hypot(z.x - 3, z.z - 14) > 2.6)); paso('la Cortina no los deja entrar');
j.salir(); await m.pasar(0.3); m.boton('Cocinero'); await m.pasar(0.2); assert.match(m.texto(), /Carnada/); m.boton('A la plaza'); await m.pasar(0.4); yo = j.yo; p = j.p; yo.clavos = 500; yo.x = -4; yo.z = 14; j.controles.giro = 0; j.controles.alza = -0.3;
for (const [t, c] of [['Digit5', 'puchero'], ['Digit6', 'trampa']]) { j.controles.giro = c === 'trampa' ? -0.7 : 0.4; m.tecla(t); await m.pasar(0.1); m.tecla(t, false); m.clic(0); await m.pasar(0.3); m.clic(0, false); m.clic(2); await m.pasar(0.1); m.clic(2, false); assert.equal(p.obras.filter((o: any) => o.clase === c).length, 1, c); } paso('las teclas 5 y 6 ponen el Sancocho y la Trampa');
p = await listos(); m.clic(2); await m.pasar(0.4, sano); m.clic(2, false); await m.pasar(1.6, sano); const n = p.nubes.find((q: any) => q.clase === 7); assert.ok(n); assert.ok(p.muertos.every((z: any) => z.tras === -n.id)); m.tecla('KeyQ'); await m.pasar(0.3, sano); m.tecla('KeyQ', false); assert.ok(yo.sazon > 0); await m.pasar(2.4, sano); assert.ok(p.muertos.every((z: any) => z.vida < 900)); paso('se van a la Carnada, y revienta');
}
// La Feria: se escoge en el menú, sus juegos se prenden con el teclado, y El Diablico.
if (parte === '10' || !parte) {
if (parte !== '10') j.salir(); Object.assign(j.ajustes, { oficio: 'electricista', companeros: 0, guiada: true, prueba: false }); j.elegir({ mapa: 'plaza', modo: 'noche', dureza: 'tranquila' }); await m.pasar(0.1); m.win.document.querySelector('button.noche').click(); await m.pasar(0.1); for (const t of ['La Feria', 'Listo']) { m.boton(t); await m.pasar(0.1); } assert.match(m.texto(), /Noche en La Feria/); m.boton('A la feria'); await m.pasar(0.5); yo = j.yo; const p = j.p; assert.equal(p.mundo.datos.id, 'feria');
p.reloj = 2; await m.pasar(1.6, sano); assert.equal(p.fase, 'pelea'); p.cola = [p.cola[0]]; p.sale = 1e9; const base = p.muertos[0]; p.muertos = []; const pon = (x: number, z: number, o = {}) => { const q = { ...base, id: p.sigue++, x, z, sale: 0, vida: 900, vidaMax: 900, ...o }; p.muertos.push(q); return q; };
yo.x = -11.5; yo.z = -5.8; yo.clavos = 60; j.controles.giro = 0; await m.pasar(0.3, sano); assert.match(m.texto(), /Sillas voladoras/); assert.match(m.texto(), /Prender por 25 clavos/); const a = pon(-13.5, -12), c0 = yo.clavos; m.tecla('KeyC'); await m.pasar(0.1); m.tecla('KeyC', false); await m.pasar(1.2, sano); assert.ok(p.juegos[0].t > 0 && yo.clavos < c0 && a.vida < 900); assert.match(m.texto(), /¡Prendido!/); await m.pasar(11, sano, 30); assert.match(m.texto(), /Vuelve en \d+/); paso('las sillas se prenden con la C, barren y después se enfrían');
p.muertos = []; yo.x = 0; yo.z = 12; const g = pon(0, 5, { clase: 'globero', globos: 3 }), t = pon(3, 5, { clase: 'tamborero' }); await m.pasar(0.6, sano); assert.equal(g.globos, 3); g.globos = 0; g.aturde = 60; await m.pasar(0.6, sano); assert.ok(t.vida > 0); paso('el Globero y el Tamborero salen y se mueven');
p.muertos = []; for (const plan of [1, 2, 3, 4]) { const d = pon(0, 5, { clase: 'diablico', plan, pt: 0, giro: Math.PI, vida: 1e5, vidaMax: 1e5, descansa: 999 }); await m.pasar(2.4, sano); if (plan === 2 || plan === 3) assert.ok(p.nubes.some((n: any) => n.clase === 8), 'deja candela'); assert.ok(d.vida > 0); p.muertos = []; } assert.ok(j.hud.jefe === null || j.hud.jefe.nombre === 'El Diablico'); paso('El Diablico hace sus cuatro jugadas');
}
// Ganas de volver: la noche del día, un logro con su traje, el cuaderno y el cierre de los cuatro mapas.
if (parte === '11' || !parte) {
if (parte !== '11') { j.salir(); j.borrarProgreso(); } Object.assign(j.ajustes, { oficio: 'herrera', companeros: 0, guiada: true, prueba: false }); j.elegir({ mapa: 'plaza', modo: 'noche', dureza: 'tranquila' }); await m.pasar(0.1); const toca = (t: string) => { const b = [...m.win.document.querySelectorAll('button')].filter((q: any) => q.textContent.trim().startsWith(t)).at(-1) as any; assert.ok(b, 'botón ' + t); b.click(); };
const era = JSON.stringify([j.ajustes.oficio, j.ajustes.mapa, j.ajustes.modo, j.ajustes.dureza, j.ajustes.companeros]); toca('La de hoy'); await m.pasar(0.1); assert.match(m.texto(), /Es la misma noche para todo el mundo/); m.boton('Jugar la de hoy'); await m.pasar(0.4); assert.equal(j.pantalla, 'jugando'); const s = j.p.semilla, o = j.yo.oficio; j.p.reloj = 2; await m.pasar(1); j.p.farol.vida = 0; await m.pasar(3.5); assert.equal(j.fin.dia, true); assert.ok(j.fin.logros.includes('dia')); assert.match(m.texto(), /La de hoy/); m.boton('La misma otra vez'); await m.pasar(0.3); assert.equal(j.p.semilla, s); assert.equal(j.yo.oficio, o); j.salir(); await m.pasar(0.2);
assert.equal(JSON.stringify([j.ajustes.oficio, j.ajustes.mapa, j.ajustes.modo, j.ajustes.dureza, j.ajustes.companeros]), era); assert.match(m.texto(), /Ya la jugaste/); paso('la noche del día se juega, se repite igual y al salir vuelve lo tuyo');
for (const mapa of ['puerto', 'cafetal', 'feria']) for (const d of ['tranquila']) j.progreso.marcas[`${mapa}:noche:${d}`] = { llego: 8, gano: 1, veces: 1 }; m.boton('A la plaza'); await m.pasar(0.4); yo = j.yo; j.p.oleada = 8; j.p.reloj = 2; await m.pasar(9, sano); await m.pasar(60, () => { sano(); for (const q of j.p.muertos) if (q.sale <= 0) { q.vida = Math.min(q.vida, q.clase === 'pala' ? 40 : 1); q.quema = 90; q.mal = yo.id; } }, 20); assert.equal(j.pantalla, 'fin'); assert.equal(j.fin.gana, true);
for (const k of ['amanece', 'pala', 'mapas']) assert.ok(j.fin.logros.includes(k), k); assert.match(m.texto(), /El pueblo descansa/); m.boton('Seguir'); await m.pasar(0.2); assert.match(m.texto(), /Sin entierro/); assert.match(m.texto(), /Traje: De entierro/); paso('gana, completa los cuatro mapas, sale el cierre y después los logros');
m.boton('Taller'); await m.pasar(0.1); toca('Ropa'); await m.pasar(0.3); toca('Marea'); await m.pasar(0.1); assert.match(m.texto(), /Se gana así: Tumba a El Capitán/); assert.equal(j.p.jugadores.find((q: any) => q.oficio === 'herrera').equipo.ropa?.traje, 'marea'); assert.equal(j.progreso.hoja.ropa.herrera.traje, ''); toca('De entierro'); await m.pasar(0.2); assert.equal(j.progreso.hoja.ropa.herrera.traje, 'entierro'); m.boton('Listo'); await m.pasar(0.1); m.boton('Menú'); await m.pasar(0.2); assert.equal(j.p.jugadores[0].equipo.ropa.traje, 'entierro'); paso('se prueba lo que no tiene, se pone lo ganado y se ve puesto');
m.boton('Cuaderno'); await m.pasar(0.1); assert.match(m.texto(), /Logros \d+ de 30/); toca('Muertos'); await m.pasar(0.3); toca('Don Pala'); await m.pasar(0.5); assert.match(m.texto(), /Enterró a medio pueblo/); assert.equal(j.p.muertos[0].clase, 'pala'); toca('???'); await m.pasar(0.3); assert.match(m.texto(), /Todavía no lo conoces/); m.boton('Listo'); await m.pasar(0.2); assert.equal(j.p.muertos.length, 0); m.boton('A la plaza'); await m.pasar(0.4); assert.equal(j.pantalla, 'jugando'); assert.equal(j.yo.equipo.ropa.traje, 'entierro'); paso('el cuaderno enseña a los que ya conoce y se sale a jugar con la ropa puesta');
}
// Cualquier aparato: el control en los menús, menos cuadros, gráficos que bajan solos, una mano y la letra grande.
if (parte === '12' || !parte) {
if (parte !== '12') j.salir(); Object.assign(j.ajustes, { oficio: 'herrera', companeros: 0, guiada: true, prueba: false, con: 'solo' }); j.elegir({ mapa: 'plaza', modo: 'noche', dureza: 'tranquila' }); await m.pasar(0.1);
const proto = m.win.HTMLElement.prototype, rect = proto.getBoundingClientRect; proto.getBoundingClientRect = function () { const i = [...m.win.document.querySelectorAll('button, input, select, textarea')].indexOf(this); return { left: 0, top: i * 50, width: 100, height: 44, right: 100, bottom: i * 50 + 44 }; }; m.win.getComputedStyle = () => ({ visibility: 'visible', paddingTop: '0' }); (globalThis as any).getComputedStyle = m.win.getComputedStyle;
const mando = { mapping: 'standard', axes: [0, 0, 0, 0], buttons: [...Array(17)].map(() => ({ pressed: false, value: 0 })) }; m.win.navigator.getGamepads = () => [mando]; const pulsa = async (i: number) => { mando.buttons[i].pressed = true; await m.pasar(0.1); mando.buttons[i].pressed = false; await m.pasar(0.1); }, tiene = () => m.win.document.activeElement?.textContent.trim() as string;
await pulsa(13); assert.equal(j.aparato, 'control'); assert.equal(tiene(), 'A la plaza'); await pulsa(13); assert.match(tiene(), /^Taller/); await pulsa(0); assert.equal(j.taller, true); await pulsa(5); assert.match(m.texto(), /El de siempre/); await pulsa(1); assert.equal(j.taller, false); for (let i = 0; i < 9 && tiene() !== 'A la plaza'; i++) await pulsa(12); assert.equal(tiene(), 'A la plaza'); await pulsa(0); await m.pasar(0.2); assert.equal(j.pantalla, 'jugando'); yo = j.yo; assert.ok(yo.esquive <= 0); await pulsa(9); assert.equal(j.pantalla, 'pausa'); await pulsa(1); assert.equal(j.pantalla, 'jugando'); m.win.navigator.getGamepads = () => []; proto.getBoundingClientRect = rect; paso('con el control se abre el taller, se cambia de hoja, se vuelve, se sale a la plaza y se pausa');
j.ajustes.ahorra = true; let c = j.cuadro; await m.pasar(1); assert.ok(Math.abs(j.cuadro - c - 30) < 3, `${j.cuadro - c} cuadros`); j.ajustes.ahorra = false; c = j.cuadro; await m.pasar(1); assert.ok(j.cuadro - c > 55); paso('ahorrar dibuja la mitad de los cuadros');
j.ajustes.calidad = 'auto'; j.medida.nivel = 'alta'; for (let i = 0; i < 4; i++) await m.pasar(8, sano, 15); assert.equal(j.medida.nivel, 'minima'); j.ajustes.calidad = 'media'; j.guardar(); assert.equal(j.medida.nivel, 'media'); paso('si le cuesta, los gráficos bajan solos hasta lo mínimo');
j.ajustes.unaMano = true; j.p.reloj = 2; const b = yo.bajas; for (let i = 0; i < 30 && yo.bajas < b + 3; i++) await m.pasar(1, () => { sano(); const q = j.p.muertos.find((z: any) => z.sale <= 0); if (q && Math.hypot(q.x - yo.x, q.z - yo.z) > 2) { yo.x = q.x + 1.4; yo.z = q.z; } }); assert.ok(yo.bajas >= b + 3, `bajas ${yo.bajas}`); j.ajustes.unaMano = false; paso('con una mano la mirada busca y pega sola');
j.ajustes.letra = true; await m.pasar(0.1); assert.match(m.win.document.querySelector('.capa').getAttribute('style') ?? '', /^$|scale/); j.ajustes.letra = false; j.salir(); await m.pasar(0.1);
}
assert.deepEqual(m.errores, []); assert.equal(m.gl.getError(), 0);
paso('sin errores de WebGL ni promesas rotas');
process.exit(0);
