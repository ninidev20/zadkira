# Cómo está Zadkira · 28 dic 2026

**Versión 0.2.** Dos mapas (La Plaza con Don Pala, El Puerto con El Capitán), tres clases con tres armas cada una, taller, 12 modificaciones, 27 mejoras de árbol, 8 campanadas por mapa, 3 obras y 25 mejoras de la noche. No está publicado: se juega compilándolo o en una página privada de prueba.

## Dónde está cada cosa
- `src/nucleo/armas.ts` armas, modificaciones y árbol, en datos · `pelea.ts` cómo se usan · `progreso.ts` hierro, experiencia y taller · `jefe.ts` los dos jefes · `mundo.ts` los dos mapas y `MAPAS`.
- `src/motor/plaza.ts` y `puerto.ts` visten cada mapa · `figuras.ts` moldes · `animar.ts` poses según el arma.
- `src/interfaz/Taller.svelte` el taller. «Abrir todo para probar» usa un progreso aparte (`ajustes.prueba`): quitarlo antes de publicar.

## Probado
- 152 pruebas: reglas, cada arma, cada modificación, cada rama del árbol, los dos mapas, El Capitán, taller, guardado roto, acomodo de 320 px a 4K, red y salas.
- El juego compilado sin navegador, en tres partes: noche completa, Don Pala, y taller más Puerto más El Capitán. También con toques de mentira en 360×640.
- Dos juegos compilados contra el servidor local: mapa escogido, arma y modificaciones de cada quien, sala por código y fila.
- Red mala simulada (más de 200 ms de ida y vuelta, con tembleque): sin brincos, 2 cm de corrección media.
- Peso: 124 KB comprimidos, una sola página.

## Sin probar
- Navegador real, teléfono real, Firefox en Fedora y Safari. Lo 3D se vio con WebGL por software; las pantallas, dibujadas en papel con WeasyPrint.
- El sonido: nadie lo ha oído.
- El Worker y los Durable Objects en Cloudflare: nunca desplegados.
- Dificultad y precios del taller con gente: solo se midió con compañeros automáticos. Solos y con el arma sin mejorar ganan de 0 a 3 noches de 6; con curandera en pareja, casi todas.

## Lo que sigue
La etapa que toca en `docs/PLAN.md`. Para encender las salas, con el sí del dueño: agregar `cf`, `@cloudflare/vite-plugin` y `build:cf` como en Noctara, cambiar `servidor/cf.d.ts` por los tipos oficiales, poner la dirección en la etiqueta `zadkira:servidor` y desplegar.
