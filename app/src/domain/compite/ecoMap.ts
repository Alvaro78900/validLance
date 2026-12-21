/**
 * Dibujo de «Tu mapa de la competencia» (los competidores que añades tú), en funciones puras:
 * dónde va cada círculo y dónde cabe su nombre sin pisar a los demás. Colocación como `Ze()` de la clásica.
 */
import { clamp } from './shared';
import { formatNumber, type Flow, type MapCompetitor } from './market';

export interface MapBox {
  readonly w: number;
  readonly h: number;
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

/** El tamaño del dibujo para un ancho dado (como la clásica: más alto en el móvil). */
export function mapBox(width: number): MapBox {
  const w = clamp(Math.round(width), 300, 640);
  const h = w < 460 ? Math.round(w * 0.98) : Math.round(w * 0.78);
  return { w, h, left: 48, right: 18, top: 18, bottom: 50 };
}

export const toX = (box: MapBox, v: number): number => box.left + (v / 10) * (box.w - box.left - box.right);
export const toY = (box: MapBox, v: number): number =>
  box.top + (box.h - box.top - box.bottom) - (v / 10) * (box.h - box.top - box.bottom);

/** El radio del círculo según su cuota. */
export const bubbleRadius = (share: number): number =>
  clamp(6 + Math.sqrt(Math.max(share, 0.3)) * 3.3, 8, 36);

export interface PlacedLabel {
  readonly x: number;
  readonly y: number;
  readonly anchor: 'start' | 'end' | 'middle';
}

export interface PlacedBubble {
  readonly comp: MapCompetitor;
  readonly cx: number;
  readonly cy: number;
  readonly r: number;
  readonly label: PlacedLabel;
  readonly text: string;
}

type Rect = readonly [number, number, number, number];

const overlaps = (a: Rect, rects: readonly Rect[]): boolean =>
  rects.some((b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]);

/** El nombre, cortado a 22 letras. */
export const shortLabel = (name: string): string => (name.length > 22 ? `${name.slice(0, 21)}…` : name);

/**
 * Coloca los círculos (de mayor a menor cuota) y busca para cada nombre un sitio libre: a la derecha,
 * a la izquierda, encima o debajo. Si ninguno está libre, el primero que quepa en el dibujo.
 */
export function placeBubbles(
  box: MapBox,
  comps: readonly MapCompetitor[],
  me: Flow['eco']['me'],
): PlacedBubble[] {
  const byShare = [...comps].sort((a, b) => b.share - a.share);
  const taken: Rect[] = [];
  const mx = toX(box, me.x);
  const my = toY(box, me.y);
  taken.push([mx - 11, my - 11, mx + 40, my + 9]);
  for (const c of byShare) {
    const r = bubbleRadius(c.share);
    const cx = toX(box, c.x);
    const cy = toY(box, c.y);
    taken.push([cx - r, cy - r, cx + r, cy + r]);
  }
  return byShare.map((c) => {
    const r = bubbleRadius(c.share);
    const cx = toX(box, c.x);
    const cy = toY(box, c.y);
    const text = shortLabel(c.name);
    const tw = text.length * 6.1 + 2;
    const options: readonly (readonly [number, number, PlacedLabel['anchor'], number, number])[] = [
      [cx + r + 5, cy + 4, 'start', cx + r + 5, cx + r + 5 + tw],
      [cx - r - 5, cy + 4, 'end', cx - r - 5 - tw, cx - r - 5],
      [cx, cy - r - 6, 'middle', cx - tw / 2, cx + tw / 2],
      [cx, cy + r + 14, 'middle', cx - tw / 2, cx + tw / 2],
    ];
    const fits = (o: (typeof options)[number]): boolean => o[3] >= 2 && o[4] <= box.w - 2;
    const chosen =
      options.find((o) => fits(o) && !overlaps([o[3], o[1] - 11, o[4], o[1] + 4], taken)) ??
      options.find(fits) ??
      options[2];
    if (!chosen) throw new Error('Sin sitio para el nombre');
    taken.push([chosen[3], chosen[1] - 11, chosen[4], chosen[1] + 4]);
    return { comp: c, cx, cy, r, text, label: { x: chosen[0], y: chosen[1], anchor: chosen[2] } };
  });
}

/** «12» o «2,5»: la cuota con un decimal solo si lo tiene. */
export const shareText = (share: number): string => formatNumber(share, share % 1 ? 1 : 0);
