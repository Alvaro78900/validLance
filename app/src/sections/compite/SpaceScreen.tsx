/**
 * Compite, primera pantalla: la espiral cósmica en el centro. Al tocarla se encienden las balizas
 * mientras se hace el análisis, y aparecen las estrellas «Público» y «Precio», que llevan a sus
 * apartados. Los 9 apartados están en «Ver análisis completo».
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { navigate } from '../../app/navigation';
import { hrefFor, type Route, type SubId } from '../../app/router';
import { effectivePanel } from '../../classic/state';
import { analyze } from '../../domain/compite/analyze';
import { briefText, isStale, ranBrief, ranFlow, readBrief } from '../../domain/compite/brief';
import { cleanPrice } from '../../domain/compite/decisions';
import { buildFlow } from '../../domain/compite/market';
import { readyCount, SECTIONS } from '../../domain/compite/sections';
import { MIN_IDEA, missingData, type QuestionId } from '../../domain/compite/space';
import { classic } from '../../state/classic';
import { saveAnalysis, saveAudience, saveBriefText, savePrice } from '../../state/compite';
import { reportError } from '../../state/errors';
import { PURPLE, RED } from './space/colors';
import { Question } from './space/Question';
import type { Scene } from './space/scene';
import { revealAt } from './space/spiral';
import { Beacons, Spiral } from './space/Spiral';
import './space/space.css';

type Phase = 'idle' | 'asking' | 'analyzing' | 'error';

/** Lo que se ven las balizas (el cálculo en sí es casi instantáneo). */
const ANALYZE_MS = 2600;

const calm = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const sectionRoute = (sub: SubId): Route => ({ kind: 'tab', tab: 'valida', sub });

/** Una de las dos estrellas: lleva a su apartado. */
function StarLink({
  sub,
  kind,
  name,
  hint,
  disc,
  fresh,
}: {
  readonly sub: 'publico' | 'precio';
  readonly kind: 'audience' | 'price';
  readonly name: string;
  readonly hint: string;
  readonly disc: { current: HTMLSpanElement | null };
  readonly fresh: boolean;
}) {
  const route = sectionRoute(sub);
  return (
    <a
      class={`sp-star sp-star--${kind}${fresh ? ' is-new' : ''}`}
      href={hrefFor(route)}
      onClick={(event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        navigate(route);
      }}
    >
      <span ref={disc} class="sp-disc" />
      <span class="sp-lock" aria-hidden="true" />
      <span class="sp-name">{name}</span> <span class="sp-sub">{hint}</span>
    </a>
  );
}

export function SpaceScreen() {
  const panel = classic.value.panel;
  const ran = ranBrief(panel);
  const flow = ranFlow(panel);
  const [phase, setPhase] = useState<Phase>('idle');
  const [questions, setQuestions] = useState<readonly QuestionId[]>([]);
  /** Las estrellas acaban de salir (para su animación); si ya estaban, se ven sin más. */
  const [fresh, setFresh] = useState(false);
  const born = useRef<number | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const galaxy = useRef<HTMLSpanElement>(null);
  const audience = useRef<HTMLSpanElement>(null);
  const price = useRef<HTMLSpanElement>(null);
  const scene = useRef<Scene | null>(null);
  const energy = useRef(0);
  const [drawn, setDrawn] = useState(false);
  const done = phase === 'idle' && ran !== null && flow !== null;

  // Los dibujos se cargan después de la pantalla; sin WebGL se quedan los de CSS y SVG.
  useEffect(() => {
    let alive = true;
    import('./space/scene')
      .then(({ startScene }) => {
        if (!alive || !canvas.current) return;
        scene.current = startScene(canvas.current, {
          galaxy: () => galaxy.current,
          suns: [
            { el: () => audience.current, colors: PURPLE },
            { el: () => price.current, colors: RED },
          ],
          energy: () => energy.current,
          reveal: () => revealAt(born.current, performance.now()),
        });
        setDrawn(scene.current !== null);
      })
      .catch((error: unknown) => {
        reportError(error, 'cargar los dibujos de Compite', { notify: false });
      });
    return () => {
      alive = false;
      scene.current?.stop();
      scene.current = null;
    };
  }, []);
  energy.current = phase === 'analyzing' ? 1 : 0;
  useEffect(() => {
    scene.current?.refresh();
  }, [phase, done]);

  async function run() {
    setPhase('analyzing');
    setFresh(false);
    try {
      const current = classic.value.panel ?? {};
      const viab = buildFlow(analyze(readBrief(current).inp)).rep.viab;
      const [ok] = await Promise.all([saveAnalysis(viab, new Date(), true), wait(calm() ? 0 : ANALYZE_MS)]);
      if (ok && !calm()) {
        born.current = performance.now();
        setFresh(true);
      }
      setPhase(ok ? 'idle' : 'error');
    } catch (error) {
      reportError(error, 'analizar tu competencia', { notify: false });
      setPhase('error');
    }
  }

  function start() {
    if (phase === 'analyzing') return;
    const current = classic.value.panel;
    const todo = missingData(current, briefText(current), readBrief(current ?? {}));
    if (todo.length) {
      setQuestions(todo);
      setPhase('asking');
    } else void run();
  }

  async function answer(id: QuestionId, value: string) {
    let ok = true;
    if (value) {
      if (id === 'idea') ok = await saveBriefText(value);
      else if (id === 'audience') ok = await saveAudience(value);
      else ok = await savePrice({ v: cleanPrice(value) });
    }
    if (!ok) {
      setPhase('error');
      return;
    }
    // Lo que ya se entiende de lo que acabas de escribir no se vuelve a preguntar.
    const now = classic.value.panel;
    const still = missingData(now, briefText(now), readBrief(now ?? {}));
    const rest = questions.slice(1).filter((q) => still.includes(q));
    setQuestions(rest);
    if (!rest.length) void run();
  }

  const status =
    phase === 'analyzing'
      ? 'Analizando tu competencia…'
      : done
        ? 'Toca una estrella para ver más'
        : 'Toca la espiral para empezar';
  const stale = done && isStale(effectivePanel(panel));
  const question = phase === 'asking' ? questions[0] : undefined;

  return (
    <div
      class={`sp${done ? ' is-done' : ''}${drawn ? ' is-drawn' : ''}${phase === 'analyzing' ? ' is-scanning' : ''}`}
    >
      <h2 class="sr-only">Análisis de competencia</h2>
      <div class="sp-stage">
        <canvas ref={canvas} class="sp-canvas" aria-hidden="true" />
        {phase === 'analyzing' && <Beacons />}
        {done && (
          <StarLink
            sub="publico"
            kind="audience"
            name="Público"
            hint="A quién le venden"
            disc={audience}
            fresh={fresh}
          />
        )}
        <button
          type="button"
          class="sp-galaxy"
          aria-label={done ? 'Repetir el análisis de competencia' : 'Analizar mi competencia'}
          aria-disabled={phase === 'analyzing' || phase === 'asking'}
          onClick={() => {
            if (phase !== 'asking') start();
          }}
        >
          <span ref={galaxy} class="sp-disc">
            <Spiral />
          </span>
        </button>
        {done && (
          <StarLink
            sub="precio"
            kind="price"
            name="Precio"
            hint="Dónde te colocas"
            disc={price}
            fresh={fresh}
          />
        )}
      </div>

      <div class="sp-say">
        {!done && phase !== 'analyzing' && (
          <p class="sp-title" aria-hidden="true">
            Análisis de competencia
          </p>
        )}
        <p class="sp-status" role="status">
          {phase === 'error' || question ? '' : status}
        </p>
        {stale && <p class="sp-note">Tu idea ha cambiado desde este análisis.</p>}
      </div>

      {question && (
        <Question
          key={question}
          id={question}
          minIdea={MIN_IDEA}
          onAnswer={(value) => void answer(question, value)}
          onCancel={() => {
            setPhase('idle');
          }}
        />
      )}

      {phase === 'error' && (
        <div class="sp-sheet sp-sheet--error" role="alert">
          <p>
            <b>No he podido terminar el análisis.</b> No se ha perdido nada de lo que tenías.
          </p>
          <button type="button" class="btn btn--primary" onClick={() => void run()}>
            Reintentar
          </button>
        </div>
      )}

      {done && (
        <div class="sp-actions">
          <button
            type="button"
            class="btn btn--primary"
            onClick={() => {
              navigate(sectionRoute('analisis'));
            }}
          >
            Ver análisis completo
          </button>
          <button type="button" class="btn btn--ghost" onClick={start}>
            Repetir análisis
          </button>
          <p class="fine sp-count">
            {readyCount(panel)} de {SECTIONS.length} apartados listos
          </p>
        </div>
      )}
    </div>
  );
}
