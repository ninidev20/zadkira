# Zadkira

Juego de zombis en 3D con pixel art, por oleadas, de NiniDev20. Abre al instante en el navegador (unos 190 KB). Svelte 5, TypeScript y WebGL propio. Licencia AGPL-3.0.

```sh
bun install
bun run dev        # jugar mientras se programa
bun run test       # reglas, pantallas y red
bun run check      # tipos
bun run build      # dist/index.html, una sola página
bun run humo 1     # el juego compilado, sin navegador (partes 1 a 11)
bun run navegador chromium  # en un navegador de verdad, si tienes Playwright
bun run build:cf   # lo que iría a Cloudflare: la página en /zadkira/ y su servidor
bun run sitio      # eso mismo andando en tu máquina, en http://localhost:8790/zadkira/ (con SALAS=si, con salas)
bun run servidor   # dist/ y salas en http://localhost:8787, abrir con #local-8787
```

`src/nucleo` reglas · `src/motor` 3D · `src/juego` controles, efectos y sonido · `src/interfaz` pantallas · `src/red` y `servidor` jugar juntos · `herramientas` mediciones y fotos.

Qué falta y en qué orden: [docs/PLAN.md](docs/PLAN.md). Cómo está hoy: [HANDOFF.md](HANDOFF.md). Palabras: [GLOSSARY.md](GLOSSARY.md).

El nombre del juego vive en un solo sitio: `src/nombre.ts` (y el título de `index.html`).
