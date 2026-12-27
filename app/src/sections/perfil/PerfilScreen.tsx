/**
 * La primera vez: Astro te pregunta de una en una, «tu perfil» crece como una constelación y, al final,
 * Astro lo procesa y nace tu proyecto. Solo pasa una vez: quien ya tiene proyecto va directo a él.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { goBack, navigate, restartAt } from '../../app/navigation';
import { PERFIL_STEPS, type PerfilStep } from '../../app/router';
import { IDEA_MAX, checkIdea } from '../../domain/project/entry';
import {
  OPTIONS,
  QUESTIONS,
  QUESTION_TEXT,
  answeredList,
  processSteps,
  type Option,
  type ProcessStep,
  type QuestionId,
} from '../../domain/project/firstTime';
import type { ProfileData, StarState } from '../../engine/profile';
import { classic, isFirstTime } from '../../state/classic';
import { answer, answers, createProject, forgetAnswers } from '../../state/firstTime';
import { tapFeedback } from '../../state/haptics';
import { isStill, usesFilm } from '../../state/visual';
import { useNextStill } from '../../ui/Film';
import { Icon, isIconName } from '../../ui/Icon';
import { Stars } from './Stars';
import './perfil.css';

type Point = { readonly x: number; readonly y: number };

const centerOf = (el: Element): Point => {
  const { x, y, width, height } = el.getBoundingClientRect();
  return { x: x + width / 2, y: y + height / 2 };
};

function enterProject(): void {
  restartAt({ kind: 'tab', tab: 'proyecto' });
  forgetAnswers();
  requestAnimationFrame(() => {
    document.getElementById('proj-name')?.focus({ preventScroll: true });
  });
}

/** Lleva el foco al título de cada pantalla, para que un lector de pantalla la lea. */
function useTitleFocus(step: PerfilStep) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
  }, [step]);
  return title;
}

interface AnswerProps {
  readonly question: QuestionId;
  readonly onAnswer: (value: string | null, from: Element, otro?: string) => void;
}

function Choices({ question, onAnswer }: AnswerProps & { readonly question: Exclude<QuestionId, 'idea'> }) {
  const given = answers.value[question];
  const [naming, setNaming] = useState(false);
  const [custom, setCustom] = useState(answers.value.otro ?? '');
  const ids = useId();
  const grid = question === 'negocio';
  if (naming)
    return (
      <form
        class="perfil-write"
        onSubmit={(event) => {
          event.preventDefault();
          onAnswer('otro', event.currentTarget, custom);
        }}
      >
        <label class="field-label" htmlFor={`${ids}-otro`}>
          Descríbelo con tus palabras <span class="fine">(opcional)</span>
        </label>
        <input
          id={`${ids}-otro`}
          class="text-input"
          maxLength={60}
          autoComplete="off"
          value={custom}
          ref={(el) => {
            if (el && document.activeElement !== el && !custom) el.focus();
          }}
          onInput={(event) => {
            setCustom(event.currentTarget.value);
          }}
        />
        <button type="submit" class="btn btn--primary btn--wide">
          Siguiente
        </button>
        <button
          type="button"
          class="btn btn--ghost btn--wide"
          onClick={() => {
            setNaming(false);
          }}
        >
          Ver todas las opciones
        </button>
      </form>
    );
  return (
    <div class={`answers${grid ? ' answers--grid' : ''}`} role="group" aria-labelledby="perfil-title">
      {OPTIONS[question].map((option: Option) => (
        <button
          key={option.id}
          type="button"
          class="answer"
          aria-pressed={given === option.id}
          onClick={(event) => {
            if (question === 'negocio' && option.id === 'otro') setNaming(true);
            else onAnswer(option.id, event.currentTarget);
          }}
        >
          {option.icon && isIconName(option.icon) && <Icon name={option.icon} size={20} />}
          <span>{option.label}</span>
        </button>
      ))}
    </div>
  );
}

function Idea({ onAnswer }: Pick<AnswerProps, 'onAnswer'>) {
  const [text, setText] = useState(answers.value.idea ?? '');
  const [error, setError] = useState('');
  const submit = (from: Element): void => {
    const checked = checkIdea(text);
    if (checked.ok) onAnswer(checked.idea, from);
    else setError('Escríbela en una frase corta (10 letras o más) o salta la pregunta.');
  };
  return (
    <form
      class="perfil-write"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit(event.currentTarget);
      }}
    >
      <textarea
        class="idea-input"
        rows={3}
        maxLength={IDEA_MAX}
        autoComplete="off"
        aria-labelledby="perfil-title"
        aria-describedby="perfil-error"
        aria-invalid={error ? 'true' : undefined}
        placeholder="Qué ofreces y para quién, en una frase"
        value={text}
        onInput={(event) => {
          setText(event.currentTarget.value);
          if (error) setError('');
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || event.shiftKey) return;
          event.preventDefault();
          submit(event.currentTarget);
        }}
      />
      <p id="perfil-error" class="form-error" role="alert">
        {error}
      </p>
      <button type="submit" class="btn btn--primary btn--wide">
        Siguiente
      </button>
    </form>
  );
}

function Question({ question }: { readonly question: QuestionId }) {
  const index = QUESTIONS.indexOf(question);
  const title = useTitleFocus(question);
  const [origin, setOrigin] = useState<Point | null>(null);
  const [leaving, setLeaving] = useState(false);
  useNextStill('astro');
  const data: ProfileData = {
    stars: answeredList(answers.value).map((on): StarState => (on ? 'encendida' : 'pendiente')),
    current: index,
  };
  const onAnswer = (value: string | null, from: Element, otro = ''): void => {
    tapFeedback();
    setOrigin(value === null ? null : centerOf(from));
    answer(question, value, otro);
    navigate({ kind: 'perfil', step: PERFIL_STEPS[index + 1] ?? 'listo' });
  };
  return (
    <main class={`perfil${usesFilm() ? ' is-film' : ''}`}>
      <header class="perfil-top">
        <button
          type="button"
          class="icon-btn"
          aria-label="Volver"
          onClick={() => {
            goBack();
          }}
        >
          <Icon name="back" />
        </button>
        <p class="perfil-count">
          <span class="sr-only">Pregunta </span>
          {index + 1} de {QUESTIONS.length}
        </p>
        <button
          type="button"
          class="text-link"
          disabled={leaving}
          onClick={() => {
            setLeaving(true);
            void createProject().then((ok) => {
              if (ok) enterProject();
              else setLeaving(false);
            });
          }}
        >
          Saltar todo
        </button>
      </header>
      <Stars data={data} place="cielo" origin={origin} />
      <section key={question} class="perfil-ask" aria-labelledby="perfil-title">
        <p class="eyebrow">Astro</p>
        <h1 ref={title} id="perfil-title" class="perfil-title" tabIndex={-1}>
          {QUESTION_TEXT[question].ask}
        </h1>
        {question === 'idea' ? (
          <Idea onAnswer={onAnswer} />
        ) : (
          <Choices question={question} onAnswer={onAnswer} />
        )}
        <button
          type="button"
          class="text-link perfil-skip"
          onClick={(event) => {
            onAnswer(null, event.currentTarget);
          }}
        >
          Saltar esta pregunta
        </button>
      </section>
    </main>
  );
}

const FIRST_STEP_MS = 850;
const STEP_MS = 620;

/** «Astro procesa tu perfil»: guarda de verdad y va contando lo que ha hecho. */
function Processing() {
  const title = useTitleFocus('listo');
  const given = useRef(answers.value);
  const [steps, setSteps] = useState<readonly ProcessStep[]>([]);
  const [done, setDone] = useState(0);
  const still = isStill();
  useNextStill('agujero');

  useEffect(() => {
    void createProject().then((ok) => {
      if (ok) setSteps(processSteps(given.current, classic.value.panel ?? {}, classic.value.agentIdea));
      // El aviso ya ha dicho qué ha pasado: se vuelve a la última pregunta con las respuestas puestas.
      else goBack();
    });
  }, []);

  // Con movimiento, un paso detrás de otro y se entra solo. Con la imagen quieta sale todo ya y tú entras.
  useEffect(() => {
    if (!steps.length) return;
    if (still) {
      setDone(steps.length);
      return;
    }
    const timer = setTimeout(
      () => {
        if (done < steps.length) setDone(done + 1);
        else enterProject();
      },
      done === 0 ? FIRST_STEP_MS : done < steps.length ? STEP_MS : STEP_MS * 1.6,
    );
    return () => {
      clearTimeout(timer);
    };
  }, [steps, done, still]);

  const shown = steps.slice(0, done);
  const taken = new Set(shown.flatMap((step) => step.uses));
  const data: ProfileData = {
    stars: QUESTIONS.map((q): StarState =>
      !given.current[q] ? 'pendiente' : taken.has(q) && !still ? 'absorbida' : 'encendida',
    ),
    current: -1,
  };
  return (
    <main class={`perfil perfil--listo${usesFilm() ? ' is-film' : ''}`}>
      <Stars data={data} place="astro" />
      <section class="perfil-ask" aria-labelledby="perfil-title">
        <h1 ref={title} id="perfil-title" class="perfil-title" tabIndex={-1}>
          Astro procesa tu perfil
        </h1>
        <ol class="process" aria-live="polite" aria-relevant="additions">
          {shown.map((step) => (
            <li key={step.text}>
              <Icon name="check" size={18} />
              <span>{step.text}</span>
            </li>
          ))}
        </ol>
        <button
          type="button"
          class="btn btn--primary btn--wide"
          disabled={!steps.length}
          onClick={() => {
            tapFeedback();
            enterProject();
          }}
        >
          Entrar en mi proyecto
        </button>
      </section>
    </main>
  );
}

export function PerfilScreen({ step }: { readonly step: PerfilStep }) {
  // Se decide al entrar: el proyecto se crea aquí dentro, y eso no debe cortar la animación.
  const allowed = useRef(isFirstTime());
  const empty = step === 'listo' && allowed.current && Object.keys(answers.value).length === 0;
  const leave = !allowed.current || (step !== 'listo' && !isFirstTime());
  const started = useRef(false);
  if (step === 'listo' && !empty) started.current = true;
  const restart = empty && !started.current;
  useLayoutEffect(() => {
    if (leave) restartAt({ kind: 'tab', tab: 'proyecto' });
    else if (restart) restartAt({ kind: 'perfil', step: PERFIL_STEPS[0] });
  }, [leave, restart]);
  if (leave || restart) return null;
  return step === 'listo' ? <Processing /> : <Question question={step} />;
}
