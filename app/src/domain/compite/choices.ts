/**
 * Lo que eliges dentro del informe de Compite, con el formato exacto de la clásica:
 * hitos hechos (`compite.road`), prioridades con estrella (`compite.star`), propuestas aplicadas
 * (`compite.adopt`), el competidor que miras (`compite.sel`) y los que añades tú (`compite.rivals`).
 * Funciones puras: reciben el panel y devuelven el panel nuevo.
 */
import { isRecord, type PanelObject } from '../../classic/panel';
import { listAt, recordAt } from '../../classic/state';
import type { UserRival } from './market';

export type ChoiceList = 'road' | 'star' | 'adopt';

/** Como mucho 4 competidores tuyos en el mapa (igual que la clásica). */
export const MAX_RIVALS = 4;

type Section = Readonly<Record<string, unknown>>;

const compiteOf = (panel: PanelObject): Section => recordAt(panel, 'compite');
const withCompite = (panel: PanelObject, change: Section): PanelObject => ({
  ...panel,
  compite: { ...compiteOf(panel), ...change },
});

/** Las marcas de una lista (`{ id: true }`): solo cuentan las que valen `true`. */
export function choicesOf(rawPanel: PanelObject | null, list: ChoiceList): Record<string, boolean> {
  const value = rawPanel ? compiteOf(rawPanel)[list] : null;
  if (!isRecord(value)) return {};
  return Object.fromEntries(
    Object.entries(value)
      .filter(([, on]) => on === true)
      .map(([id]) => [id, true]),
  );
}

/** Marca o desmarca: si estaba, se quita la clave (como `delete` en la clásica); si no, vale `true`. */
export function withToggled(panel: PanelObject, list: ChoiceList, id: string): PanelObject {
  const current = recordAt(compiteOf(panel), list);
  const next = current[id]
    ? Object.fromEntries(Object.entries(current).filter(([key]) => key !== id))
    : { ...current, [id]: true };
  return withCompite(panel, { [list]: next });
}

/** El competidor que miras en el mapa (`compite.sel`), o `null`. */
export function selectedRival(rawPanel: PanelObject | null): string | null {
  const sel = rawPanel ? compiteOf(rawPanel)['sel'] : null;
  return typeof sel === 'string' && sel ? sel : null;
}

/** Pulsar un círculo: lo selecciona, o lo deselecciona si ya lo estaba. */
export function withSelected(panel: PanelObject, id: string): PanelObject {
  return withCompite(panel, { sel: selectedRival(panel) === id ? null : id });
}

export interface NewRival {
  readonly name: string;
  /** Precio de 0 (barato) a 10 (caro). */
  readonly x: number;
  /** Especialización de 0 (estándar) a 10 (a medida); la clásica pone 5 si no lo dices. */
  readonly y?: number;
  /** Cuota aproximada, en %. */
  readonly share: number;
}

export type RivalProblem = 'name' | 'full';

/** Por qué no se puede añadir (nombre vacío o ya hay 4), o `null` si se puede. */
export function rivalProblem(panel: PanelObject | null, rival: NewRival): RivalProblem | null {
  if (!cleanName(rival.name)) return 'name';
  return listAt(panel ? compiteOf(panel) : {}, 'rivals').length >= MAX_RIVALS ? 'full' : null;
}

const cleanName = (name: string): string => name.replace(/\s+/g, ' ').trim();

/** Añade tu competidor (queda seleccionado), como `eco-form` en la clásica. */
export function withRival(panel: PanelObject, rival: NewRival, id: string): PanelObject {
  if (rivalProblem(panel, rival)) return panel;
  const entry: UserRival = {
    id,
    name: cleanName(rival.name).slice(0, 40),
    x: rival.x,
    y: rival.y ?? 5,
    share: rival.share,
  };
  return withCompite(panel, { rivals: [...listAt(compiteOf(panel), 'rivals'), entry], sel: id });
}

/** Quita uno de tus competidores (y la selección, si era ese). */
export function withoutRival(panel: PanelObject, id: string): PanelObject {
  const rivals = listAt(compiteOf(panel), 'rivals').filter((r) => !(isRecord(r) && r['id'] === id));
  return withCompite(panel, {
    rivals,
    ...(selectedRival(panel) === id ? { sel: null } : {}),
  });
}

/** Un identificador nuevo como el de la clásica («u» + la hora en base 36). */
export const rivalId = (now: number = Date.now()): string => `u${now.toString(36)}`;

export interface RivalChange {
  readonly x?: number;
  readonly y?: number;
  readonly share?: number;
}

/** Recolocas uno de tus competidores (precio, especialización o cuota); lo demás queda igual. */
export function withRivalChange(panel: PanelObject, id: string, change: RivalChange): PanelObject {
  const rivals = listAt(compiteOf(panel), 'rivals').map((r) =>
    isRecord(r) && r['id'] === id ? { ...r, ...change } : r,
  );
  return withCompite(panel, { rivals });
}
