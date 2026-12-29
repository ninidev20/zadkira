# Zadkira: especificación

**Problema:** Pumzaka tiene zombis dentro de un shooter. Hace falta un juego propio donde preparar, pelear cerca y aguantar sea lo principal.

**Solución:** una noche de ocho campanadas en una plaza. Cuidas un farol, no solo tu vida.

## Historias
1. Entro y en un toque ya estoy jugando, sin registrarme.
2. Escojo una clase con su papel, su arma y su mapa.
3. Entre campanadas veo por dónde vienen y pongo obras.
4. Cada campanada me deja escoger una de tres mejoras.
5. Al final sale un jefe que avisa sus golpes en el piso.
6. Si pierdo, sé por qué, y con un toque vuelvo a empezar.
7. Juego con amigos por enlace o con desconocidos por la fila, cuando se encienda.

8. Con lo que gano compro otra arma, la subo y la modifico, y se nota al jugar.
9. Mi clase crece como yo escojo, y puedo arrepentirme.
10. En un equipo, cada quien hace algo que los otros no.
11. Escojo dónde, cómo y qué tan difícil, y veo mi marca ahí.
12. La primera vez, el juego me enseña mientras juego, sin apurarme.
13. Si cierro la pestaña, sigo la noche donde iba.
14. En Desvelo llego lo más lejos que pueda, y puedo terminar cuando quiera sin perder lo ganado.
15. En Procesión acompaño al farol por el pueblo, y puedo llevarlo yo.

## Decisiones técnicas
- Motor propio en WebGL 1, sin bibliotecas 3D. Todo se dibuja con código: cero descargas de arte. Texturas pixel art sin suavizar.
- El núcleo (`src/nucleo`) no sabe de pantallas ni de redes y es repetible con la misma semilla. Corre igual en el navegador, en las pruebas y en el servidor.
- 60 tics por segundo. En línea, una foto cada 3 tics; se pega donde uno vio al muerto, hasta medio segundo atrás.
- El acomodo de la pantalla es una cuenta (`src/juego/acomodo.ts`), para probar sin navegador que nada se monte.

- Armas, modificaciones y ramas son datos (`armas.ts`); un arma nueva de un tipo que ya existe no pide código nuevo de pelea.
- Lo que trae cada campanada de Desvelo sale de la semilla (`modos.ts`): el navegador y el servidor arman lo mismo sin contárselo.
- El servidor corrige equipos imposibles (`equipoSano`), y lo guardado en el navegador se lee sin creerle (`progresoSano`).

## Fuera de esta versión
Cobro, cuentas, marcador, chat y lo que falta en el plan.

## Pruebas
`bun run test` (reglas, acomodo de 320 px a 4K, red y salas), `bun run humo 1`, `humo 2`, `humo 3`, `humo 4` y `humo 5` (el juego compilado de punta a punta), `pruebas/enlinea.humo.mts` (dos juegos contra el servidor local), `bun run red-falsa 80 25` (red mala), `bun run parejo` (equilibrio), `bun run armas` y `bun run vista` (fotos para revisar). En GitHub, `pruebas/navegador.mts` lo abre y lo juega en Chromium, Firefox y WebKit.
