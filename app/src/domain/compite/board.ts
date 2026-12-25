/**
 * El mapa de dos ejes del análisis exprés: tú eliges los ejes y colocas las fichas. Nada viene puesto.
 * Se guarda en `compite.board` (no toca `compite.rivals`, que es el mapa de la versión clásica).
 * Funciones puras.
 */
import { isRecord, type PanelObject } from '../../classic/panel';
import { recordAt, textAt } from '../../classic/state';

export interface Point {
  /** De 0 (menos) a 100 (más). */
  readonly x: number;
  readonly y: number;
}

export interface Board {
  readonly x: string;
  readonly y: string;
  readonly points: Readonly<Record<string, Point>>;
}

const compiteOf = (panel: PanelObject) => recordAt(panel, 'compite');
const clamp = (n: number): number => Math.round(Math.max(0, Math.min(100, n)));

export function boardOf(panel: PanelObject | null): Board {
  const raw = panel ? recordAt(compiteOf(panel), 'board') : {};
  const points: Record<string, Point> = {};
  for (const [id, p] of Object.entries(recordAt(raw, 'points'))) {
    if (isRecord(p) && typeof p['x'] === 'number' && typeof p['y'] === 'number')
      points[id] = { x: clamp(p['x']), y: clamp(p['y']) };
  }
  return { x: textAt(raw, 'x'), y: textAt(raw, 'y'), points };
}

const withBoard = (panel: PanelObject, change: Partial<Board>): PanelObject => ({
  ...panel,
  compite: { ...compiteOf(panel), board: { ...boardOf(panel), ...change } },
});

/** Cambiar un eje borra las posiciones: ya no significan lo mismo. */
export function withAxis(panel: PanelObject, axis: 'x' | 'y', name: string): PanelObject {
  const now = boardOf(panel);
  if (now[axis] === name) return panel;
  return withBoard(panel, { [axis]: name.slice(0, 30), points: {} });
}

export function withPoint(panel: PanelObject, id: string, point: Point): PanelObject {
  return withBoard(panel, {
    points: { ...boardOf(panel).points, [id]: { x: clamp(point.x), y: clamp(point.y) } },
  });
}

const zone = (p: Point): string => `${p.x >= 50 ? 'más' : 'menos'}|${p.y >= 50 ? 'más' : 'menos'}`;

/** Tu hueco: solo si estás en una zona donde no hay ningún rival colocado (y hay alguno colocado). */
export function boardGap(board: Board, me: string, rivalIds: readonly string[]): string {
  const mine = board.points[me];
  const theirs = rivalIds.map((id) => board.points[id]).filter((p): p is Point => Boolean(p));
  if (!board.x || !board.y || !mine || !theirs.length) return '';
  if (theirs.some((p) => zone(p) === zone(mine))) return '';
  const [x, y] = zone(mine).split('|');
  return `${x ?? ''} ${board.x.toLowerCase()} y ${y ?? ''} ${board.y.toLowerCase()}`;
}

/** Mueve una ficha desde donde esté guardada (o desde el centro). */
export function withMove(panel: PanelObject, id: string, dx: number, dy: number): PanelObject {
  const from = boardOf(panel).points[id] ?? { x: 50, y: 50 };
  return withPoint(panel, id, { x: from.x + dx, y: from.y + dy });
}
