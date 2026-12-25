import { describe, expect, it } from 'vitest';
import {
  MAX_SHEET,
  comparePrices,
  edgeOf,
  myRivals,
  webLink,
  withEdge,
  withMyRival,
  withMyRivalChange,
  withoutMyRival,
} from '../../src/domain/compite/myRivals';

const panel = { compite: { rivals: [{ id: 'u1', name: 'Mapa', x: 2, y: 3, share: 4 }] } };

describe('mis competidores', () => {
  it('nada viene puesto', () => {
    expect(myRivals(panel)).toEqual([]);
    expect(myRivals(null)).toEqual([]);
    expect(edgeOf(panel)).toBe('');
  });

  it('añadir, editar y quitar sin tocar el mapa', () => {
    const one = withMyRival(panel, '  Super   Profe ', 'a');
    expect(myRivals(one)).toEqual([
      { id: 'a', name: 'Super Profe', price: null, good: '', bad: '', web: '', type: '', billing: '' },
    ]);
    const two = withMyRivalChange(one, 'a', { price: 18, bad: 'No da seguimiento' });
    expect(myRivals(two)[0]).toMatchObject({ price: 18, bad: 'No da seguimiento' });
    expect(myRivals(withMyRivalChange(two, 'a', { name: ' ' }))[0]?.name).toBe('Super Profe');
    expect(myRivals(withoutMyRival(two, 'a'))).toEqual([]);
    expect((two['compite'] as { rivals: unknown }).rivals).toEqual(panel.compite.rivals);
  });

  it('sin nombre o con la lista llena no añade', () => {
    expect(withMyRival(panel, '  ', 'a')).toBe(panel);
    let p: Record<string, unknown> = panel;
    for (let i = 0; i < MAX_SHEET + 3; i++) p = withMyRival(p, `R${String(i)}`, `id${String(i)}`);
    expect(myRivals(p)).toHaveLength(MAX_SHEET);
  });

  it('tu diferencia y los precios para comparar', () => {
    expect(edgeOf(withEdge(panel, 'Atención personal'))).toBe('Atención personal');
    const p = withMyRivalChange(withMyRival(panel, 'A', 'a'), 'a', { price: 20 });
    expect(comparePrices([15], myRivals(p))).toEqual([15, 20]);
  });

  it('solo enlaces web de verdad', () => {
    expect(webLink('superprof.es')).toBe('https://superprof.es');
    expect(webLink('http://a.com/x')).toBe('http://a.com/x');
    expect(webLink('javascript:alert(1)')).toBe('');
    expect(webLink('no es web')).toBe('');
  });
});
