/**
 * «Detalle por áreas» (`Ke()` de la clásica): todo el análisis en tarjetas plegables. Abre solo lo que
 * te interese; al abrir una se cierran las demás, salvo que hayas pulsado «Abrir todo».
 */
import type { ComponentChildren } from 'preact';
import type { NicheEntry } from '../../data/market.types';
import { classicUrl } from '../../app/router';
import { pitchOf, type RanBrief } from '../../domain/compite/brief';
import { formatMoney, type Flow, type MarketAdjust } from '../../domain/compite/market';
import { NICHE_STAMP } from '../../domain/compite/niches';
import { Icon, type IconName } from '../../ui/Icon';
import { MarketCard } from './MarketCard';
import { RealCompetitors, Sources } from './RealCompetitors';

export type CardId = 'mkt' | 'real' | 'est' | 'src';
export type OpenCards = Readonly<Partial<Record<CardId, true>>>;

/** Al analizar, como en la clásica, solo queda abierta «Competidores reales». */
export const DEFAULT_OPEN: OpenCards = { real: true };

interface CardDef {
  readonly id: CardId;
  readonly icon: IconName;
  readonly title: string;
  readonly head: string;
  readonly tag?: ComponentChildren;
}

interface Props {
  readonly flow: Flow;
  readonly ran: RanBrief;
  readonly niche: NicheEntry | null;
  readonly hits: readonly string[];
  readonly open: OpenCards;
  readonly onToggle: (id: CardId) => void;
  readonly onAll: () => void;
  readonly onMarket: (change: MarketAdjust) => void;
  readonly onMarketReset: () => void;
}

export const CARD_IDS: readonly CardId[] = ['mkt', 'real', 'est', 'src'];
export const allOpen = (open: OpenCards): boolean => CARD_IDS.every((id) => open[id]);

/** Lo que pasa al tocar una tarjeta: abrirla (cerrando las demás si no está todo abierto) o cerrarla. */
export function toggleCard(open: OpenCards, id: CardId): OpenCards {
  if (open[id]) return Object.fromEntries(Object.entries(open).filter(([key]) => key !== id));
  return allOpen(open) ? open : { [id]: true };
}

function cards(flow: Flow, niche: NicheEntry | null): readonly CardDef[] {
  const m = flow.market;
  return [
    {
      id: 'mkt',
      icon: 'trend',
      title: 'Mercado real en España',
      head: `TAM ${formatMoney(m.tamV)} · SAM ${formatMoney(m.sam)} · SOM ${m.clients > 0 ? formatMoney(m.som) : '—'}`,
      tag: (
        <span class={`cp-tag cp-tag--${m.tam.t === 'p' ? 'ok' : 'warn'}`}>
          {m.tam.t === 'p' ? 'Publicado' : 'Estimado'}
        </span>
      ),
    },
    {
      id: 'real',
      icon: 'people',
      title: 'Competidores reales',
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
    {
      id: 'est',
      icon: 'euro',
      title: 'Precio, público y posicionamiento',
      head: 'Elige tu tipo de negocio y prueba tu precio',
    },
    {
      id: 'src',
      icon: 'compare',
      title: 'De dónde salen los datos',
      head: `${String(flow.prov.p)} datos publicados · ${String(flow.prov.e)} estimados · con fuente y método`,
    },
  ];
}

function Card({
  def,
  open,
  onToggle,
  children,
}: {
  readonly def: CardDef;
  readonly open: boolean;
  readonly onToggle: () => void;
  readonly children: ComponentChildren;
}) {
  return (
    <section class={`cp-fc${open ? ' cp-fc--open' : ''}`} id={`cp-fc-${def.id}`}>
      <h3 class="cp-fc-t">
        <button
          type="button"
          class="cp-fc-h"
          aria-expanded={open}
          aria-controls={`cp-fl-${def.id}`}
          onClick={onToggle}
        >
          <span class="cp-fc-n" aria-hidden="true">
            <Icon name={def.icon} size={20} />
          </span>
          <span class="cp-fc-x">
            <b id={`cp-fc-t-${def.id}`}>{def.title}</b>
            <small>{def.head}</small>
          </span>
          {def.tag}
          <span class="cp-fc-chev" aria-hidden="true">
            <Icon name="chevron" size={18} />
          </span>
        </button>
      </h3>
      <div
        class="cp-fc-b"
        id={`cp-fl-${def.id}`}
        role="region"
        aria-labelledby={`cp-fc-t-${def.id}`}
        hidden={!open}
      >
        {open && children}
      </div>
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
  const all = allOpen(props.open);
  const body = (id: CardId): ComponentChildren => {
    switch (id) {
      case 'mkt':
        return <MarketCard flow={props.flow} onChange={props.onMarket} onReset={props.onMarketReset} />;
      case 'real':
        return <RealCompetitors niche={props.niche} ran={props.ran} hits={props.hits} />;
      case 'est':
        return <StrategyPending ran={props.ran} />;
      case 'src':
        return <Sources flow={props.flow} />;
    }
  };
  return (
    <section class="cp-detail" aria-labelledby="cp-fc-bar-t">
      <div class="cp-fc-bar">
        <div>
          <h2 id="cp-fc-bar-t" class="card-title">
            Detalle por áreas
          </h2>
          <p class="muted">Todo el análisis, por áreas. Abre solo lo que te interese.</p>
        </div>
        <button type="button" class="btn btn--small btn--ghost" aria-pressed={all} onClick={props.onAll}>
          {all ? 'Plegar todo' : 'Abrir todo'}
        </button>
      </div>
      <div class="cp-fc-l">
        {cards(props.flow, props.niche).map((def) => (
          <Card
            key={def.id}
            def={def}
            open={!!props.open[def.id]}
            onToggle={() => {
              props.onToggle(def.id);
            }}
          >
            {body(def.id)}
          </Card>
        ))}
      </div>
    </section>
  );
}
