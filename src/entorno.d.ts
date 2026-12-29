/** La pone vite: verdadero en la página de probar, falso en la que va al sitio. */
declare const __PRIVADA__: boolean | undefined;
/** Las imágenes van dentro de la página, como texto. */
declare module '*.webp' { const url: string; export default url; }
