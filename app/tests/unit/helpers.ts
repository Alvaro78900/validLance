import type { StorageLike } from '../../src/storage/legacy';

/** Un localStorage falso para las pruebas. */
export class FakeStorage implements StorageLike {
  private readonly map = new Map<string, string>();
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
    this.map.set(key, value);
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
