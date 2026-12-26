/** Tu cliente: a quién eliges, para qué te «contrataría» y lo que te dicen al preguntarle. */
import { useState } from 'preact/hooks';
import type { PanelObject } from '../../../../classic/panel';
import { whyOf } from '../../../../domain/compite/decide';
import { audienceOf } from '../../../../domain/compite/decisions';
import {
  INTERVIEW_QUESTIONS,
  interviewText,
  publicoData,
  TALK_GOAL,
  talkCount,
  type Ideal,
} from '../../../../domain/compite/publico';
import { copyText } from '../../../../lib/download';
import { addTalk, saveAudience, saveIdeal } from '../../../../state/compite';
import { showToast } from '../../../../state/toasts';
import { Field } from '../../Field';
import { MethodHelp } from '../shared';
import { Why } from '../Why';

const FIELDS: readonly { readonly key: keyof Ideal; readonly label: string; readonly example: string }[] = [
  { key: 'when', label: 'Cuando… (¿qué le pasa?)', example: 'Ej.: se acerca un examen' },
  { key: 'want', label: 'quiero… (¿qué busca?)', example: 'Ej.: que mi hija entienda las mates' },
  { key: 'goal', label: 'para… (¿para qué?)', example: 'Ej.: aprobar sin discutir en casa' },
  { key: 'brake', label: '¿Qué le frena a comprar?', example: 'Ej.: no sabe si funcionará' },
  { key: 'where', label: '¿Dónde lo encuentras?', example: 'Ej.: grupos de padres del instituto' },
];

async function copyQuestions(): Promise<void> {
  if (await copyText(interviewText())) showToast('Preguntas copiadas');
  else showToast('No se ha podido copiar: cópialas a mano.', { tone: 'error' });
}

/** Con cuántas personas has hablado y cuántas tienen el problema (formas, no solo color). */
function Talk({ talk }: { readonly talk: string }) {
  const { total, yes } = talkCount(talk);
  return (
    <section class="cs-block pu-card" id="pu-talk" aria-labelledby="pu-talk-t">
      <h3 id="pu-talk-t">Habla con {TALK_GOAL} personas</h3>
      <MethodHelp>
        Antes de gastar dinero, pregunta a gente de tu público por lo que ya hace hoy, no por tu idea. Si
        varias ya gastan tiempo o dinero en resolverlo, el problema es de verdad.
      </MethodHelp>
      <div class="pu-dots" aria-hidden="true">
        {Array.from({ length: Math.max(TALK_GOAL, total) }, (_, i) => (
          <i key={i} class={talk[i] ? `is-${talk[i] ?? ''}` : ''}>
            {talk[i] === 'y' ? '✓' : talk[i] === 'n' ? '✕' : ''}
          </i>
        ))}
      </div>
      <p class="pu-count" role="status">
        {total
          ? `Has hablado con ${String(total)}: ${String(yes)} ${yes === 1 ? 'tiene' : 'tienen'} el problema.`
          : 'Aún no has hablado con nadie.'}
      </p>
      <div class="pu-actions">
        <button type="button" class="btn btn--small" onClick={() => void addTalk('y')}>
          Tiene el problema
        </button>
        <button type="button" class="btn btn--small btn--ghost" onClick={() => void addTalk('n')}>
          No lo tiene
        </button>
        {total > 0 && (
          <button type="button" class="cs-link" onClick={() => void addTalk('undo')}>
            Quitar la última
          </button>
        )}
      </div>
      <details class="cs-what pu-ask">
        <summary>Qué preguntarles</summary>
        <ol>
          {INTERVIEW_QUESTIONS.map((q) => (
            <li key={q}>{q}</li>
          ))}
        </ol>
        <button type="button" class="btn btn--small" onClick={() => void copyQuestions()}>
          Copiar preguntas
        </button>
      </details>
    </section>
  );
}

export function IdealClient({ panel }: { readonly panel: PanelObject | null }) {
  const { ideal, talk } = publicoData(panel);
  const audience = audienceOf(panel);
  const [chosen] = useState(whyOf(panel, 'audience') !== '');
  const told = Boolean(ideal.when || ideal.want || ideal.goal);
  const [started] = useState(told || Boolean(ideal.brake || ideal.where));
  return (
    <>
      <section class="cs-block" id="pu-me" aria-labelledby="pu-me-t">
        <h3 id="pu-me-t">Tu público</h3>
        <Field label="A quién le vendes" value={audience} onSave={(v) => void saveAudience(v)} />
        {audience && (
          <details class="cs-more" open={chosen}>
            <summary>¿Por qué ellos?</summary>
            <div>
              <Why panel={panel} decision="audience" />
            </div>
          </details>
        )}
      </section>
      <Talk talk={talk} />
      <details class="cs-more" open={started}>
        <summary>Tu cliente ideal: qué le pasa y qué busca</summary>
        {told && (
          <blockquote class="pu-job">
            Cuando <b>{ideal.when || '…'}</b>, quiero <b>{ideal.want || '…'}</b> para{' '}
            <b>{ideal.goal || '…'}</b>.
          </blockquote>
        )}
        {FIELDS.map((f) => (
          <Field
            key={f.key}
            label={f.label}
            placeholder={f.example}
            value={ideal[f.key]}
            onSave={(v) => void saveIdeal({ [f.key]: v })}
          />
        ))}
        <p class="fine">
          «Cuando…, quiero…, para…» explica para qué te contrataría alguien: úsalo en tu web y tus anuncios.
          Compruébalo hablando con personas así.
        </p>
      </details>
    </>
  );
}
