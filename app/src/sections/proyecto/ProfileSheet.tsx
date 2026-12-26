/**
 * «Contarle a Astro mi situación»: las 5 preguntas de la clásica (nombre, situación, objetivo, tiempo y
 * dinero, y un resumen) con las que Astro prepara tu hoja de ruta. Nada se guarda hasta «Preparar mis tareas»
 * (o «Guardar cambios»), salvo si pulsas «Saltar por ahora», que guarda lo que hayas contestado.
 */
import { useEffect, useId, useRef, useState } from 'preact/hooks';
import { cleanName, cleanText, firstName, profileSummary, readProfile } from '../../domain/route/profile';
import { ROUTE_OPTIONS, type ProfileQuestion } from '../../domain/route/route';
import { classic } from '../../state/classic';
import { clearProfile, saveProfile, skipProfile, type ProfileDraft } from '../../state/project';
import { Icon } from '../../ui/Icon';
import { Sheet } from '../../ui/Sheet';

const STEPS = 5;
const SUMMARY = STEPS - 1;
const NAME_NEEDED = 'Dime cómo te llamo o pulsa «Prefiero no decirlo».';

interface ProfileSheetProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

/** «Lucía, ¿qué quieres conseguir?» (con tu nombre delante, como la clásica). */
function withName(name: string, question: string): string {
  const first = firstName(name);
  return first
    ? `${first}, ${question.replace(/^([¿¡]?)(\S)/, (_m, mark: string, c: string) => mark + c.toLowerCase())}`
    : question;
}

interface ChoiceProps {
  readonly question: ProfileQuestion;
  readonly legend: string;
  readonly chips?: boolean;
  readonly draft: ProfileDraft;
  readonly onPick: (question: ProfileQuestion, id: string | number) => void;
}

/** Un grupo de opciones: una sola (botones de radio) o varias (casillas). */
function Choice({ question, legend, chips = false, draft, onPick }: ChoiceProps) {
  const name = useId();
  const multi = question === 'res' || question === 'when';
  return (
    <fieldset class={`pick-group${chips ? ' pick-group--chips' : ''}`}>
      <legend class="field-label">{legend}</legend>
      <div class="pick-list">
        {ROUTE_OPTIONS[question].map((option) => {
          const checked =
            question === 'res' || question === 'when'
              ? draft[question].includes(String(option.id))
              : String(draft[question]) === String(option.id);
          return (
            <label key={option.id} class="pick">
              <input
                type={multi ? 'checkbox' : 'radio'}
                name={name}
                value={String(option.id)}
                checked={checked}
                onChange={() => {
                  onPick(question, option.id);
                }}
              />
              <span class="pick-text">
                <b>{option.l}</b>
                {option.s && !chips ? <small>{option.s}</small> : null}
              </span>
              {!chips && (
                <span class="pick-check" aria-hidden="true">
                  <Icon name="check" size={18} />
                </span>
              )}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

const emptyDraft = (): ProfileDraft => {
  const p = readProfile(classic.value.panel);
  return {
    name: p.name,
    occ: p.occ,
    res: [...p.res],
    goal: p.goal,
    goalTxt: p.goalTxt,
    hours: p.hours,
    when: [...p.when],
    cap: p.cap,
  };
};

export function ProfileSheet({ open, onClose }: ProfileSheetProps) {
  const ids = useId();
  const [mode, setMode] = useState<'first' | 'edit'>('first');
  const [step, setStep] = useState(0);
  /** Paso del resumen al que volver tras «Cambiar» (-1: ninguno). */
  const [returnTo, setReturnTo] = useState(-1);
  const [draft, setDraft] = useState<ProfileDraft>(emptyDraft);
  const [nameError, setNameError] = useState('');
  const [sureDelete, setSureDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);

  // Al abrir: si ya tienes perfil, se abre en el resumen para cambiar lo que quieras.
  useEffect(() => {
    if (!open) return;
    const done = readProfile(classic.value.panel).done;
    setMode(done ? 'edit' : 'first');
    setStep(done ? SUMMARY : 0);
    setReturnTo(-1);
    setDraft(emptyDraft());
    setNameError('');
    setSureDelete(false);
  }, [open]);

  // En cada paso, el foco va a la pregunta (o al nombre), para que el lector de pantalla la lea.
  useEffect(() => {
    if (!open) return;
    const target = step === 0 ? nameInput.current : heading.current;
    target?.focus({ preventScroll: true });
  }, [open, step]);

  const pick = (question: ProfileQuestion, id: string | number): void => {
    setDraft((current) => {
      if (question === 'res' || question === 'when') {
        const list = current[question].includes(String(id))
          ? current[question].filter((value) => value !== String(id))
          : [...current[question], String(id)];
        // «Primera vez» y «Ya he emprendido» no van juntas: gana la que acabas de marcar.
        const clean =
          question === 'res' && id === 'nov'
            ? list.filter((value) => value !== 'exp')
            : question === 'res' && id === 'exp'
              ? list.filter((value) => value !== 'nov')
              : list;
        return { ...current, [question]: clean };
      }
      if (question === 'hours') return { ...current, hours: Number(id) };
      return { ...current, [question]: String(id) };
    });
  };

  const finish = async (): Promise<void> => {
    setBusy(true);
    const ok = await saveProfile(draft, mode);
    setBusy(false);
    if (ok) onClose();
  };

  const next = (): void => {
    if (step === 0) {
      const name = cleanName(draft.name);
      if (!name) {
        setNameError(NAME_NEEDED);
        nameInput.current?.focus();
        return;
      }
      setDraft({ ...draft, name });
    }
    if (returnTo >= 0) {
      setStep(returnTo);
      setReturnTo(-1);
      return;
    }
    if (step >= SUMMARY) {
      void finish();
      return;
    }
    setStep(step + 1);
  };

  const back = (): void => {
    if (returnTo >= 0) {
      setStep(returnTo);
      setReturnTo(-1);
      return;
    }
    if (step > 0) setStep(step - 1);
  };

  const skip = async (): Promise<void> => {
    setBusy(true);
    const ok = await skipProfile(draft);
    setBusy(false);
    if (ok) onClose();
  };

  const remove = async (): Promise<void> => {
    if (!sureDelete) {
      setSureDelete(true);
      return;
    }
    setBusy(true);
    const ok = await clearProfile();
    setBusy(false);
    if (ok) onClose();
  };

  const edit = mode === 'edit';
  const summary = profileSummary(draft);
  const title =
    step === 0
      ? 'Hola, soy Astro. ¿Cómo te llamo?'
      : step === 1
        ? withName(draft.name, '¿Cuál es tu situación ahora?')
        : step === 2
          ? withName(draft.name, '¿Qué quieres conseguir?')
          : step === 3
            ? withName(draft.name, '¿Con cuánto tiempo y dinero cuentas?')
            : edit
              ? summary.name
                ? `${summary.name}, este es tu perfil`
                : 'Este es tu perfil'
              : summary.name
                ? `Esto es lo que entendí, ${summary.name}`
                : 'Esto es lo que entendí';
  const kicker = [
    'Antes de empezar',
    'Paso 2 de 5 · Tu situación',
    'Paso 3 de 5 · Tu objetivo',
    'Paso 4 de 5 · Tiempo y recursos',
    edit ? 'Tu perfil' : 'Paso 5 de 5 · Resumen',
  ][step];
  const lead = [
    'Te hago 4 preguntas rápidas para adaptar las tareas a tu tiempo, tus recursos y tus objetivos. Lo que contestes se guarda solo en tu navegador.',
    'Así sé cuánto tiempo real tienes y qué cuidar.',
    'No hay respuesta mejor ni peor: cambia el ritmo y lo que priorizo.',
    'Sin presupuesto también se puede validar: las tareas se adaptan a lo que tengas.',
    edit
      ? 'Si algo cambia, ajústalo y reajusto tus tareas al momento.'
      : 'Con esto preparo tus tareas. Podrás cambiarlo cuando quieras desde Tu proyecto.',
  ][step];

  const row = (label: string, value: string, target: number) => (
    <div class="summary-row" key={label}>
      <span>
        <small>{label}</small>
        {value ? <b>{value}</b> : <i>Sin responder</i>}
      </span>
      <button
        type="button"
        class="text-link"
        aria-label={`Cambiar ${label.toLowerCase()}`}
        onClick={() => {
          setReturnTo(step);
          setStep(target);
        }}
      >
        Cambiar
      </button>
    </div>
  );

  const nextLabel =
    step === SUMMARY && returnTo < 0
      ? edit
        ? 'Guardar cambios'
        : 'Preparar mis tareas'
      : returnTo >= 0
        ? 'Listo'
        : 'Continuar';

  return (
    <Sheet
      open={open}
      title={edit ? 'Tu perfil y tus tareas' : 'Contarle a Astro mi situación'}
      onClose={onClose}
    >
      <form
        class="profile-form"
        onSubmit={(event) => {
          event.preventDefault();
          next();
        }}
      >
        <div class="profile-head">
          <p class="eyebrow">{kicker}</p>
          <h3 ref={heading} tabIndex={-1} class="profile-title" id={`${ids}-t`}>
            {title}
          </h3>
          <p class="muted">{lead}</p>
        </div>

        <div class="profile-body" aria-live="polite">
          {step === 0 && (
            <div class="stack">
              <label class="field-label" htmlFor={`${ids}-name`}>
                Tu nombre
              </label>
              <input
                ref={nameInput}
                id={`${ids}-name`}
                class="text-input"
                type="text"
                maxLength={30}
                autoComplete="given-name"
                enterKeyHint="next"
                placeholder="Por ejemplo, Lucía"
                aria-invalid={nameError ? true : undefined}
                aria-describedby={`${ids}-name-error`}
                value={draft.name}
                onInput={(event) => {
                  setNameError('');
                  setDraft({ ...draft, name: event.currentTarget.value });
                }}
                onBlur={(event) => {
                  setDraft({ ...draft, name: cleanName(event.currentTarget.value) });
                }}
              />
              <p id={`${ids}-name-error`} class="form-error" role="alert">
                {nameError}
              </p>
              <button
                type="button"
                class="text-link"
                onClick={() => {
                  setNameError('');
                  setDraft({ ...draft, name: '' });
                  setStep(1);
                }}
              >
                Prefiero no decirlo
              </button>
            </div>
          )}
          {step === 1 && (
            <>
              <Choice question="occ" legend="Ahora mismo" draft={draft} onPick={pick} />
              <Choice
                question="res"
                legend="Qué más te describe (elige las que quieras)"
                chips
                draft={draft}
                onPick={pick}
              />
            </>
          )}
          {step === 2 && (
            <>
              <Choice question="goal" legend="Mi objetivo principal" draft={draft} onPick={pick} />
              <div class="stack">
                <label class="field-label" htmlFor={`${ids}-goal`}>
                  Con tus palabras <span class="fine">(opcional)</span>
                </label>
                <input
                  id={`${ids}-goal`}
                  class="text-input"
                  type="text"
                  maxLength={160}
                  enterKeyHint="next"
                  placeholder="Ej.: llegar a 800 € al mes antes de verano"
                  value={draft.goalTxt}
                  onInput={(event) => {
                    setDraft({ ...draft, goalTxt: event.currentTarget.value });
                  }}
                  onBlur={(event) => {
                    setDraft({ ...draft, goalTxt: cleanText(event.currentTarget.value, 160) });
                  }}
                />
              </div>
            </>
          )}
          {step === 3 && (
            <>
              <Choice
                question="hours"
                legend="Horas por semana para tu proyecto"
                chips
                draft={draft}
                onPick={pick}
              />
              <Choice
                question="when"
                legend="Cuándo sueles poder (elige las que quieras)"
                chips
                draft={draft}
                onPick={pick}
              />
              <Choice
                question="cap"
                legend="Presupuesto para probar tu idea"
                chips
                draft={draft}
                onPick={pick}
              />
            </>
          )}
          {step === SUMMARY && (
            <div class="summary">
              {row('Nombre', summary.name, 0)}
              {row('Situación', [summary.occ, ...summary.res].filter(Boolean).join(' · '), 1)}
              {row('Objetivo', [summary.goal, summary.goalTxt].filter(Boolean).join(' · '), 2)}
              {row('Tiempo', [summary.hours, summary.when.join(', ')].filter(Boolean).join(' · '), 3)}
              {row('Presupuesto', summary.cap, 3)}
              {edit && (
                <button
                  type="button"
                  class={`text-link text-link--danger${sureDelete ? ' is-sure' : ''}`}
                  disabled={busy}
                  onClick={() => void remove()}
                >
                  {sureDelete
                    ? 'Pulsa otra vez para borrar tu perfil y tus tareas'
                    : 'Borrar mi perfil de este navegador'}
                </button>
              )}
            </div>
          )}
        </div>

        <div class="sheet-actions">
          <div class="step-dots" aria-hidden="true">
            {Array.from({ length: STEPS }, (_v, i) => (
              <i key={i} class={i === step ? 'on' : i < step ? 'ok' : ''} />
            ))}
          </div>
          {!edit && (
            <button type="button" class="text-link" disabled={busy} onClick={() => void skip()}>
              Saltar por ahora
            </button>
          )}
          {step > 0 && !(edit && step === SUMMARY && returnTo < 0) && (
            <button type="button" class="btn" onClick={back}>
              {returnTo >= 0 ? 'Cancelar' : 'Atrás'}
            </button>
          )}
          <button type="submit" class="btn btn--primary" disabled={busy}>
            {nextLabel} <Icon name="chevron" size={18} />
          </button>
        </div>
      </form>
    </Sheet>
  );
}
