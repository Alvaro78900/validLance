/**
 * Análisis exprés en cuatro pasos: tus rivales, sus quejas, el semáforo y tu frase. Se guarda solo
 * según escribes y se puede cambiar cuando quieras.
 */
import { useState } from 'preact/hooks';
import type { PanelObject } from '../../../classic/panel';
import { boardGap, boardOf } from '../../../domain/compite/board';
import {
  CRITERIA,
  EXPRESS_RIVALS,
  MAX_CRITERIA,
  ME,
  MIN_CRITERIA,
  advantages,
  hookIdeas,
  lightsOf,
  mainRival,
  phrase,
  phraseOf,
  promiseOf,
  type Light,
} from '../../../domain/compite/express';
import { BILLING, RIVAL_TYPES, myRivals, type MyRival } from '../../../domain/compite/myRivals';
import {
  addMyRival,
  changeMyRival,
  removeMyRival,
  savePhrase,
  savePromise,
  setLight,
  toggleCriterion,
} from '../../../state/compite';
import { Icon } from '../../../ui/Icon';
import { Field } from '../Field';
import { BoardStep } from './BoardStep';

type Step = 'rivals' | 'complaints' | 'map' | 'lights' | 'phrase';

const LIGHTS: readonly { readonly id: Light; readonly label: string; readonly mark: string }[] = [
  { id: 'g', label: 'bien', mark: '✓' },
  { id: 'y', label: 'normal', mark: '–' },
  { id: 'r', label: 'mal', mark: '✕' },
];

function Choices<T extends string>({
  legend,
  options,
  value,
  onPick,
}: {
  readonly legend: string;
  readonly options: readonly { readonly id: T; readonly label: string }[];
  readonly value: T | '';
  readonly onPick: (id: T | '') => void;
}) {
  return (
    <fieldset class="ex-set">
      <legend>{legend}</legend>
      <div class="ex-chips">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            class="ex-chip"
            aria-pressed={value === o.id}
            onClick={() => {
              onPick(value === o.id ? '' : o.id);
            }}
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function Rivals({ rivals }: { readonly rivals: readonly MyRival[] }) {
  const [name, setName] = useState('');
  const add = () => {
    if (!name.trim()) return;
    void addMyRival(name);
    setName('');
  };
  return (
    <>
      <p class="ex-help">Apunta de 3 a 5. Solo el nombre es obligatorio.</p>
      {rivals.map((r) => (
        <article key={r.id} class="ex-card" aria-label={r.name}>
          <header>
            <h4>{r.name}</h4>
            <button
              type="button"
              class="ex-x"
              aria-label={`Quitar ${r.name}`}
              onClick={() => void removeMyRival(r.id, r.name)}
            >
              <Icon name="close" size={16} />
            </button>
          </header>
          <Field label="Web o red social" value={r.web} onSave={(web) => void changeMyRival(r.id, { web })} />
          <Choices
            legend="Tipo"
            options={RIVAL_TYPES}
            value={r.type}
            onPick={(type) => void changeMyRival(r.id, { type })}
          />
          {r.type !== '' && <p class="ex-help">{RIVAL_TYPES.find((t) => t.id === r.type)?.help}</p>}
          <Choices
            legend="Cómo cobra"
            options={BILLING}
            value={r.billing}
            onPick={(billing) => void changeMyRival(r.id, { billing })}
          />
        </article>
      ))}
      {rivals.length < EXPRESS_RIVALS && (
        <form
          class="ex-add"
          onSubmit={(e) => {
            e.preventDefault();
            add();
          }}
        >
          <input
            class="text-input"
            aria-label="Nombre del rival"
            placeholder="Nombre del rival"
            maxLength={40}
            value={name}
            onInput={(e) => {
              setName(e.currentTarget.value);
            }}
          />
          <button type="submit" class="btn btn--primary btn--small">
            Sumar rival
          </button>
        </form>
      )}
      <details class="ex-help">
        <summary>¿Directo, indirecto o sustituto?</summary>
        {RIVAL_TYPES.map((t) => (
          <p key={t.id}>
            <b>{t.label}:</b> {t.help}
          </p>
        ))}
      </details>
    </>
  );
}

function Complaints({ rivals, promise }: { readonly rivals: readonly MyRival[]; readonly promise: string }) {
  const ideas = hookIdeas(rivals);
  if (!rivals.length) return <p class="ex-help">Primero apunta un rival en el paso 1.</p>;
  return (
    <>
      <p class="ex-help">Abre sus reseñas de 1 a 3 estrellas y copia lo que más se repite.</p>
      {rivals.map((r) => (
        <article key={r.id} class="ex-card" aria-label={`Reseñas de ${r.name}`}>
          <h4>{r.name}</h4>
          <Field
            label="¿De qué se quejan una y otra vez?"
            value={r.bad}
            multiline
            onSave={(bad) => void changeMyRival(r.id, { bad })}
          />
          <Field
            label="¿Qué es lo mínimo que hacen bien?"
            value={r.good}
            multiline
            onSave={(good) => void changeMyRival(r.id, { good })}
          />
        </article>
      ))}
      {ideas.length > 0 && (
        <div class="ex-ideas">
          <h4>Ideas de gancho (sugerencias, elige o cambia)</h4>
          {ideas.map((idea) => (
            <button
              key={idea}
              type="button"
              class="ex-idea"
              aria-pressed={promise === idea}
              onClick={() => void savePromise(idea)}
            >
              {idea}
            </button>
          ))}
        </div>
      )}
      <Field label="Tu propuesta en una frase" value={promise} onSave={(v) => void savePromise(v)} />
    </>
  );
}

function Traffic({
  panel,
  rivals,
}: {
  readonly panel: PanelObject | null;
  readonly rivals: readonly MyRival[];
}) {
  const [own, setOwn] = useState('');
  const lights = lightsOf(panel);
  const wins = advantages(lights, rivals);
  const columns = [{ id: ME, name: 'Tu idea' }, ...rivals];
  const options = [...new Set([...CRITERIA, ...lights.criteria])];
  return (
    <>
      <p class="ex-help">
        Elige de {MIN_CRITERIA} a {MAX_CRITERIA} cosas que le importan a tu cliente y pulsa un color.
      </p>
      <div class="ex-chips" role="group" aria-label="Criterios">
        {options.map((c) => (
          <button
            key={c}
            type="button"
            class="ex-chip"
            aria-pressed={lights.criteria.includes(c)}
            disabled={!lights.criteria.includes(c) && lights.criteria.length >= MAX_CRITERIA}
            onClick={() => void toggleCriterion(c)}
          >
            {c}
          </button>
        ))}
      </div>
      <form
        class="ex-add"
        onSubmit={(e) => {
          e.preventDefault();
          if (own.trim() && !lights.criteria.includes(own.trim())) void toggleCriterion(own);
          setOwn('');
        }}
      >
        <input
          class="text-input"
          aria-label="Otro criterio"
          placeholder="Otro criterio"
          maxLength={30}
          value={own}
          onInput={(e) => {
            setOwn(e.currentTarget.value);
          }}
        />
        <button type="submit" class="btn btn--small">
          Sumar
        </button>
      </form>
      {lights.criteria.map((c) => (
        <article key={c} class={`ex-card${wins.includes(c) ? ' ex-card--win' : ''}`} aria-label={c}>
          <header>
            <h4>{c}</h4>
            {wins.includes(c) && <span class="ex-win">Aquí ganas</span>}
          </header>
          {columns.map((col) => (
            <div key={col.id} class="ex-row" role="group" aria-label={`${col.name} en ${c}`}>
              <span>{col.name}</span>
              {LIGHTS.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  class={`ex-light ex-light--${l.id}`}
                  aria-label={`${col.name} en ${c}: ${l.label}`}
                  aria-pressed={lights.marks[c]?.[col.id] === l.id}
                  onClick={() => void setLight(c, col.id, l.id)}
                >
                  {l.mark}
                </button>
              ))}
            </div>
          ))}
        </article>
      ))}
    </>
  );
}

function Sentence({
  panel,
  rivals,
}: {
  readonly panel: PanelObject | null;
  readonly rivals: readonly MyRival[];
}) {
  const [chosen, setChosen] = useState('');
  const [picked, setPicked] = useState('');
  const [copied, setCopied] = useState('');
  const lights = lightsOf(panel);
  const wins = advantages(lights, rivals);
  const rival = mainRival(rivals, chosen);
  const fromMap = boardGap(
    boardOf(panel),
    ME,
    rivals.map((r) => r.id),
  );
  const gaps = [...wins, ...(fromMap ? [fromMap] : [])];
  const gap = gaps.includes(picked) ? picked : (gaps[0] ?? '');
  const result = phrase(rival, gap, promiseOf(panel));
  const saved = phraseOf(panel);
  const copy = (value: string) => {
    navigator.clipboard.writeText(value).then(
      () => {
        setCopied('Copiada');
      },
      () => {
        setCopied('No se ha podido copiar: mantén pulsado el texto para copiarlo.');
      },
    );
  };
  return (
    <>
      {rivals.length > 1 && (
        <Choices
          legend="Tu rival principal"
          options={rivals.map((r) => ({ id: r.id, label: r.name }))}
          value={rival?.id ?? ''}
          onPick={(id) => {
            setChosen(id);
          }}
        />
      )}
      {gaps.length > 1 && (
        <Choices
          legend="Tu hueco"
          options={gaps.map((g) => ({ id: g, label: g }))}
          value={gap}
          onPick={setPicked}
        />
      )}
      {result.text ? (
        <div class="ex-phrase">
          <p>{result.text}</p>
          <div class="ex-chips">
            <button
              type="button"
              class="btn btn--primary btn--small"
              onClick={() => void savePhrase(result.text)}
            >
              Guardar en el proyecto
            </button>
            <button
              type="button"
              class="btn btn--small"
              onClick={() => {
                copy(result.text);
              }}
            >
              Copiar
            </button>
          </div>
          <p class="ex-help" role="status">
            {copied || (saved === result.text ? 'Guardada.' : '')}
          </p>
        </div>
      ) : (
        <div class="ex-card">
          <p>Para escribir tu frase falta:</p>
          <ul>
            {result.missing.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

export function Express({ panel }: { readonly panel: PanelObject | null }) {
  const [step, setStep] = useState<Step | null>(null);
  const rivals = myRivals(panel).slice(0, EXPRESS_RIVALS);
  const lights = lightsOf(panel);
  const steps: readonly { readonly id: Step; readonly title: string; readonly state: string }[] = [
    { id: 'rivals', title: 'Rivales', state: `${String(rivals.length)} de ${String(EXPRESS_RIVALS)}` },
    {
      id: 'complaints',
      title: 'Quejas',
      state: `${String(rivals.filter((r) => r.bad.trim()).length)} apuntadas`,
    },
    { id: 'map', title: 'Mapa', state: `${String(Object.keys(boardOf(panel).points).length)} puestas` },
    { id: 'lights', title: 'Semáforo', state: `${String(lights.criteria.length)} criterios` },
    { id: 'phrase', title: 'Tu frase', state: phraseOf(panel) ? 'guardada' : 'pendiente' },
  ];
  return (
    <section class="sp-block ex" aria-labelledby="ex-t">
      <h3 id="ex-t">Análisis exprés · 5 minutos</h3>
      <ol class="ex-steps">
        {steps.map((s, i) => (
          <li key={s.id}>
            <button
              type="button"
              class="ex-step"
              aria-expanded={step === s.id}
              onClick={() => {
                setStep(step === s.id ? null : s.id);
              }}
            >
              <span class="ex-n" aria-hidden="true">
                {i + 1}
              </span>{' '}
              <b>{s.title}</b> <small>{s.state}</small>
            </button>
          </li>
        ))}
      </ol>
      {step === 'rivals' && <Rivals rivals={rivals} />}
      {step === 'complaints' && <Complaints rivals={rivals} promise={promiseOf(panel)} />}
      {step === 'map' && <BoardStep panel={panel} rivals={rivals} />}
      {step === 'lights' && <Traffic panel={panel} rivals={rivals} />}
      {step === 'phrase' && <Sentence panel={panel} rivals={rivals} />}
    </section>
  );
}
