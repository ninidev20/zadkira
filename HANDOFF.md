# Cómo está Zadkira · 29 dic 2026

**Versión 0.15.** Cada clase se juega de mujer o de hombre y construye tres cosas que solo ella hace; lo puesto se recoge y se mueve. En español e inglés. Tiene treinta logros, ropa, la noche del día, el cuaderno, un final, y ayudas para jugar en cualquier aparato (letra grande, colores, una mano, menús con control, menos batería). Se juega solo, con amigos o con gente al azar, y se escoge en el menú; las salas están encendidas. Cuatro mapas, seis clases con tres armas cada una, taller, tres modos (Noche, Desvelo y Procesión), tres dificultades, guía de la primera campanada, teclas a gusto, noche a medias y copia de lo ganado. Se publica en ninidev20.dev/zadkira, en pruebas.

## Dónde está cada cosa
- `src/nucleo/obras.ts` poner, recoger, topes y lo que hace cada obra; sus números, en `datos.ts` · `src/motor/obras.ts` cómo se ven · `herramientas/obras.mts` y `herramientas/doce.mts` les toman fotos (las obras; las doce figuras a distancia de juego), después de `bun run build`.
- `src/nucleo/armas.ts` armas, modificaciones y árbol, en datos · `pelea.ts` cómo se usan · `progreso.ts` hierro, experiencia y taller · `jefe.ts` los cuatro jefes · `juegos.ts` los de la Feria · `mundo.ts` los cuatro mapas y `MAPAS` · `modos.ts` modos, dificultades y las campanadas de Desvelo · `procesion.ts` la ruta, el vecino, cargar y alzar el farol, los altares. `p.farol` dice dónde está el farol en todos los modos.
- `src/juego/musica.ts` los temas, en datos · `sonido.ts` fabrica y toca todo · `herramientas/oir.ts` mide la mezcla o la guarda en un WAV · `herramientas/toma.mts` graba video del juego sin navegador, para reels y clips.
- `src/juego/guia.ts` pasos de la guía · `noche.ts` guardar y seguir · `marcha.ts` lo que se ve de la Procesión · `ruedo.ts` lo que se mueve en la Feria · `teclas.ts` teclas · `ajustes.ts` lo guardado y la copia.
- `src/motor/plaza.ts`, `puerto.ts`, `cafetal.ts` y `feria.ts` visten cada mapa · `figuras.ts` moldes · `animar.ts` poses según el arma.
- `src/idioma/` y `herramientas/traducir.ts` el inglés. Se escribe en español y `pruebas/idioma.test.ts` dice qué falta traducir. Una frase con datos se escribe junta (`Quedan ${n}`), no por pedazos.
- `src/interfaz/Taller.svelte` el taller. «Abrir todo para probar» usa un progreso aparte (`ajustes.prueba`): quitarlo antes de publicar.

## Probado
- 396 pruebas: reglas, cada arma, cada modificación, cada rama del árbol, los cuatro mapas, los cuatro jefes, los juegos de la Feria, las cuatro noches seguidas, taller, guardado roto, acomodo de 320 px a 4K, red y salas.
- El juego compilado sin navegador, en catorce partes: noche completa, Don Pala, taller más Puerto más El Capitán, Desvelo, la guía con la noche guardada, la Procesión, el Pescador, el Cafetal, la Bombera con el Cocinero, la Feria, y la noche del día con los logros, la ropa y el cierre. las ayudas para cada aparato, todo en inglés sin una palabra en español, y la demo con la compra y la cuenta contra un sitio de mentira. También con toques de mentira en 360×640.
- Lo que iría al sitio, compilado (`bun run build:cf`) y corriendo sobre el motor de Cloudflare en una máquina local (`bun run sitio`): la página en /zadkira/, la fila, la sala por código y llegar a mitad de la noche, con dos juegos a la vez.
- Dos juegos compilados contra el servidor local: mapa escogido, arma y modificaciones de cada quien, sala por código, fila, llegar tarde y señas; en Procesión, uno carga el farol y el otro lo ve en sus manos.
- Red mala simulada (más de 200 ms de ida y vuelta, con tembleque): sin brincos, 2 cm de corrección media.
- En navegadores de verdad (GitHub, sin tarjeta gráfica): Chromium, Firefox y WebKit abren en menos de 1,3 s, todo cabe de 320 a 1280 px, se camina y se pelea.
- Peso: 239 KB comprimidos, una sola página.

## Sin probar
- Un teléfono de verdad y la fluidez con tarjeta gráfica. Los toques en WebKit: ese navegador de prueba no los fabrica.
- El sonido: nadie lo ha oído. Está medido (afinación, volumen parejo, que no sature, voces distintas), pero falta saber si gusta.
- Entre casas distintas, con internet de verdad, nadie ha jugado. En vivo sí se encontraron dos navegadores por código y en la fila, los dos en la misma máquina (`pruebas/envivo.mts`, 29 dic).
- Un control de verdad: los botones se han probado de mentira.
- Dificultad y precios del taller con gente: solo se midió con compañeros automáticos. Solos y con el arma sin mejorar: en Tranquila casi siempre, en Normal 6 de cada 10 noches (antes de la 0.11.2 eran 2 de cada 10, y en otro juego de la casa al dueño le pareció que Normal castigaba mucho °) y en Brava casi nunca; con curandera en pareja, casi todas. En Procesión, con el arma sin mejorar: Tranquila casi siempre, Normal según la clase, Brava pocas veces.

## Publicar
El dueño dio el sí el 28 dic 2026: en ninidev20.dev/zadkira, en pruebas, completa y gratis por ahora, con las salas encendidas. El cobro sigue sin su sí.

En la cuenta de Cloudflare de NiniDev20, **Workers & Pages → Create → Import a repository**, y escoger `ninidev20/zadkira`:

| Campo | Valor |
|---|---|
| Nombre del Worker | `zadkira` |
| Rama de producción | `main` |
| Build command | `bun run build:cf` |
| Deploy command | `bunx cf deploy --prebuilt` |

No lleva variables ni secretos: la dirección, las salas y el freno están en `cloudflare.config.ts`. Desde ahí, cada fusión a `main` se publica sola; al publicar se cortan las salas abiertas, y quien jugaba puede volver con el mismo enlace.

Las salas se apagan poniendo `SALAS = false` en `publicar.ts`. La copia del sitio sale sin «Abrir todo para probar». `trustedDependencies` va vacío para que Cloudflare no intente compilar `gl`, que solo hace falta en las pruebas de uno (`bun install` y después `cd node_modules/gl && npx prebuild-install`).

### La demo y la compra
En ninidev20.dev el juego va de **demo**, y completo para quien lo tenga en su cuenta (`juegos` en `/cuenta/api/yo`). Fuera de `/zadkira` (la página suelta, la vista previa) va completo. Todo está en `src/juego/tienda.ts`: qué trae la demo (`DEMO`) y qué se dice mientras no se vende (`PRONTO`: sin precio y sin botón). La fila de gente al azar junta a todos en los mapas de `DE_GENTE` (`publicar.ts`), para que nadie quede fuera.
La compra está hecha y apagada. Se enciende en el repo ninidev20.dev, en `catalogo.ts`, dándole `venta` a Zadkira, y **espera el sí del dueño**. El servidor de salas no revisa quién compró: el candado está en el navegador.

Para probarlo en tu máquina: `bun run build:cf`, `bun run sitio` y abrir http://localhost:8790/zadkira/ en dos ventanas.

## Lo que sigue
La etapa que toca en `docs/PLAN.md`.
