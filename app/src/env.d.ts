/** Versión de la app (sale de package.json al construir). */
declare const __APP_VERSION__: string;

/** Las imágenes se importan como su dirección final. */
declare module '*.webp' {
  const url: string;
  export default url;
}
