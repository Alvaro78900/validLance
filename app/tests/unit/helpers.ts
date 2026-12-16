import type { WritableStorage } from '../../src/classic/bridge';

/** Un localStorage falso para las pruebas. `failOn`: clave cuya escritura falla (como sin espacio). */
export class FakeStorage implements WritableStorage {
  private readonly map = new Map<string, string>();
  failOn: string | null = null;
  constructor(initial: Record<string, string> = {}) {
    for (const [k, v] of Object.entries(initial)) this.map.set(k, v);
  }
  get length(): number {
    return this.map.size;
  }
  key(index: number): string | null {
    return [...this.map.keys()][index] ?? null;
  }
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    if (key === this.failOn) throw new DOMException('Sin espacio', 'QuotaExceededError');
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
  snapshot(): Record<string, string> {
    return Object.fromEntries(this.map);
  }
}

let counter = 0;
/** Nombre de base de datos distinto en cada prueba, para que no se mezclen. */
export function freshDbName(): string {
  counter += 1;
  return `validlance-test-${String(counter)}-${String(Date.now())}`;
}

export const PANEL_V5 = JSON.stringify({
  ver: '5',
  view: 'hub',
  theme: 'dark',
  mdl: { id: 'saas', sub: '', custom: '', base: '', at: 1 },
  idea: {
    name: 'Café en bici',
    pitch: 'Café de especialidad repartido en bici',
    audience: 'Oficinas del centro',
    sector: 'hosteleria',
  },
  me: { v: 1, name: 'Lucía', occ: 'estudiante' },
});
