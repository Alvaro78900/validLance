import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/domain/compite/analyze';
import { buildFlow } from '../../src/domain/compite/market';
import {
  bubbleRadius,
  mapBox,
  placeBubbles,
  shareText,
  shortLabel,
  toX,
  toY,
} from '../../src/domain/compite/ecoMap';

const flow = buildFlow(
  analyze({
    name: 'Clases a domicilio',
    text: 'Clases particulares de matemáticas a domicilio para alumnos de ESO en Madrid, 20 € la hora.',
    budget: 1500,
  }),
  {},
  [{ id: 'u1', name: 'Academia del barrio', x: 4, y: 5, share: 6 }],
);

describe('mapa de competidores', () => {
  it('el dibujo se adapta al ancho (más alto en el móvil) y los ejes van de 0 a 10', () => {
    expect(mapBox(200).w).toBe(300);
    expect(mapBox(360).h).toBe(Math.round(360 * 0.98));
    expect(mapBox(900)).toMatchObject({ w: 640, h: Math.round(640 * 0.78) });
    const box = mapBox(400);
    expect(toX(box, 0)).toBe(box.left);
    expect(toX(box, 10)).toBe(box.w - box.right);
    expect(toY(box, 0)).toBe(box.h - box.bottom);
    expect(toY(box, 10)).toBe(box.top);
  });

  it('el círculo crece con la cuota, entre 8 y 36', () => {
    expect(bubbleRadius(0)).toBe(8);
    expect(bubbleRadius(1)).toBeCloseTo(9.3);
    expect(bubbleRadius(500)).toBe(36);
  });

  it('cada nombre queda dentro del dibujo', () => {
    const box = mapBox(360);
    const placed = placeBubbles(box, flow.eco.comps, flow.eco.me);
    expect(placed).toHaveLength(flow.eco.comps.length);
    for (const p of placed) {
      const width = p.text.length * 6.1 + 2;
      const from =
        p.label.anchor === 'start'
          ? p.label.x
          : p.label.anchor === 'end'
            ? p.label.x - width
            : p.label.x - width / 2;
      expect(from).toBeGreaterThanOrEqual(2);
      expect(from + width).toBeLessThanOrEqual(box.w - 2 + 0.001);
    }
    // De mayor a menor cuota, como la clásica.
    expect(placed.map((p) => p.comp.share)).toEqual(
      [...placed.map((p) => p.comp.share)].sort((a, b) => b - a),
    );
  });

  it('textos cortos', () => {
    expect(shortLabel('Un nombre larguísimo de empresa')).toBe('Un nombre larguísimo …');
    expect(shareText(12)).toBe('12');
    expect(shareText(2.5)).toBe('2,5');
  });
});
