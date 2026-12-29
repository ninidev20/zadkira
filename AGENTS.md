# Para quien programe aquí
- Todo en español de Panamá: código, comentarios, textos y commits. Tabulaciones. Bun.
- El núcleo no importa nada de pantalla, red ni navegador, y solo usa `Azar`, nunca `Math.random`.
- Carga instantánea: `bun run build` falla si la página pasa de 300 KB comprimida. Nada de descargar arte.
- Un tamaño o botón nuevo pasa por `acomodo.ts` y su prueba (320, 360 y 390 px, y acostado).
- Si cambia lo que viaja, sube `VERSION` en `src/red/cable.ts`.
- Todo el arte y el sonido salen de código de este repo: no se copia ni se descarga nada ajeno.
- `publicar.ts` tiene el interruptor de las salas. En `cloudflare.config.ts` los `import` de aquí llevan `.ts`: lo abre Node tal cual.
- Desplegar, encender las salas y cobrar esperan el sí del dueño.
- Antes de decir listo: `test`, `build:cf` (deja los tipos que usa `check`), `check`, `build`, `humo 1` a `humo 10` y las pruebas en navegador de GitHub.
