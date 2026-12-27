/**
 * Compite, primera pantalla: la capa de energía en el centro. Al tocarla se acelera mientras se hace el
 * análisis, se abre en una espiral y de ella salen las estrellas «Público» y «Precio», que llevan a sus
 * apartados. La frase de abajo lo resume; el resto está en «Ver análisis completo».
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { navigate } from '../../app/navigation';
import { hrefFor, type Route, type SubId } from '../../app/router';
import orbUrl from '../../assets/compite-esfera.webp';
import spiralUrl from '../../assets/compite-espiral.webp';
import audienceUrl from '../../assets/estrella-publico.webp';
import priceUrl from '../../assets/estrella-precio.webp';
import priceFilmUrl from '../../assets/movil/precio.webp';
import audienceFilmUrl from '../../assets/movil/publico.webp';
import { effectivePanel } from '../../classic/state';
import { analyze } from '../../domain/compite/analyze';
import { headline, starHints } from '../../domain/compite/answers';
import { briefText, isStale, ranBrief, ranFlow, readBrief } from '../../domain/compite/brief';
import { cleanPrice } from '../../domain/compite/decisions';
import { buildFlow } from '../../domain/compite/market';
import { MIN_IDEA, missingData, type QuestionId } from '../../domain/compite/space';
import { classic } from '../../state/classic';
import type { SpaceData, SpacePhase } from '../../engine/space';
import { saveAnalysis, saveAudience, saveBriefText, savePrice } from '../../state/compite';
import { reportError } from '../../state/errors';
import { liveStage, look, routeScene, usesFilm } from '../../state/visual';
import { Film } from '../../ui/Film';
import { Sky } from '../../ui/Sky';
import { Question } from './space/Question';
import { Beacons } from './space/Spiral';
import './space/space.css';

type Phase = 'idle' | 'asking' | 'analyzing' | 'error';

/** Lo que se ven las balizas (el cálculo en sí es casi instantáneo). Un toque lo salta. */
const ANALYZE_MS = 2000;

const calm = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const sectionRoute = (sub: SubId): Route => ({ kind: 'tab', tab: 'ruta', sub });

/** Una de las dos estrellas: lleva a su apartado. */
function StarLink({
  sub,
  kind,
  name,
  hint,
  disc,
  image,
  fresh,
}: {
  readonly sub: 'publico' | 'precio';
  readonly kind: 'audience' | 'price';
  readonly name: string;
  readonly hint: string;
  readonly disc: { readonly current: HTMLSpanElement | null };
  readonly image: string;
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
      <span ref={disc} class="sp-disc">
        <img class="sp-still" src={image} width="260" height="260" alt="" decoding="async" />
      </span>
      <span class="sp-lock" aria-hidden="true" />
      <span class="sp-name">{name}</span> <span class="sp-sub">{hint}</span>
    </a>
  );
}

/** Le dice al motor en qué momento está la capa y dónde quedan sus estrellas, y la para si no se ve. */
function useEnergy(phase: SpacePhase) {
  const box = useRef<HTMLDivElement>(null);
  const audience = useRef<HTMLSpanElement>(null);
  const price = useRef<HTMLSpanElement>(null);
  const stage = liveStage.value;

  useLayoutEffect(() => {
    routeScene.value = 'compite';
    return () => {
      routeScene.value = null;
    };
  }, []);

  useLayoutEffect(() => {
    const el = box.current;
    if (!stage || !el) return;
    const { engine } = stage;
    const measure = (): void => {
      const { x, y, width, height } = el.getBoundingClientRect();
      if (!width) return;
      const stars: SpaceData['stars'] = [audience.current, price.current].flatMap((disc) => {
        if (!disc) return [];
        const b = disc.getBoundingClientRect();
        return [{ x: b.x + b.width / 2, y: b.y + b.height / 2, r: b.width / 2 }];
      });
      engine.setSpace({ phase, stage: { x, y, width, height }, stars });
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(el);
    const seen = new IntersectionObserver(([entry]) => {
      engine.setAwake(entry?.isIntersecting ?? true);
    });
    seen.observe(el);
    const pane = el.closest('.pane');
    pane?.addEventListener('scroll', measure, { passive: true });
    return () => {
      resize.disconnect();
      seen.disconnect();
      engine.setAwake(true);
      pane?.removeEventListener('scroll', measure);
    };
  }, [stage, phase]);

  return { box, audience, price };
}

export function SpaceScreen() {
  const panel = classic.value.panel;
  const ran = ranBrief(panel);
  const flow = ranFlow(panel);
  const [phase, setPhase] = useState<Phase>('idle');
  const [questions, setQuestions] = useState<readonly QuestionId[]>([]);
  /** Las estrellas acaban de salir (para su animación); si ya estaban, se ven sin más. */
  const [fresh, setFresh] = useState(false);
  const done = phase === 'idle' && ran !== null && flow !== null;
  const { box, audience, price } = useEnergy(phase === 'analyzing' ? 'analiza' : done ? 'abierta' : 'capa');
  /** Termina ya la espera del análisis. */
  const skip = useRef<(() => void) | null>(null);
  useEffect(() => () => skip.current?.(), []);
  /** Dónde empezó el toque: arrastrar para girar la capa no es pulsarla. */
  const pressed = useRef<{ readonly x: number; readonly y: number } | null>(null);
  const live = look.value === 'vivo';
  const film = usesFilm();

  const show = (): Promise<void> =>
    new Promise((resolve) => {
      const timer = setTimeout(resolve, calm() ? 0 : ANALYZE_MS);
      skip.current = () => {
        clearTimeout(timer);
        resolve();
      };
    });

  async function run() {
    setPhase('analyzing');
    // Al escribir, el teclado puede haber bajado la página: se vuelve arriba para ver la escena.
    box.current?.closest('.pane')?.scrollTo({ top: 0 });
    setFresh(false);
    try {
      const current = classic.value.panel ?? {};
      const viab = buildFlow(analyze(readBrief(current).inp)).rep.viab;
      const [ok] = await Promise.all([saveAnalysis(viab, new Date(), true), show()]);
      if (ok && !calm()) setFresh(true);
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
        ? headline(effectivePanel(panel))
        : 'Toca la capa de energía para empezar';
  const hints = starHints(effectivePanel(panel));
  const stale = done && isStale(effectivePanel(panel));
  const question = phase === 'asking' ? questions[0] : undefined;

  return (
    <div
      class={`sp${done ? ' is-done' : ''}${live ? ' is-live' : ''}${film ? ' is-film' : ''}${phase === 'analyzing' ? ' is-scanning' : ''}`}
    >
      <h2 class="sr-only">Análisis de competencia</h2>
      <div class="sp-stage" ref={box}>
        {film && !done && <Sky />}
        {phase === 'analyzing' && <Beacons />}
        {done && (
          <StarLink
            sub="publico"
            kind="audience"
            name="Público"
            hint={hints.audience}
            disc={audience}
            image={film ? audienceFilmUrl : audienceUrl}
            fresh={fresh}
          />
        )}
        <button
          type="button"
          class="sp-galaxy"
          aria-label={done ? 'Repetir el análisis de competencia' : 'Analizar mi competencia'}
          aria-disabled={phase === 'analyzing' || phase === 'asking'}
          onPointerDown={(event) => {
            pressed.current = { x: event.clientX, y: event.clientY };
          }}
          onClick={(event) => {
            const from = pressed.current;
            pressed.current = null;
            // Con el teclado no hay toque del que medir la distancia.
            if (from && Math.hypot(event.clientX - from.x, event.clientY - from.y) > 10) return;
            if (phase === 'analyzing') skip.current?.();
            else if (phase !== 'asking') start();
          }}
        >
          <span class="sp-disc">
            {film ? (
              <>
                {/* La esfera se encoge hasta ser el corazón de la espiral, que ya está preparada debajo. */}
                {(done || phase === 'analyzing') && <Film name="espiral" held={!done} />}
                {(!done || fresh) && (
                  <Film name="energia" held={done} speed={phase === 'analyzing' ? 2.5 : 1} />
                )}
              </>
            ) : (
              <img
                class="sp-still"
                src={done ? spiralUrl : orbUrl}
                width="640"
                height="640"
                alt=""
                decoding="async"
              />
            )}
          </span>
        </button>
        {done && (
          <StarLink
            sub="precio"
            kind="price"
            name="Precio"
            hint={hints.price}
            disc={price}
            image={film ? priceFilmUrl : priceUrl}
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
          <button type="button" class="sp-again" onClick={start}>
            Repetir análisis
          </button>
        </div>
      )}
    </div>
  );
}
