/**
 * Nichos con competidores verificados (22), igual que `LV.niches.detect` de la clásica:
 * gana el nicho con más palabras distintas encontradas; si empatan, el primero de la lista.
 */
import { NICHES } from '../../data/classic.generated';
import type { ClassicNiche } from '../../data/classic.types';
import { fold } from './text';

export interface NicheMatch {
  readonly niche: ClassicNiche;
  readonly score: number;
  readonly hits: readonly string[];
}

const COMPILED = NICHES.map((niche) => ({ niche, re: new RegExp(`(?:^|[^a-z])(?:${niche.keywords})`, 'g') }));

export function detectNiche(idea: string): NicheMatch | null {
  const text = ` ${fold(idea).replace(/\s+/g, ' ')} `;
  let best: NicheMatch | null = null;
  for (const { niche, re } of COMPILED) {
    const hits = [...new Set((text.match(re) ?? []).map((m) => m.replace(/^[^a-z]/, '')))];
    if (hits.length && (!best || hits.length > best.score)) best = { niche, score: hits.length, hits };
  }
  return best;
}
