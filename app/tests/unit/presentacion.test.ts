import { describe, expect, it } from 'vitest';
import { parseHash, hrefFor } from '../../src/app/router';
import { memoryStorage } from '../../src/lib/memoryStorage';
import { EXAMPLE } from '../../src/presentacion/ejemplo';
import { TOUR, stopAt } from '../../src/presentacion/recorrido';
import { FORMATS, fit, isFrame, sharpness } from '../../src/state/presentacion';

describe('modo presentación', () => {
  it('los formatos son 16:9 y 9:16, y llenan una pantalla de 1080p', () => {
    expect(FORMATS.horizontal.width / FORMATS.horizontal.height).toBeCloseTo(16 / 9, 3);
    expect(FORMATS.vertical.width / FORMATS.vertical.height).toBeCloseTo(9 / 16, 3);
    expect(fit('horizontal', 1920, 1080) * FORMATS.horizontal.width).toBeCloseTo(1920, 0);
    expect(fit('vertical', 1920, 1080) * FORMATS.vertical.height).toBeCloseTo(1080, 0);
    // En un portátil más alto que 16:9 no se corta nada.
    expect(fit('horizontal', 1440, 900) * FORMATS.horizontal.width).toBe(1440);
  });

  it('dibuja con la nitidez de la pantalla, con un tope para que no vaya a tirones', () => {
    expect(sharpness(4 / 3, 1440, 810, 1)).toBeCloseTo(4 / 3);
    const huge = sharpness(8 / 3, 1440, 810, 2);
    expect(huge * huge * 1440 * 810).toBeLessThanOrEqual(3_700_001);
    expect(sharpness(0.5, 1440, 810, 1)).toBe(1);
  });

  it('el recorrido pasa por pantallas que existen y vuelve a empezar', () => {
    for (const { route, seconds } of TOUR) {
      expect(parseHash(hrefFor(route))).toEqual(route);
      expect(seconds).toBeGreaterThan(3);
    }
    expect(stopAt(TOUR.length - 1, 1)).toBe(0);
    expect(stopAt(0, -1)).toBe(TOUR.length - 1);
  });

  it('el proyecto dice que es un ejemplo: su nombre y el de cada competidor', () => {
    const panel = JSON.parse(EXAMPLE['lv_panel_v1'] ?? '{}') as {
      idea: { name: string };
      compite: { sheet: { name: string }[] };
    };
    expect(panel.idea.name).toMatch(/^Ejemplo/);
    for (const { name } of panel.compite.sheet) expect(name).toMatch(/\(ejemplo\)$/);
  });

  it('solo es el marco si está dentro de otra página', () => {
    expect(isFrame(window)).toBe(false);
    window.name = 'vl-presentacion';
    expect(isFrame(window)).toBe(false);
    window.name = '';
  });

  it('la memoria se comporta como el almacén del navegador', () => {
    const store = memoryStorage({ a: '1' });
    store.setItem('b', '2');
    expect([store.length, store.key(1), store.getItem('b'), store.getItem('c')]).toEqual([2, 'b', '2', null]);
    store.removeItem('a');
    expect(store.length).toBe(1);
  });
});
