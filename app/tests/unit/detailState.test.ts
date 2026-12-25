import { describe, expect, it } from 'vitest';
import {
  CARD_IDS,
  DEFAULT_OPEN,
  allOpen,
  toggleAll,
  toggleCard,
  withCard,
} from '../../src/sections/compite/detailState';

describe('herramientas de competencia abiertas', () => {
  it('al entrar no hay nada abierto', () => {
    expect(DEFAULT_OPEN).toEqual({});
  });

  it('abrir una no cierra las demás (no es un recorrido)', () => {
    const open = toggleCard(DEFAULT_OPEN, 'eco');
    expect(open).toEqual({ eco: true });
  });

  it('cerrar una deja las demás como estaban', () => {
    expect(toggleCard({ comp: true, eco: true }, 'comp')).toEqual({ eco: true });
  });

  it('withCard abre sin cerrar si ya estaba', () => {
    const open = { plan: true } as const;
    expect(withCard(open, 'plan')).toBe(open);
    expect(withCard(open, 'dif')).toEqual({ plan: true, dif: true });
  });

  it('«Abrir todas» y «Cerrar todas»', () => {
    const all = toggleAll(DEFAULT_OPEN);
    expect(allOpen(all)).toBe(true);
    expect(CARD_IDS.every((id) => all[id])).toBe(true);
    expect(toggleAll(all)).toEqual({});
  });
});
