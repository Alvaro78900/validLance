import { describe, expect, it } from 'vitest';
import {
  audienceCompetition,
  leastDisputed,
  personaAudience,
  personasFor,
  priceFit,
  priceSensitivity,
  priceZone,
} from '../../src/domain/compite/audience';
import { AUDIENCE_MAX, cleanAudience } from '../../src/domain/compite/decisions';

describe('perfiles de público y su competencia', () => {
  it('cada modelo trae sus perfiles de la clásica', () => {
    const serv = personasFor('serv');
    expect(serv.length).toBeGreaterThan(1);
    expect(serv[0]).toMatchObject({ n: 'Dueño de una pyme', a: 3, b: 3 });
    expect(serv[0]?.ch.length).toBeGreaterThan(0);
    expect(personasFor('no-existe')).toEqual([]);
  });

  it('la sensibilidad al precio y su zona', () => {
    const [pyme] = personasFor('serv');
    if (!pyme) throw new Error('sin perfiles');
    expect(priceSensitivity(pyme, 'serv')).toBe(3);
    // En trading la segunda cifra es tolerancia al riesgo: se deduce de la capacidad de gasto.
    const [trader] = personasFor('trade');
    if (!trader) throw new Error('sin perfiles');
    expect(priceSensitivity(trader, 'trade')).toBe(6 - trader.a);
    expect(priceZone(5)).toEqual([0, 45]);
    expect(priceZone(1)).toEqual([55, 100]);
  });

  it('cuenta quién se disputa cada público, también tus competidores del mapa', () => {
    const base = audienceCompetition('serv');
    const withMap = audienceCompetition('serv', [{ name: 'Mi rival', x: 5, y: 5 }]);
    const i = base.findIndex((c) => c.sensitivity === 3);
    expect(i).toBeGreaterThanOrEqual(0);
    expect(withMap[i]?.rivals).toContain('Mi rival');
    expect(withMap[i]?.rivals.length).toBe((base[i]?.rivals.length ?? 0) + 1);
  });

  it('aconseja el menos disputado (a igualdad, el que más puede gastar)', () => {
    const list = audienceCompetition('serv');
    const best = leastDisputed(list);
    const min = Math.min(...list.map((c) => ({ bajo: 0, medio: 1, alto: 2 })[c.dispute]));
    expect({ bajo: 0, medio: 1, alto: 2 }[best?.dispute ?? 'alto']).toBe(min);
    expect(leastDisputed([])).toBeNull();
  });

  it('si tu precio encaja con el público', () => {
    expect(priceFit(5, 'prem')?.lv).toBe('warn');
    expect(priceFit(1, 'entry')?.lv).toBe('warn');
    expect(priceFit(3, 'mid')?.lv).toBe('ok');
    expect(priceFit(3, null)).toBeNull();
  });

  it('el texto del público se limpia y cabe en el campo de la clásica', () => {
    expect(cleanAudience('  padres   de ESO ')).toBe('padres de ESO');
    expect(cleanAudience('x'.repeat(300))).toHaveLength(AUDIENCE_MAX);
    expect(personaAudience({ n: 'A', ti: 'B' } as never)).toBe('A: B');
  });
});
