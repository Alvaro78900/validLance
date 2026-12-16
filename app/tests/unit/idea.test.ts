import { describe, expect, it } from 'vitest';
import { keywordModel } from '../../src/domain/idea/businessModel';
import { entryModel, readIdea } from '../../src/domain/idea/readIdea';
import golden from './fixtures/idea-golden.json';

interface GoldenReading {
  empty: boolean;
  words: number;
  name: string;
  nameFrom: string | null;
  sector: string;
  sectorConf: string;
  sectorRank: [string, number][];
  niche: string | null;
  model: string;
  modelPct: number;
  modelWeak: boolean;
  modelHits: string[];
  modelAlts: [string, number][];
  scope: string;
  where: string;
  budget: number;
  budgetSrc: string;
  price: [number, string] | null;
  audience: string;
  need: string;
}

const cases = golden as { idea: string; reading: GoldenReading; entry: string }[];

describe('lectura de la idea: responde igual que la versión clásica', () => {
  it.each(cases.map((c) => [c.idea || '(vacía)', c] as const))('%s', (_label, { idea, reading }) => {
    const r = readIdea(idea);
    expect({
      empty: r.empty,
      words: r.words,
      name: r.name.v,
      nameFrom: r.name.from ?? null,
      sector: r.sector.id,
      sectorConf: r.sector.confidence,
      sectorRank: r.sector.rank.map((s) => [s.id, s.score]),
      niche: r.niche?.id ?? null,
      model: r.model.id,
      modelPct: r.model.pct,
      modelWeak: r.model.weak,
      modelHits: r.model.hits,
      modelAlts: r.model.alts.map((a) => [a.id, a.pct]),
      scope: r.scope.id,
      where: r.scope.where,
      budget: r.budget.v,
      budgetSrc: r.budget.src,
      price: r.price ? [r.price.v, r.price.per] : null,
      audience: r.audience,
      need: r.need,
    }).toEqual(reading);
  });

  it('el tipo de negocio deducido en la entrada coincide en todas las ideas', () => {
    for (const { idea, entry } of cases) {
      expect(entryModel(readIdea(idea), '') === 'otro' ? '' : entryModel(readIdea(idea), ''), idea).toBe(
        entry,
      );
    }
  });
});

describe('palabras claras de la pantalla de entrada', () => {
  it('reconoce el tipo de negocio por palabras sencillas', () => {
    expect(keywordModel('Quiero vender joyas')).toBe('shop');
    expect(keywordModel('Clases de baile')).toBe('info');
    expect(keywordModel('Una aplicación de recetas')).toBe('saas');
    expect(keywordModel('Señales de inversión')).toBe('trade');
    expect(keywordModel('Reparaciones del hogar')).toBe('serv');
    expect(keywordModel('Algo bonito')).toBe('');
  });
  it('si nada encaja, queda «Otro»', () => {
    expect(entryModel(readIdea('Algo bonito'), keywordModel('Algo bonito'))).toBe('otro');
    expect(entryModel(null, '')).toBe('otro');
  });
});
