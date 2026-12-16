/**
 * Sector de la idea (alimentación, moda, tecnología…), igual que `BasicAI.rankSectors` de la clásica.
 * Suma puntos por las palabras que aparecen: reglas fuertes (2), débiles (0,5) y palabras clave (1 o 0,5).
 */
import { SECTOR_RULES, SECTORS } from '../../data/classic.generated';
import type { ClassicSector } from '../../data/classic.types';
import { clean, fold } from './text';

export interface SectorScore {
  readonly id: string;
  readonly label: string;
  readonly score: number;
}

/** Palabras clave tan genéricas que valen medio punto. */
const WEAK_KEYWORD =
  /^(app|plataforma|web|online|digital|negocio|empresa|proyecto|lanzar|software|program|herramienta|datos|casa|ruta|animal|estilo|alquiler|ejercicio|domicilio)$/;
/** Palabras de formación: cuentan aparte para «Educación». */
const TRAINING_KEYWORD =
  /^(curso|clase|formaci|academia|ebook|masterclass|infoproducto|bootcamp|master|aprend|estudi)/;

interface CompiledRule {
  readonly strong: RegExp;
  readonly weak: RegExp | null;
  readonly training: RegExp | null;
}

const RULES: ReadonlyMap<string, CompiledRule> = new Map(
  Object.entries(SECTOR_RULES).map(([id, rule]) => [
    id,
    {
      strong: new RegExp(`(?:${rule.s})`, 'g'),
      weak: rule.w ? new RegExp(`(?:${rule.w})`, 'g') : null,
      training: rule.f ? new RegExp(`(?:${rule.f})`, 'g') : null,
    },
  ]),
);

function hasKeyword(text: string, keyword: string): boolean {
  return keyword.length <= 3
    ? new RegExp(`(^|[^a-z0-9])${keyword}([^a-z0-9]|$)`).test(text)
    : text.includes(keyword);
}

export function rankSectors(idea: string): SectorScore[] {
  const text = ` ${fold(clean(idea))} `;
  let training = 0;
  const scored = SECTORS.filter((s) => s.id !== 'general').map((sector) => {
    const seen = new Set<string>();
    let score = 0;
    const add = (word: string, points: number): void => {
      if (seen.has(word)) return;
      seen.add(word);
      score += points;
    };
    const rule = RULES.get(sector.id);
    if (rule) {
      for (const m of text.match(rule.strong) ?? []) add(m, 2);
      if (rule.weak) for (const m of text.match(rule.weak) ?? []) add(m, 0.5);
      if (rule.training) {
        for (const m of text.match(rule.training) ?? []) {
          if (seen.has(m)) continue;
          seen.add(m);
          training += 2;
        }
      }
    }
    for (const keyword of sector.kw) {
      if (!hasKeyword(text, keyword)) continue;
      if (sector.id === 'educacion' && TRAINING_KEYWORD.test(keyword)) {
        if (seen.has(keyword)) continue;
        seen.add(keyword);
        training += 1;
      } else add(keyword, WEAK_KEYWORD.test(keyword) ? 0.5 : 1);
    }
    return { id: sector.id, label: sector.label, score };
  });
  let bestOther = 0;
  for (const s of scored) {
    if (s.id !== 'educacion' && s.id !== 'tecnologia' && s.id !== 'emprendimiento') {
      bestOther = Math.max(bestOther, s.score);
    }
  }
  return scored
    .map((s) => {
      const score = s.id === 'educacion' ? s.score + (bestOther >= 2 ? training * 0.35 : training) : s.score;
      return { ...s, score: Math.round(score * 10) / 10 };
    })
    .sort((a, b) => b.score - a.score);
}

const GENERAL = SECTORS[SECTORS.length - 1] as ClassicSector;

export function getSector(id: string): ClassicSector {
  return SECTORS.find((s) => s.id === id) ?? GENERAL;
}
