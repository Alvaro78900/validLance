import type { WritableStorage } from '../classic/bridge';

/** Un almacén como `localStorage` pero que solo vive en la memoria: al cerrar no queda nada. */
export function memoryStorage(
  data: Readonly<Record<string, string>> = {},
  memory = new Map<string, string>(),
): WritableStorage {
  for (const [key, value] of Object.entries(data)) memory.set(key, value);
  return {
    get length() {
      return memory.size;
    },
    key: (i) => [...memory.keys()][i] ?? null,
    getItem: (key) => memory.get(key) ?? null,
    setItem: (key, value) => {
      memory.set(key, value);
    },
    removeItem: (key) => {
      memory.delete(key);
    },
  };
}
