/**
 * La pantalla del espacio de Compite: qué falta preguntar antes de analizar y qué dicen las fichas de
 * «Público» y «Precio». Todo sale de datos que la app ya tiene; lo que no hay, se dice. Funciones puras.
 */
import { isRecord, type PanelObject } from '../../classic/panel';
import { recordAt } from '../../classic/state';
import type { NicheEntry } from '../../data/market.types';
import { audienceCompetition, leastDisputed, type AudienceCompetition } from './audience';
import { userRivals, type RanBrief } from './brief';
import type { BriefReading } from './intake';
import { analyzeCompetition, type CompetitionLevel } from './competition';
import { isFree } from './competitors';
import { audienceOf, priceDecision } from './decisions';
import type { Flow } from './market';
import { myRivals } from './myRivals';
import {
  bandFor,
  presetBand,
  presetFits,
  priceAdvice,
  priceVerdict,
  sourceOf,
  type PriceBand,
  type PriceOption,
  type PriceVerdict,
} from './pricing';

export const MIN_IDEA = 12;

export type QuestionId = 'idea' | 'audience' | 'price';

/** Lo que aún falta saber, en el orden en que se pregunta (de uno en uno). Solo la idea es obligatoria. */
export function missingData(
  panel: PanelObject | null,
  text: string,
  reading: BriefReading,
): readonly QuestionId[] {
  const out: QuestionId[] = [];
  if (text.trim().length < MIN_IDEA) out.push('idea');
  if (!(panel && audienceOf(panel)) && !reading.audience) out.push('audience');
  if (!(panel && priceDecision(panel).v !== null) && !reading.price) out.push('price');
  return out;
}

/** Resumen corto del último análisis (`compite.summary`), para la tarjeta de Tu proyecto. */
export interface Summary {
  readonly at: number;
  readonly level: CompetitionLevel;
  readonly viab: number;
}

export const withSummary = (panel: PanelObject, summary: Summary): PanelObject => ({
  ...panel,
  compite: { ...recordAt(panel, 'compite'), summary },
});

interface Det {
  readonly model?: { readonly id?: string; readonly label?: string; readonly preset?: string | null };
}
const detOf = (ran: RanBrief): Det => (isRecord(ran.det) ? ran.det : {});

export interface AudienceSheet {
  readonly modelLabel: string;
  /** Tu público, si lo has puesto (o se leyó de tu propio texto). */
  readonly yours: string;
  /** Perfiles típicos con quién se los disputa (estimado). */
  readonly profiles: readonly AudienceCompetition[];
  /** Los que casi nadie se disputa; vacío si todos tienen competencia. */
  readonly unattended: readonly AudienceCompetition[];
  readonly closest: AudienceCompetition | null;
  /** Puntos flojos de los competidores: de la ficha del sector (estimados) y los que apuntaste tú. */
  readonly weakSector: readonly { readonly name: string; readonly points: readonly string[] }[];
  readonly weakMine: readonly { readonly name: string; readonly points: readonly string[] }[];
}

export function audienceSheet(panel: PanelObject | null, ran: RanBrief, flow: Flow): AudienceSheet {
  const det = detOf(ran);
  const rivals = userRivals(panel).map((r) => ({ name: r.name, x: r.x, y: r.y ?? 5 }));
  const profiles = audienceCompetition(det.model?.id ?? 'serv', rivals);
  return {
    modelLabel: det.model?.label ?? 'tu tipo de negocio',
    yours: panel ? audienceOf(panel) : '',
    profiles,
    unattended: profiles.filter((p) => p.dispute === 'bajo'),
    closest: leastDisputed(profiles),
    weakSector: flow.eco.comps
      .filter((c) => !c.user && c.debil.length)
      .slice(0, 4)
      .map((c) => ({ name: c.name, points: c.debil })),
    weakMine: myRivals(panel)
      .filter((r) => r.bad)
      .map((r) => ({ name: r.name, points: [r.bad] })),
  };
}

export interface CompetitorPrice {
  readonly name: string;
  /** Texto del precio; vacío si no se publica o no lo sabemos. */
  readonly price: string;
  /** Qué incluye; vacío si no tenemos el detalle. */
  readonly includes: string;
  readonly origin: 'verificado' | 'publicado' | 'estimado' | 'tuyo';
  readonly url: string;
}

export interface PriceSheet {
  readonly competitors: readonly CompetitorPrice[];
  readonly band: PriceBand | null;
  readonly bandSources: readonly { readonly n: string; readonly u: string }[];
  readonly position: PriceOption | null;
  readonly options: readonly PriceOption[];
  readonly why: string;
  readonly yours: number | null;
  readonly unit: string;
  readonly verdict: PriceVerdict | null;
}

function competitorPrices(
  panel: PanelObject | null,
  niche: NicheEntry | null,
  flow: Flow,
): CompetitorPrice[] {
  const mine = myRivals(panel).map((r): CompetitorPrice => ({
    name: r.name,
    price: r.price !== null ? `${String(r.price).replace('.', ',')} €` : isFree(r) ? 'Gratis' : '',
    includes: r.good,
    origin: 'tuyo',
    url: '',
  }));
  const real = (niche?.c ?? []).map((c): CompetitorPrice => ({
    name: c.n,
    price: c.price,
    includes: [c.what, c.model].filter(Boolean).join(' · '),
    origin: 'verificado',
    url: c.u,
  }));
  const sector = flow.eco.comps
    .filter((c) => c.real)
    .map((c): CompetitorPrice => ({
      name: c.name,
      price: c.precio.txt,
      includes: '',
      origin: c.precio.t === 'p' ? 'publicado' : c.precio.t === 'u' ? 'tuyo' : 'estimado',
      url: c.precio.src?.u ?? c.web,
    }));
  return [...mine, ...real, ...sector];
}

export function priceSheet(
  panel: PanelObject | null,
  ran: RanBrief,
  flow: Flow,
  niche: NicheEntry | null,
  adopt: Readonly<Record<string, boolean>>,
): PriceSheet {
  const det = detOf(ran);
  const preset = det.model?.preset ?? null;
  const fits = presetFits(preset, ran.text) ? preset : null;
  const decision = priceDecision(panel ?? {});
  const refs = [
    ...decision.refs,
    ...myRivals(panel)
      .map((r) => r.price)
      .filter((p): p is number => p !== null),
  ];
  const unit = decision.u || presetBand(fits)?.u || '€';
  const band = bandFor(fits, refs, unit);
  const level = analyzeCompetition(flow, niche).level;
  const differentiated = flow.rep.props.some((p) => adopt[p.id] && !p.have);
  const advice = priceAdvice(band, level, differentiated);
  return {
    competitors: competitorPrices(panel, niche, flow),
    band,
    bandSources: (band?.src ?? []).map(sourceOf).filter((s) => s !== null),
    position: advice.options.find((o) => o.recommended) ?? null,
    options: advice.options,
    why: advice.why,
    yours: decision.v,
    unit,
    verdict: priceVerdict(decision.v, band, level, advice.recommended),
  };
}
