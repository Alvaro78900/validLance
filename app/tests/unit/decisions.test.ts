import { describe, expect, it } from 'vitest';
import { audienceOf, priceDecision, withAudience, withPrice } from '../../src/domain/compite/decisions';

const panel = {
  idea: { name: 'X', pitch: 'p', audience: '', sector: 'auto' },
  compite: { adopt: { a: true } },
};

describe('tus decisiones de precio y público', () => {
  it('sin decidir: nada guardado', () => {
    expect(priceDecision(panel)).toEqual({ v: null, u: '', refs: [] });
    expect(priceDecision(null)).toEqual({ v: null, u: '', refs: [] });
  });

  it('el precio se guarda en compite.price sin tocar lo demás', () => {
    const next = withPrice(panel, { v: 25, u: ' €/h ' });
    expect(next['compite']).toEqual({ adopt: { a: true }, price: { v: 25, u: '€/h', refs: [] } });
    const refs = withPrice(next, { refs: [12, -1, 18, 0, 30, 40, 50, 60, 70] });
    expect(priceDecision(refs)).toEqual({ v: 25, u: '€/h', refs: [12, 18, 30, 40, 50, 60] });
    expect(priceDecision(withPrice(refs, { v: null })).v).toBeNull();
  });

  it('datos raros se leen limpios', () => {
    const odd = { compite: { price: { v: 'mucho', u: 7, refs: 'x' } } };
    expect(priceDecision(odd)).toEqual({ v: null, u: '', refs: [] });
  });

  it('el público va a idea.audience, como en la clásica', () => {
    const next = withAudience(panel, '  Padres  de alumnos de ESO ');
    expect(next['idea']).toEqual({ ...panel.idea, audience: 'Padres de alumnos de ESO' });
    expect(audienceOf(next)).toBe('Padres de alumnos de ESO');
  });
});
