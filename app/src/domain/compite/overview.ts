/**
 * La «visión general» del espacio: cuatro medidas de tu mercado y las jugadas para adaptarte a él.
 * Todo sale del análisis guardado; lo estimado se marca. Funciones puras.
 */
import { recordAt } from '../../classic/state';
import type { PanelObject } from '../../classic/panel';
import type { NicheEntry } from '../../data/market.types';
import { withAdopt } from './analyze';
import type { RanBrief } from './brief';
import { analyzeCompetition } from './competition';
import { formatMoney, type Flow } from './market';
import { myRivals } from './myRivals';
import { audienceSheet, priceSheet } from './space';
import type { CardId } from '../../sections/compite/detailState';

export interface Gauge {
  readonly id: CardId;
  readonly title: string;
  readonly value: string;
  readonly note: string;
  /** De 0 a 100 para el anillo; `null` si no es una nota. */
  readonly ring: number | null;
}

export interface Move {
  readonly id: CardId;
  readonly area: 'Precio' | 'Público' | 'Diferencia';
  readonly title: string;
  readonly why: string;
  readonly action: string;
}

export interface Overview {
  readonly gauges: readonly Gauge[];
  readonly moves: readonly Move[];
}

export function overview(
  panel: PanelObject | null,
  ran: RanBrief,
  flow: Flow,
  niche: NicheEntry | null,
): Overview {
  const adopt = recordAt(recordAt(panel ?? {}, 'compite'), 'adopt') as Readonly<Record<string, boolean>>;
  const competition = analyzeCompetition(flow, niche);
  const score = withAdopt(flow.rep, adopt);
  const mine = myRivals(panel).length;
  const rivals = niche ? niche.c.length : flow.eco.comps.length;
  const price = priceSheet(panel, ran, flow, niche, adopt);
  const audience = audienceSheet(panel, ran, flow);
  const proposal = flow.rep.props.find((p) => !p.have && !adopt[p.id]);

  const gauges: Gauge[] = [
    {
      id: 'comp',
      title: 'Competencia',
      value: String(competition.score),
      note: competition.level,
      ring: competition.score,
    },
    { id: 'viab', title: 'Viabilidad', value: String(score.viab), note: score.band.l, ring: score.viab },
    {
      id: 'mkt',
      title: 'Mercado',
      value: formatMoney(flow.market.tamV),
      note: flow.market.tam.t === 'p' ? 'publicado' : 'estimado',
      ring: null,
    },
    {
      id: niche ? 'real' : 'alt',
      title: 'Rivales',
      value: String(rivals + mine),
      note: niche ? 'con nombre' : 'tipos estimados',
      ring: null,
    },
  ];

  const moves: Move[] = [];
  if (price.position)
    moves.push({
      id: 'est',
      area: 'Precio',
      title: price.position.title,
      why: price.why,
      action: price.yours === null ? 'Poner mi precio' : 'Revisar mi precio',
    });
  if (audience.closest)
    moves.push({
      id: 'aud',
      area: 'Público',
      title: audience.closest.persona.n,
      why: 'Es el perfil menos disputado (estimado). Tú decides a quién vendes.',
      action: audience.yours ? 'Revisar mi público' : 'Elegir mi público',
    });
  if (proposal)
    moves.push({
      id: 'dif',
      area: 'Diferencia',
      title: proposal.title,
      why: proposal.why,
      action: 'Ver propuestas',
    });
  return { gauges, moves };
}
