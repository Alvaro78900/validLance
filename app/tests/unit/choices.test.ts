import { describe, expect, it } from 'vitest';
import type { PanelObject } from '../../src/classic/panel';
import {
  MAX_RIVALS,
  choicesOf,
  rivalId,
  rivalProblem,
  selectedRival,
  withRival,
  withRivalChange,
  withSelected,
  withToggled,
  withoutRival,
} from '../../src/domain/compite/choices';

const base: PanelObject = { idea: { name: 'X' }, compite: { ran: { text: 'a' }, road: { m1: true } } };

describe('elecciones de Compite', () => {
  it('marca y desmarca hitos sin tocar lo demás (como la clásica, quitando la clave)', () => {
    const on = withToggled(base, 'road', 'm2');
    expect(choicesOf(on, 'road')).toEqual({ m1: true, m2: true });
    const off = withToggled(on, 'road', 'm1');
    expect((off['compite'] as Record<string, unknown>)['road']).toEqual({ m2: true });
    expect((off['compite'] as Record<string, unknown>)['ran']).toEqual({ text: 'a' });
    expect(off['idea']).toEqual({ name: 'X' });
  });

  it('estrellas y propuestas aplicadas se guardan en su lista', () => {
    const p = withToggled(withToggled(base, 'star', 'val'), 'adopt', 'p1');
    expect(choicesOf(p, 'star')).toEqual({ val: true });
    expect(choicesOf(p, 'adopt')).toEqual({ p1: true });
    expect(choicesOf(null, 'star')).toEqual({});
    expect(choicesOf({ compite: { star: { a: false, b: 1 } } }, 'star')).toEqual({});
  });

  it('seleccionar un competidor lo alterna', () => {
    const a = withSelected(base, 'c1');
    expect(selectedRival(a)).toBe('c1');
    expect(selectedRival(withSelected(a, 'c1'))).toBeNull();
    expect(selectedRival(withSelected(a, 'c2'))).toBe('c2');
  });

  it('añade tus competidores (hasta 4), con el nombre limpio, y los quita', () => {
    expect(rivalProblem(base, { name: '   ', x: 5, share: 5 })).toBe('name');
    let p = withRival(base, { name: '  Mi   rival ', x: 3, share: 8 }, 'u1');
    const compite = p['compite'] as Record<string, unknown>;
    expect(compite['rivals']).toEqual([{ id: 'u1', name: 'Mi rival', x: 3, y: 5, share: 8 }]);
    expect(compite['sel']).toBe('u1');
    for (let i = 2; i <= MAX_RIVALS; i++)
      p = withRival(p, { name: `R${String(i)}`, x: 5, share: 5 }, `u${String(i)}`);
    expect(rivalProblem(p, { name: 'Otro', x: 5, share: 5 })).toBe('full');
    expect(withRival(p, { name: 'Otro', x: 5, share: 5 }, 'u9')).toBe(p);
    const less = withoutRival(p, 'u4');
    expect((less['compite'] as Record<string, unknown>)['rivals']).toHaveLength(MAX_RIVALS - 1);
    expect(selectedRival(less)).toBeNull();
    expect(selectedRival(withoutRival(withSelected(p, 'u2'), 'u3'))).toBe('u2');
  });

  it('puedes recolocar tu competidor y elegir su especialización', () => {
    const p = withRival(base, { name: 'Mi rival', x: 3, y: 8, share: 8 }, 'u1');
    expect((p['compite'] as Record<string, unknown>)['rivals']).toEqual([
      { id: 'u1', name: 'Mi rival', x: 3, y: 8, share: 8 },
    ]);
    const moved = withRivalChange(p, 'u1', { x: 6, share: 12 });
    expect((moved['compite'] as Record<string, unknown>)['rivals']).toEqual([
      { id: 'u1', name: 'Mi rival', x: 6, y: 8, share: 12 },
    ]);
    expect(withRivalChange(p, 'otro', { x: 1 })['compite']).toEqual(p['compite']);
  });

  it('el identificador es como el de la clásica', () => {
    expect(rivalId(36 ** 3)).toBe('u1000');
  });
});
