/**
 * Los paneles de las herramientas de competencia. No hay recorrido ni orden obligatorio: cada panel
 * aparece cuando activas su herramienta en la barra y se va al cerrarlo. Se descargan aparte.
 */
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import type { NicheEntry } from '../../data/market.types';
import type { Adoption } from '../../domain/compite/analyze';
import { pitchOf, type RanBrief } from '../../domain/compite/brief';
import { analyzeCompetition } from '../../domain/compite/competition';
import { personasFor } from '../../domain/compite/audience';
import type { PriceDecision } from '../../domain/compite/decisions';
import { comparePrices, type MyRival } from '../../domain/compite/myRivals';
import {
  bandFor,
  bandPos,
  presetBand,
  presetFits,
  presetName,
  priceAdvice,
  tierOf,
} from '../../domain/compite/pricing';
import { formatMoney, type Flow, type MarketAdjust } from '../../domain/compite/market';
import { NICHE_STAMP } from '../../domain/compite/niches';
import { Icon } from '../../ui/Icon';
import {
  addMyRival,
  addRival,
  changeMyRival,
  removeMyRival,
  saveEdge,
  moveRival,
  removeRival,
  saveAudience,
  savePrice,
  selectRival,
  toggleChoice,
} from '../../state/compite';
import { ChainCard, Proposals } from './ChainCard';
import { CompetitionBlock } from './CompetitionBlock';
import { EcoCard, SectorAlternatives } from './EcoCard';
import { MarketCard } from './MarketCard';
import { MyRivals } from './MyRivals';
import { AudienceTool, PriceTool, priceText, startUnit } from './PriceAudience';
import { PlanCard, planProgress } from './PlanCard';
import { RealCompetitors, Sources } from './RealCompetitors';
import { Summary } from './Summary';
import { CARD_IDS, type CardId, type OpenCards } from './detailState';
import { TOOLS } from './tools';
import './detail.css';

type Flags = Readonly<Record<string, boolean>>;

interface Props {
  readonly flow: Flow;
  readonly ran: RanBrief;
  readonly niche: NicheEntry | null;
  readonly hits: readonly string[];
  readonly score: Adoption;
  readonly open: OpenCards;
  readonly onClose: (id: CardId) => void;
  /** Abre otra herramienta y lleva a ella (desde un enlace dentro de un panel). */
  readonly onOpen: (id: CardId) => void;
  readonly onMarket: (change: MarketAdjust) => void;
  readonly onMarketReset: () => void;
  /** «Ajústalo» de la viabilidad: abre el ajuste de lo detectado en tu idea. */
  readonly onFix: () => void;
  /** Hitos hechos, prioridades y propuestas aplicadas (`compite.road`, `star`, `adopt`). */
  readonly road: Flags;
  readonly star: Flags;
  readonly adopt: Flags;
  /** El competidor que miras en tu mapa (`compite.sel`). */
  readonly selected: string | null;
  /** Tu precio y los de tu competencia que apuntaste (`compite.price`). */
  readonly price: PriceDecision;
  /** Tus fichas de competidores y en qué vas a ser mejor. */
  readonly rivals: readonly MyRival[];
  readonly edge: string;
  /** Tu público (`idea.audience`). */
  readonly audience: string;
}

interface Head {
  readonly head: string;
  readonly tag?: ComponentChildren;
}

interface IdeaReading {
  readonly model: string;
  readonly modelLabel: string;
  readonly preset: string | null;
  readonly price: { readonly v: number; readonly per?: string } | null;
  readonly audience: string;
}

/** Lo que se entendió de tu idea y hace falta para el precio y el público. */
function ideaReading(ran: RanBrief): IdeaReading {
  const det = (ran.det ?? {}) as {
    model?: { id?: string; label?: string; preset?: string | null };
    price?: { v?: number; per?: string } | null;
    audience?: string;
  };
  const price = det.price && typeof det.price.v === 'number' ? det.price : null;
  const preset = det.model?.preset ?? null;
  return {
    model: det.model?.id ?? 'serv',
    modelLabel: det.model?.label ?? 'tu tipo de negocio',
    // Solo si el oficio encaja de verdad con tu idea (si no, su banda de precios confundiría).
    preset: presetFits(preset, ran.text) ? preset : null,
    price: price ? { v: price.v ?? 0, ...(price.per ? { per: price.per } : {}) } : null,
    audience: det.audience ?? '',
  };
}

/** El tramo de tu precio frente a tu competencia (o nada, si no hay con qué comparar). */
function priceTier(props: Props, idea: IdeaReading) {
  if (props.price.v === null) return null;
  const unit = startUnit(props.price, presetBand(idea.preset), idea.price?.per);
  return tierOf(
    bandPos(props.price.v, bandFor(idea.preset, comparePrices(props.price.refs, props.rivals), unit)),
  );
}

const isDifferentiated = (props: Props): boolean =>
  props.flow.rep.props.some((p) => props.adopt[p.id] && !p.have);

function heads(props: Props): Readonly<Record<CardId, Head>> {
  const { flow, niche, road, adopt, score } = props;
  const m = flow.market;
  const progress = planProgress(flow, road);
  const yours = flow.eco.comps.filter((c) => c.user).length;
  const sector = flow.eco.comps.length - yours;
  const applied = flow.rep.props.filter((p) => adopt[p.id] && !p.have).length;
  const comp = analyzeCompetition(flow, niche);
  const idea = ideaReading(props.ran);
  const tier = priceTier(props, idea);
  const unit = startUnit(props.price, presetBand(idea.preset), idea.price?.per);
  const rec = priceAdvice(null, comp.level, isDifferentiated(props)).options.find((o) => o.recommended);
  const personas = personasFor(idea.model).length;
  return {
    mine: {
      head: props.rivals.length
        ? `${String(props.rivals.length)} ${props.rivals.length === 1 ? 'apuntado' : 'apuntados'}: ${props.rivals.map((r) => r.name).join(', ')}`
        : 'Aún no has apuntado ninguno',
    },
    comp: { head: `${comp.label} · ${String(comp.score)}/100 · cómo plantear tu servicio` },
    real: {
      head: niche
        ? `${String(niche.c.length)} en ${niche.l.toLowerCase()} · ${niche.c
            .slice(0, 3)
            .map((c) => c.n)
            .join(', ')}`
        : 'Tu nicho aún no está verificado: búscalos en 10 minutos',
      tag: niche ? (
        <span class="cp-tag cp-tag--ok">Verificados · {NICHE_STAMP}</span>
      ) : (
        <span class="cp-tag cp-tag--warn">Por buscar</span>
      ),
    },
    eco: {
      head: yours
        ? `${String(yours)} ${yours === 1 ? 'competidor tuyo' : 'competidores tuyos'}, colocados por ti`
        : 'Móntalo tú con los competidores que conoces',
    },
    alt: { head: `${String(sector)} tipos de alternativa · estimado por sector` },
    dif: {
      head: `${String(flow.rep.props.length)} propuestas · ${String(applied)} ${applied === 1 ? 'aplicada' : 'aplicadas'}`,
    },
    chain: {
      head: `${String(flow.chain.risks.length)} riesgos → ${String(flow.chain.strats.length)} estrategias → ${String(flow.chain.recs.length)} acciones`,
    },
    plan: {
      head: `${String(flow.plan.weeks)} semanas · ${String(flow.plan.phases.length)} fases${
        progress.next ? ` · siguiente: ${pitchOf(progress.next.t, 46)}` : ' · plan completo'
      }`,
      tag: (
        <span class={`cp-tag${progress.done === progress.all ? ' cp-tag--ok' : ''}`}>
          {progress.done}/{progress.all} hitos
        </span>
      ),
    },
    mkt: {
      head: `TAM ${formatMoney(m.tamV)} · SAM ${formatMoney(m.sam)} · SOM ${m.clients > 0 ? formatMoney(m.som) : '—'}`,
      tag: (
        <span class={`cp-tag cp-tag--${m.tam.t === 'p' ? 'ok' : 'warn'}`}>
          {m.tam.t === 'p' ? 'Publicado' : 'Estimado'}
        </span>
      ),
    },
    viab: { head: `${String(score.viab)}/100 · ${score.band.l}` },
    est: {
      head:
        props.price.v !== null
          ? `${priceText(props.price.v, unit)}${tier ? ` · ${tier.l}` : ''}`
          : `Sin decidir · te aconsejamos «${rec?.title ?? 'Precio de mercado'}»`,
      ...(props.price.v !== null ? { tag: <span class="cp-tag cp-tag--ok">Decidido</span> } : {}),
    },
    aud: {
      head: props.audience
        ? `Tu público: ${props.audience}`
        : `Sin decidir · ${String(personas)} públicos posibles analizados`,
      ...(props.audience ? { tag: <span class="cp-tag cp-tag--ok">Decidido</span> } : {}),
    },
    src: {
      head: `${String(flow.prov.p)} datos publicados · ${String(flow.prov.e)} estimados · con fuente y método`,
    },
  };
}

function Panel({
  id,
  head,
  onClose,
  children,
}: {
  readonly id: CardId;
  readonly head: Head;
  readonly onClose: () => void;
  readonly children: ComponentChildren;
}) {
  const tool = TOOLS.find((t) => t.id === id);
  const title = tool?.label ?? id;
  return (
    <section class="cp-tp" id={`cp-fc-${id}`} aria-labelledby={`cp-tp-t-${id}`}>
      <header class="cp-tp-h">
        <span class="cp-fc-n" aria-hidden="true">
          <Icon name={tool?.icon ?? 'compare'} size={20} />
        </span>
        <span class="cp-fc-x">
          <h3 id={`cp-tp-t-${id}`} tabIndex={-1}>
            {title}
          </h3>
          <small>{head.head}</small>
        </span>
        {head.tag}
        <button type="button" class="cp-tp-x" aria-label={`Cerrar ${title}`} onClick={onClose}>
          <Icon name="close" size={18} />
        </button>
      </header>
      <div class="cp-tp-b">{children}</div>
    </section>
  );
}

export function DetailCards(props: Props) {
  const [phases, setPhases] = useState<Flags>({});
  const setPhase = (id: string, open: boolean) => {
    setPhases((p) => ({ ...p, [id]: open }));
  };
  const toMap = () => {
    props.onOpen('eco');
  };
  const toDif = () => {
    props.onOpen('dif');
  };
  const audienceText = (props.ran.det?.['audience'] as string | undefined) ?? '';
  const idea = ideaReading(props.ran);
  const body = (id: CardId): ComponentChildren => {
    switch (id) {
      case 'mine':
        return (
          <MyRivals
            rivals={props.rivals}
            edge={props.edge}
            niche={props.niche}
            onAdd={addMyRival}
            onChange={(id, change) => void changeMyRival(id, change)}
            onRemove={(r) => void removeMyRival(r.id, r.name)}
            onEdge={(value) => void saveEdge(value)}
          />
        );
      case 'comp':
        return <CompetitionBlock analysis={analyzeCompetition(props.flow, props.niche, audienceText)} />;
      case 'real':
        return <RealCompetitors niche={props.niche} ran={props.ran} hits={props.hits} />;
      case 'eco':
        return (
          <EcoCard
            flow={props.flow}
            niche={props.niche}
            selected={props.selected}
            onSelect={(rival) => void selectRival(rival)}
            onAdd={addRival}
            onMove={(rival, change) => void moveRival(rival, change)}
            onRemove={(comp) => void removeRival(comp.id, comp.name)}
          />
        );
      case 'alt':
        return <SectorAlternatives flow={props.flow} />;
      case 'dif':
        return (
          <Proposals
            rep={props.flow.rep}
            adopt={props.adopt}
            onAdopt={(prop, done) => void toggleChoice('adopt', prop, done)}
          />
        );
      case 'chain':
        return (
          <ChainCard
            flow={props.flow}
            star={props.star}
            onStar={(rec) => void toggleChoice('star', rec)}
            onPhase={(phase) => {
              setPhase(phase, true);
              props.onOpen('plan');
              window.setTimeout(() => {
                const el = document.getElementById(`cp-ph-${phase}`);
                el?.scrollIntoView({ block: 'center' });
                el?.querySelector('summary')?.focus({ preventScroll: true });
              }, 150);
            }}
            onMap={toMap}
            onDif={toDif}
          />
        );
      case 'plan':
        return (
          <PlanCard
            flow={props.flow}
            road={props.road}
            openPhases={phases}
            onPhaseToggle={setPhase}
            onRoad={(ms) => void toggleChoice('road', ms)}
            onMap={toMap}
            onProposals={toDif}
          />
        );
      case 'mkt':
        return <MarketCard flow={props.flow} onChange={props.onMarket} onReset={props.onMarketReset} />;
      case 'viab':
        return (
          <Summary
            flow={props.flow}
            score={props.score}
            det={props.ran.det}
            onFix={props.onFix}
            onSources={() => {
              props.onOpen('src');
            }}
            price={all.est.tag ? all.est.head : ''}
            onPrice={() => {
              props.onOpen('est');
            }}
          />
        );
      case 'est': {
        const comp = analyzeCompetition(props.flow, props.niche, audienceText);
        return (
          <PriceTool
            level={comp.level}
            levelLabel={comp.label}
            differentiated={isDifferentiated(props)}
            preset={idea.preset}
            presetName={presetName(idea.preset)}
            ideaPrice={idea.price}
            niche={props.niche}
            decision={props.price}
            compare={comparePrices(props.price.refs, props.rivals)}
            onRivals={() => {
              props.onOpen('mine');
            }}
            onSave={(change) => void savePrice(change)}
          />
        );
      }
      case 'aud':
        return (
          <AudienceTool
            model={idea.model}
            modelLabel={idea.modelLabel}
            rivals={props.flow.eco.comps.filter((c) => c.user).map((c) => ({ name: c.name, x: c.x, y: c.y }))}
            audience={props.audience}
            detected={idea.audience}
            tier={priceTier(props, idea)?.id ?? null}
            onSave={(text, done) => void saveAudience(text, done)}
          />
        );
      case 'src':
        return <Sources flow={props.flow} />;
    }
  };
  const all = heads(props);
  const shown = CARD_IDS.filter((id) => props.open[id]);
  return (
    <div class="cp-panels">
      {!shown.length && <p class="muted cp-hint">Elige arriba por dónde empezar.</p>}
      {shown.map((id) => (
        <Panel
          key={id}
          id={id}
          head={all[id]}
          onClose={() => {
            props.onClose(id);
          }}
        >
          {body(id)}
        </Panel>
      ))}
    </div>
  );
}
