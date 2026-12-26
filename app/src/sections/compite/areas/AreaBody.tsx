/** Lo que se ve en cada apartado y su única acción («Qué hacer con esto»). */
import type { ComponentChildren } from 'preact';
import type { PanelObject } from '../../../classic/panel';
import { briefText, ranFlow, type RanBrief } from '../../../domain/compite/brief';
import { lookupLinks } from '../../../domain/compite/competitors';
import { audienceOf, priceDecision } from '../../../domain/compite/decisions';
import { EXPRESS_RIVALS, lightsOf, phraseOf, promiseOf } from '../../../domain/compite/express';
import { edgeOf, myRivals } from '../../../domain/compite/myRivals';
import { nicheForRan, searchLinks } from '../../../domain/compite/niches';
import type { SectionId } from '../../../domain/compite/sectionIds';
import { saveEdge } from '../../../state/compite';
import type { CardId } from '../detailState';
import { Field } from '../Field';
import { BoardStep } from '../space/BoardStep';
import { Complaints, Sentence, Traffic } from '../space/Express';
import { AudienceCard, PriceCard } from '../space/Sheets';
import { Competitors } from './Competitors';
import { goTo } from './nav';
import { Todo } from './parts';
import { ToolHost } from './ToolHost';

interface Props {
  readonly id: SectionId;
  readonly panel: PanelObject | null;
  readonly ran: RanBrief | null;
  readonly tool: CardId | null;
  readonly setTool: (id: CardId | null) => void;
  readonly onOpen: (id: CardId) => void;
  readonly onFix: () => void;
}

const calm = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Lleva a un bloque de la misma pantalla y deja el foco en su primer control. */
function reveal(elementId: string): void {
  const block = document.getElementById(elementId);
  block?.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
  block?.querySelector<HTMLElement>('button, input, textarea, select')?.focus({ preventScroll: true });
}

/** Sin análisis todavía: las herramientas que salen de él piden tocar la espiral primero. */
function NeedsAnalysis() {
  return (
    <div class="note">
      Para más herramientas, primero analiza tu idea: toca la espiral en Compite.{' '}
      <button
        type="button"
        class="btn btn--small"
        onClick={() => {
          goTo('compite');
        }}
      >
        Ir a la espiral
      </button>
    </div>
  );
}

function Tools({
  ids,
  props,
  title,
}: {
  readonly ids: readonly CardId[];
  readonly props: Props;
  readonly title?: string;
}) {
  if (!props.ran) return <NeedsAnalysis />;
  return (
    <ToolHost
      ids={ids}
      active={props.tool}
      setActive={props.setTool}
      panel={props.panel}
      ran={props.ran}
      onOpen={props.onOpen}
      onFix={props.onFix}
      {...(title ? { title } : {})}
    />
  );
}

export function AreaBody(props: Props): ComponentChildren {
  const { id, panel, ran } = props;
  const rivals = myRivals(panel);
  const flow = ranFlow(panel);
  const niche = ran ? nicheForRan(ran) : null;
  const noRivals = (label: string) => (
    <Todo
      label={label}
      onClick={() => {
        goTo('competidores');
      }}
    />
  );
  const next = (label: string, sub: SectionId) => (
    <Todo
      label={label}
      onClick={() => {
        goTo(sub);
      }}
    />
  );

  switch (id) {
    case 'competidores':
      return (
        <>
          <Competitors panel={panel} ran={ran} />
          <Tools ids={['real', 'alt', 'eco']} props={props} title="Más herramientas" />
        </>
      );

    case 'publico': {
      const priced = rivals.some((r) => r.bad.trim());
      return (
        <>
          {ran && flow ? (
            <div id="cs-audience">
              <AudienceCard panel={panel} ran={ran} flow={flow} onOpen={props.onOpen} />
            </div>
          ) : (
            <NeedsAnalysis />
          )}
          {rivals.length > 0 && (
            <section class="cs-block ex" aria-labelledby="cs-bad-t">
              <h3 id="cs-bad-t">Quejas sobre tus rivales</h3>
              <Complaints rivals={rivals} promise={promiseOf(panel)} />
            </section>
          )}
          {ran && <Tools ids={['aud']} props={props} />}
          {!audienceOf(panel) && ran && flow ? (
            <Todo
              label="Elige a quién le vendes primero"
              onClick={() => {
                reveal('cs-audience');
              }}
            />
          ) : !rivals.length ? (
            noRivals('Apunta a tus competidores')
          ) : !priced ? (
            <Todo
              label="Apunta de qué se quejan sus clientes"
              onClick={() => {
                reveal('cs-bad-t');
              }}
            />
          ) : (
            next('Sigue con el apartado Precio', 'precio')
          )}
        </>
      );
    }

    case 'precio': {
      const price = priceDecision(panel ?? {});
      const priced = rivals.filter((r) => r.price !== null).length;
      return (
        <>
          {ran && flow ? (
            <div id="cs-price">
              <PriceCard panel={panel} ran={ran} flow={flow} niche={niche} onOpen={props.onOpen} />
            </div>
          ) : (
            <NeedsAnalysis />
          )}
          {ran && <Tools ids={['est']} props={props} />}
          {priced < 2 ? (
            noRivals('Apunta el precio de 2 competidores')
          ) : price.v === null && ran ? (
            <Todo
              label="Decide tu precio"
              onClick={() => {
                reveal('cs-price');
              }}
            />
          ) : (
            next('Sigue con el apartado Estrategia', 'estrategia')
          )}
        </>
      );
    }

    case 'mercado':
      return (
        <>
          <Tools ids={['comp', 'mkt']} props={props} title="Herramientas del mercado" />
          {ran && (
            <Todo
              label="Mira cuánto mercado hay"
              onClick={() => {
                props.setTool('mkt');
              }}
            />
          )}
        </>
      );

    case 'producto': {
      const criteria = lightsOf(panel).criteria.length;
      const five = rivals.slice(0, EXPRESS_RIVALS);
      return (
        <>
          <section class="cs-block ex" id="cs-lights" aria-labelledby="cs-lights-t">
            <h3 id="cs-lights-t">Tú contra ellos, punto por punto</h3>
            <Traffic panel={panel} rivals={five} />
          </section>
          <section class="cs-block" id="cs-edge" aria-label="Tu diferencia">
            <Field
              label="En qué voy a ser mejor yo"
              multiline
              value={edgeOf(panel)}
              onSave={(value) => void saveEdge(value)}
            />
          </section>
          <Tools ids={['dif']} props={props} />
          {!rivals.length ? (
            noRivals('Apunta a tus competidores')
          ) : !criteria ? (
            <Todo
              label="Elige 3 cosas que le importan a tu cliente"
              onClick={() => {
                reveal('cs-lights');
              }}
            />
          ) : !edgeOf(panel) ? (
            <Todo
              label="Escribe en qué vas a ser mejor"
              onClick={() => {
                reveal('cs-edge');
              }}
            />
          ) : (
            next('Sigue con el apartado Estrategia', 'estrategia')
          )}
        </>
      );
    }

    case 'marketing':
      return (
        <>
          <Tools ids={['mkt']} props={props} />
          {!rivals.length ? (
            noRivals('Apunta a tus competidores')
          ) : ran ? (
            <Todo
              label="Mira cómo captar clientes en tu mercado"
              onClick={() => {
                props.setTool('mkt');
              }}
            />
          ) : null}
        </>
      );

    case 'web': {
      const text = (ran?.text ?? briefText(panel)).trim();
      const google = text || niche ? searchLinks(text, niche)[0] : undefined;
      return (
        <>
          <Tools ids={['mkt']} props={props} />
          {google && (
            <Todo
              label="Busca en Google lo que buscaría tu cliente"
              onClick={() => undefined}
              href={google.u}
            >
              <p class="fine">Apunta en sus fichas quién sale primero.</p>
            </Todo>
          )}
        </>
      );
    }

    case 'opiniones': {
      const unread = rivals.find((r) => !r.bad.trim()) ?? rivals[0];
      const reviews = unread ? lookupLinks(unread.name).find((l) => l.label === 'Opiniones') : undefined;
      return (
        <>
          {rivals.length > 0 && (
            <section class="cs-block ex" id="cs-bad" aria-labelledby="cs-bad-t">
              <h3 id="cs-bad-t">Lo que dicen sus clientes</h3>
              <Complaints rivals={rivals} promise={promiseOf(panel)} />
            </section>
          )}
          {!unread ? (
            noRivals('Apunta a tus competidores')
          ) : reviews ? (
            <Todo label={`Lee las reseñas de ${unread.name}`} href={reviews.url} onClick={() => undefined} />
          ) : null}
        </>
      );
    }

    case 'estrategia': {
      const five = rivals.slice(0, EXPRESS_RIVALS);
      return (
        <>
          <section class="cs-block ex" aria-labelledby="cs-map-t">
            <h3 id="cs-map-t">Mapa de posicionamiento</h3>
            <BoardStep panel={panel} rivals={five} />
          </section>
          <section class="cs-block ex" id="cs-phrase" aria-labelledby="cs-phrase-t">
            <h3 id="cs-phrase-t">Tu frase</h3>
            <Sentence panel={panel} rivals={five} />
          </section>
          <Tools ids={['chain', 'plan', 'viab']} props={props} />
          {!rivals.length ? (
            noRivals('Apunta a tus competidores')
          ) : !phraseOf(panel) ? (
            <Todo
              label="Escribe y guarda tu frase"
              onClick={() => {
                reveal('cs-phrase');
              }}
            />
          ) : ran ? (
            <Todo
              label="Marca tus 3 acciones"
              onClick={() => {
                props.setTool('chain');
              }}
            />
          ) : null}
        </>
      );
    }
  }
}
