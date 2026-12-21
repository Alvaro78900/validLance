/**
 * Los paneles de las herramientas de competencia. No hay recorrido ni orden obligatorio: cada panel
 * aparece cuando activas su herramienta en la barra y se va al cerrarlo. Se descargan aparte.
 */
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import type { NicheEntry } from '../../data/market.types';
import { classicUrl } from '../../app/router';
import type { Adoption } from '../../domain/compite/analyze';
import { pitchOf, type RanBrief } from '../../domain/compite/brief';
import { analyzeCompetition } from '../../domain/compite/competition';
import { formatMoney, type Flow, type MarketAdjust } from '../../domain/compite/market';
import { NICHE_STAMP } from '../../domain/compite/niches';
import { Icon } from '../../ui/Icon';
import { addRival, moveRival, removeRival, selectRival, toggleChoice } from '../../state/compite';
import { ChainCard, Proposals } from './ChainCard';
import { CompetitionBlock } from './CompetitionBlock';
import { EcoCard, SectorAlternatives } from './EcoCard';
import { MarketCard } from './MarketCard';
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
}

interface Head {
  readonly head: string;
  readonly tag?: ComponentChildren;
}

function heads(props: Props): Readonly<Record<CardId, Head>> {
  const { flow, niche, road, adopt, score } = props;
  const m = flow.market;
  const progress = planProgress(flow, road);
  const yours = flow.eco.comps.filter((c) => c.user).length;
  const sector = flow.eco.comps.length - yours;
  const applied = flow.rep.props.filter((p) => adopt[p.id] && !p.have).length;
  const comp = analyzeCompetition(flow, niche);
  return {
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
    est: { head: 'Elige tu tipo de negocio y prueba tu precio' },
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

/** Mientras «Precio y público» llega a la versión nueva, se abre en la clásica con tus datos. */
function StrategyPending({ ran }: { readonly ran: RanBrief }) {
  return (
    <div class="cp-area">
      <p class="muted">
        Aquí eliges tu tipo de negocio, pruebas tu precio y ves a qué público te diriges
        {ran.text ? ` con «${pitchOf(ran.text, 60)}»` : ''}.
      </p>
      <p class="note">
        <span class="badge">Muy pronto aquí</span> De momento se abre en la versión clásica, con tus mismos
        datos.
      </p>
      <a class="btn btn--small" href={classicUrl('compite')}>
        Abrir «Precio y público» <Icon name="external" size={16} />
        <span class="sr-only">(se abre en la versión clásica)</span>
      </a>
    </div>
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
  const audience = (props.ran.det?.['audience'] as string | undefined) ?? '';
  const body = (id: CardId): ComponentChildren => {
    switch (id) {
      case 'comp':
        return <CompetitionBlock analysis={analyzeCompetition(props.flow, props.niche, audience)} />;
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
          />
        );
      case 'est':
        return <StrategyPending ran={props.ran} />;
      case 'src':
        return <Sources flow={props.flow} />;
    }
  };
  const all = heads(props);
  const shown = CARD_IDS.filter((id) => props.open[id]);
  return (
    <div class="cp-panels">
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
