// Versión ligera de los datos de Estrategia: solo lo que Compite necesita para leer la idea
// (modelos con sus estructuras de precio, nombres de estructura y plantillas de oficio).
// Así Compite no descarga todos los datos de Estrategia (clientes tipo, pruebas, fuentes…).
//
// La escribe extraer-estrategia.mjs. También se puede rehacer desde el archivo completo ya generado:
// `node --experimental-strip-types scripts/clasica/estrategia-ligera.mjs` (desde app/).
import { writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as prettier from 'prettier';

const OUT = fileURLToPath(new URL('../../src/data/estrategia-lite.generated.ts', import.meta.url));

/** Se queda con los campos que usa la lectura de la idea. */
export function liteOf(est) {
  const pick = (obj, keys) =>
    Object.fromEntries(keys.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));
  const map = (rec, keys) => Object.fromEntries(Object.entries(rec).map(([id, v]) => [id, pick(v, keys)]));
  return {
    MODELS: est.MODELS.map((m) => pick(m, ['id', 'n', 'st'])),
    STRUCTS: map(est.STRUCTS, ['m', 'n']),
    PRESETS: map(est.PRESETS, ['m', 'st', 'n', 't']),
  };
}

export async function writeLite(est) {
  const body = `// Generado por scripts/clasica/estrategia-ligera.mjs a partir de los datos de Estrategia de la clásica.
// No lo edites a mano: si cambia la clásica, vuelve a generarlo.
import type { EstrategiaLite } from './estrategia.types';

export const EST_LITE: EstrategiaLite = ${JSON.stringify(liteOf(est))};
`;
  const config = (await prettier.resolveConfig(OUT)) ?? {};
  writeFileSync(OUT, await prettier.format(body, { ...config, filepath: OUT }));
  console.log(`Escrito ${OUT}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { EST_DATA } = await import('../../src/data/estrategia.generated.ts');
  await writeLite(EST_DATA);
}
