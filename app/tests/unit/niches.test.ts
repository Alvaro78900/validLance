import { describe, expect, it } from 'vitest';
import {
  NICHES,
  detectNiche,
  nicheForRan,
  searchKeywords,
  searchLinks,
} from '../../src/domain/compite/niches';
import { detectNiche as detectMatch } from '../../src/domain/idea/niches';
import golden from './fixtures/nichos-golden.json';

interface GoldenCase {
  readonly text: string;
  readonly niche: string | null;
  readonly score: number;
  readonly hits: readonly string[];
  readonly keywords: string;
  readonly links: readonly string[];
}

const cases = golden as GoldenCase[];

describe('Nichos de Compite: igual que la clásica (pruebas de oro)', () => {
  it('hay 22 nichos y todos aparecen en las pruebas', () => {
    expect(NICHES).toHaveLength(22);
    expect(new Set(cases.map((c) => c.niche).filter(Boolean)).size).toBe(22);
  });

  it('cada caso da lo mismo', () => {
    const wrong = cases.filter((c) => {
      const d = detectMatch(c.text);
      const got = {
        niche: d?.niche.id ?? null,
        score: d?.score ?? 0,
        hits: d?.hits ?? [],
        keywords: searchKeywords(c.text),
        links: searchLinks(c.text, detectNiche(c.text)).map((l) => l.u),
      };
      const want = { niche: c.niche, score: c.score, hits: c.hits, keywords: c.keywords, links: c.links };
      return JSON.stringify(got) !== JSON.stringify(want);
    });
    expect(wrong.map((c) => c.text.slice(0, 60))).toEqual([]);
  });
});

describe('Nichos: la idea analizada', () => {
  it('elegir «ninguno» a mano gana a lo que se reconozca', () => {
    expect(nicheForRan({ text: 'Clases particulares de mates', niche: '' })).toBeNull();
    expect(nicheForRan({ text: 'Clases particulares de mates' })?.id).toBe(
      detectNiche('Clases particulares de mates')?.id,
    );
    expect(nicheForRan(null)).toBeNull();
  });
});
