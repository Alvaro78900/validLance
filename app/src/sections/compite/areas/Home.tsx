/**
 * El resumen del análisis: qué hacer ahora, las 4 preguntas con su respuesta, tú frente a ellos y, a un
 * toque, los apartados avanzados. Todo sale de lo que has apuntado.
 */
import { useEffect, useState } from 'preact/hooks';
import type { PanelObject } from '../../../classic/panel';
import { answeredCount, answers, ESSENTIALS, faceToFace, nextStep } from '../../../domain/compite/answers';
import type { SectionId } from '../../../domain/compite/sectionIds';
import { SECTIONS, sectionStatus } from '../../../domain/compite/sections';
import { Icon } from '../../../ui/Icon';
import { goTo, openRival, startAt, takeLastSection } from './nav';
import { RivalMap } from './RivalMap';

const ADVANCED = SECTIONS.filter((s) => !s.essential);

/** Una sola cosa que hacer: la que falta ahora mismo. */
export function Now({ panel }: { readonly panel: PanelObject | null }) {
  const step = nextStep(panel);
  return (
    <section class="cs-todo" aria-labelledby="ca-now-t">
      <h3 id="ca-now-t">{step.ready ? 'Ya tienes las 4 respuestas. Ahora' : 'Ahora'}</h3>
      <button
        type="button"
        class="btn btn--primary"
        onClick={() => {
          startAt(step.section);
        }}
      >
        {step.label}
      </button>
    </section>
  );
}

function Answers({ panel }: { readonly panel: PanelObject | null }) {
  return (
    <section class="cs-block" aria-labelledby="ca-four-t">
      <h3 id="ca-four-t">Tu competencia en 4 respuestas</h3>
      <p class="fine">
        {answeredCount(panel)} de {ESSENTIALS.length} listas
      </p>
      <ol class="ca-list ca-list--answers">
        {answers(panel).map((a, i) => (
          <li key={a.id}>
            <button
              type="button"
              id={`cs-tile-${a.id}`}
              class={`ca-row ca-row--${a.state}`}
              onClick={() => {
                goTo(a.id);
              }}
            >
              <span class="ca-mark" aria-hidden="true">
                {a.state === 'done' ? '✓' : i + 1}
              </span>
              <span class="ca-body">
                <span>
                  {a.question}
                  {a.state === 'done' && <span class="sr-only"> Listo.</span>}
                </span>
                <b class={a.text ? '' : 'is-empty'}>{a.text || 'Pendiente'}</b>
                {a.missing && <small>{a.missing}</small>}
              </span>
              <Icon name="chevron" size={18} />
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Tú y ellos, uno debajo de otro y del más barato al más caro: se compara de un vistazo. */
function FaceToFace({ panel }: { readonly panel: PanelObject | null }) {
  const rows = faceToFace(panel);
  if (!rows.length) return null;
  return (
    <section class="cs-block cs-face" aria-labelledby="ca-face-t">
      <h3 id="ca-face-t">Tú y ellos</h3>
      <p class="fine">Con lo que has apuntado. Toca uno para acercarte.</p>
      <RivalMap panel={panel} />
      <p class="fine">Del más barato al más caro. Toca uno para completarlo.</p>
      <ul class="ca-list">
        {rows.map((row) => (
          <li key={row.id}>
            <button
              type="button"
              class={row.me ? 'ca-face ca-face--me' : 'ca-face'}
              onClick={() => {
                if (!row.me) openRival(row.id);
                else goTo(row.price ? 'producto' : 'precio');
              }}
            >
              <b>{row.name}</b>
              <b class={row.price ? '' : 'is-empty'}>
                {row.price || (row.me ? 'Precio sin decidir' : 'Sin precio')}
              </b>
              {row.good && (
                <span class="ca-note">
                  <i>{row.me ? 'Tu ventaja' : 'Hace bien'}</i> <span>{row.good}</span>
                </span>
              )}
              {row.bad && (
                <span class="ca-note ca-note--bad">
                  <i>Flojea</i> <span>{row.bad}</span>
                </span>
              )}
              {!row.good && !row.bad && (
                <span class="ca-note">
                  <i>Falta</i>{' '}
                  <span>{row.me ? 'En qué eres mejor que ellos' : 'Qué hace bien y dónde flojea'}</span>
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Advanced({ panel, startOpen }: { readonly panel: PanelObject | null; readonly startOpen: boolean }) {
  return (
    <details class="cs-more" open={startOpen}>
      <summary>Avanzado: 5 apartados más</summary>
      <ul class="ca-list ca-list--more">
        {ADVANCED.map((def) => (
          <li key={def.id}>
            <button
              type="button"
              id={`cs-tile-${def.id}`}
              class="ca-row ca-row--slim"
              onClick={() => {
                goTo(def.id);
              }}
            >
              <span class="ca-body">
                <b>{def.name}</b>
                <span>
                  {sectionStatus(def.id, panel).state === 'pending'
                    ? def.question
                    : sectionStatus(def.id, panel).note}
                </span>
              </span>
              <Icon name="chevron" size={18} />
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}

export function Home({ panel }: { readonly panel: PanelObject | null }) {
  // Al volver de un apartado, el foco va a su tarjeta (y se despliega si estaba en «Avanzado»).
  const [last] = useState<SectionId | null>(() => takeLastSection());
  useEffect(() => {
    if (last) document.getElementById(`cs-tile-${last}`)?.focus();
  }, [last]);
  return (
    <>
      <Answers panel={panel} />
      <FaceToFace panel={panel} />
      <Advanced panel={panel} startOpen={ADVANCED.some((s) => s.id === last)} />
    </>
  );
}
