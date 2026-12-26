/**
 * Tres piezas del análisis exprés, cada una en su apartado: las quejas de tus rivales (Público y
 * Opiniones), el semáforo (Producto) y tu frase (Estrategia). Se guardan solas según escribes.
 */
import { useState } from 'preact/hooks';
import type { PanelObject } from '../../../classic/panel';
import { boardGap, boardOf } from '../../../domain/compite/board';
import {
  CRITERIA,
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
import type { MyRival } from '../../../domain/compite/myRivals';
import { changeMyRival, savePhrase, savePromise, setLight, toggleCriterion } from '../../../state/compite';
import { Choices } from '../areas/Choices';
import { Field } from '../Field';

const LIGHTS: readonly { readonly id: Light; readonly label: string; readonly mark: string }[] = [
  { id: 'g', label: 'bien', mark: '✓' },
  { id: 'y', label: 'normal', mark: '–' },
  { id: 'r', label: 'mal', mark: '✕' },
];

export function Complaints({
  rivals,
  promise,
}: {
  readonly rivals: readonly MyRival[];
  readonly promise: string;
}) {
  const ideas = hookIdeas(rivals);
  if (!rivals.length) return <p class="ex-help">Primero apunta un rival en el apartado Competidores.</p>;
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

export function Traffic({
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

export function Sentence({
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
