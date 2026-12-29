# Cómo está Zadkira · 29 dic 2026

**Versión 0.10.** Cuatro mapas, seis clases con tres armas cada una, taller, tres modos (Noche, Desvelo y Procesión), tres dificultades, guía de la primera campanada, teclas a gusto, noche a medias y copia de lo ganado. No está publicado: se juega compilándolo o en una página privada de prueba.

## Dónde está cada cosa
- `src/nucleo/armas.ts` armas, modificaciones y árbol, en datos · `pelea.ts` cómo se usan · `progreso.ts` hierro, experiencia y taller · `jefe.ts` los cuatro jefes · `juegos.ts` los de la Feria · `mundo.ts` los cuatro mapas y `MAPAS` · `modos.ts` modos, dificultades y las campanadas de Desvelo · `procesion.ts` la ruta, el vecino, cargar y alzar el farol, los altares. `p.farol` dice dónde está el farol en todos los modos.
- `src/juego/musica.ts` los temas, en datos · `sonido.ts` fabrica y toca todo · `herramientas/oir.ts` mide la mezcla o la guarda en un WAV.
- `src/juego/guia.ts` pasos de la guía · `noche.ts` guardar y seguir · `marcha.ts` lo que se ve de la Procesión · `ruedo.ts` lo que se mueve en la Feria · `teclas.ts` teclas · `ajustes.ts` lo guardado y la copia.
- `src/motor/plaza.ts`, `puerto.ts`, `cafetal.ts` y `feria.ts` visten cada mapa · `figuras.ts` moldes · `animar.ts` poses según el arma.
- `src/interfaz/Taller.svelte` el taller. «Abrir todo para probar» usa un progreso aparte (`ajustes.prueba`): quitarlo antes de publicar.

## Probado
- 301 pruebas: reglas, cada arma, cada modificación, cada rama del árbol, los cuatro mapas, los cuatro jefes, los juegos de la Feria, las cuatro noches seguidas, taller, guardado roto, acomodo de 320 px a 4K, red y salas.
- El juego compilado sin navegador, en diez partes: noche completa, Don Pala, taller más Puerto más El Capitán, Desvelo, la guía con la noche guardada, la Procesión, el Pescador, el Cafetal, la Bombera con el Cocinero, y la Feria. También con toques de mentira en 360×640.
- Dos juegos compilados contra el servidor local: mapa escogido, arma y modificaciones de cada quien, sala por código y fila; en Procesión, uno carga el farol y el otro lo ve en sus manos.
- Red mala simulada (más de 200 ms de ida y vuelta, con tembleque): sin brincos, 2 cm de corrección media.
- En navegadores de verdad (GitHub, sin tarjeta gráfica): Chromium, Firefox y WebKit abren en menos de 1,3 s, todo cabe de 320 a 1280 px, se camina y se pelea.
- Peso: 186 KB comprimidos, una sola página.

## Sin probar
- Un teléfono de verdad y la fluidez con tarjeta gráfica. Los toques en WebKit: ese navegador de prueba no los fabrica.
- El sonido: nadie lo ha oído. Está medido (afinación, volumen parejo, que no sature, voces distintas), pero falta saber si gusta.
- El Worker y los Durable Objects en Cloudflare: nunca desplegados.
- Dificultad y precios del taller con gente: solo se midió con compañeros automáticos. Solos y con el arma sin mejorar: en Tranquila casi siempre, en Normal pocas veces (llegan a la campanada 6 o 7 de 8) y en Brava casi nunca; con curandera en pareja, casi todas. En Procesión, con el arma sin mejorar: Tranquila casi siempre, Normal según la clase, Brava pocas veces.

## Lo que sigue
La etapa que toca en `docs/PLAN.md`. Para encender las salas, con el sí del dueño: agregar `cf`, `@cloudflare/vite-plugin` y `build:cf` como en Noctara, cambiar `servidor/cf.d.ts` por los tipos oficiales, poner la dirección en la etiqueta `zadkira:servidor` y desplegar.
