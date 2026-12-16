/**
 * Lectura completa de la idea, igual que `LV.intake.parse` de la clásica (sin el nivel de detalle ni las
 * estructuras de precio, que van con Compite en la Fase 4).
 */
import type { ClassicSector } from '../../data/classic.types';
import { pickableFrom, scoreModels, type ModelScore, type PickableModel } from './businessModel';
import { audienceOf, moneyOf, needOf, scopeOf, type Price, type Scope } from './details';
import { deriveName, type DerivedName } from './name';
import { detectNiche } from './niches';
import { getSector, rankSectors, type SectorScore } from './sectors';
import { fold } from './text';

/** Presupuesto que la clásica supone si no se dice nada. */
export const DEFAULT_BUDGET = 2000;

export type Source = 'texto' | 'perfil' | 'supuesto' | 'tuyo';

export interface IdeaReading {
  readonly text: string;
  readonly words: number;
  /** Menos de 6 letras: no hay idea que leer. */
  readonly empty: boolean;
  readonly name: DerivedName;
  readonly sector: {
    readonly id: string;
    readonly label: string;
    readonly confidence: 'alta' | 'media' | 'baja';
    readonly rank: readonly SectorScore[];
  };
  readonly niche: { readonly id: string; readonly label: string; readonly hits: readonly string[] } | null;
  readonly model: ModelScore;
  readonly scope:
    | (Scope & { readonly src: 'texto' })
    | { readonly id: 'auto'; readonly where: ''; readonly src: 'supuesto' };
  readonly budget: { readonly v: number; readonly src: Source };
  readonly price: Price | null;
  readonly audience: string;
  readonly need: string;
}

export interface ReadOptions {
  /** Presupuesto del perfil de Astro, en euros (si lo tiene). */
  readonly profileBudget?: number | null;
}

export function readIdea(idea: string, options: ReadOptions = {}): IdeaReading {
  const text = idea.trim();
  const folded = fold(text);
  const words = text ? text.split(/\s+/).filter(Boolean).length : 0;

  let rank = rankSectors(text);
  const firstGuess = scoreModels(folded, rank[0]?.id ?? 'general');
  if (firstGuess.id === 'saas' && !firstGuess.weak) {
    rank = rank
      .map((s) => (s.id === 'tecnologia' ? { ...s, score: s.score + 2 } : s))
      .sort((a, b) => b.score - a.score);
  }
  const [top, second] = rank;
  let sectorId = 'general';
  let confidence: 'alta' | 'media' | 'baja' = 'baja';
  if (top && top.score >= 1.5) {
    sectorId = top.id;
    confidence = top.score >= 4 && top.score >= 1.6 * (second?.score ?? 0) ? 'alta' : 'media';
  }
  const niche = detectNiche(text);
  if (niche?.niche.sector && niche.niche.sector !== sectorId) {
    sectorId = niche.niche.sector;
    confidence = 'alta';
  }
  const sector: ClassicSector = getSector(sectorId);
  const model = scoreModels(folded, sector.id);
  const scope = scopeOf(folded);
  const money = moneyOf(text);
  const budget =
    money.budget !== null
      ? { v: money.budget, src: 'texto' as const }
      : options.profileBudget !== undefined && options.profileBudget !== null
        ? { v: options.profileBudget, src: 'perfil' as const }
        : { v: DEFAULT_BUDGET, src: 'supuesto' as const };

  return {
    text,
    words,
    empty: text.length < 6,
    name: deriveName(text),
    sector: { id: sector.id, label: sector.label, confidence, rank: rank.slice(0, 3) },
    niche: niche ? { id: niche.niche.id, label: niche.niche.label, hits: niche.hits } : null,
    model,
    scope: scope ? { ...scope, src: 'texto' } : { id: 'auto', where: '', src: 'supuesto' },
    budget,
    price: money.price,
    audience: audienceOf(text),
    need: needOf(text),
  };
}

/**
 * El tipo de negocio que elige la pantalla de entrada de la clásica: el de la lectura si está segura;
 * si no, unas pocas palabras claras; y si tampoco, «Otro».
 */
export function entryModel(reading: IdeaReading | null, keywordGuess: PickableModel | ''): PickableModel {
  const fromReading = reading && !reading.empty ? pickableFrom(reading.model) : '';
  return fromReading || keywordGuess || 'otro';
}
