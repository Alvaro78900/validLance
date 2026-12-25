/**
 * Compite, primera pantalla: la esfera de energía. Al tocarla se hace el análisis de competencia de la
 * app; después salen dos estrellas, «Público» y «Precio», con sus fichas. El resto del análisis sigue
 * en «Ver análisis completo».
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { navigate } from '../../app/navigation';
import { effectivePanel } from '../../classic/state';
import { analyze } from '../../domain/compite/analyze';
import { briefText, isStale, ranBrief, ranFlow, readBrief } from '../../domain/compite/brief';
import { cleanPrice } from '../../domain/compite/decisions';
import { buildFlow } from '../../domain/compite/market';
import { nicheForRan } from '../../domain/compite/niches';
import { overview } from '../../domain/compite/overview';
import { MIN_IDEA, missingData, type QuestionId } from '../../domain/compite/space';
import { classic } from '../../state/classic';
import { saveAnalysis, saveAudience, saveBriefText, savePrice } from '../../state/compite';
import { reportError } from '../../state/errors';
import { once } from '../../ui/LazyView';
import { Skeleton } from '../../ui/Skeleton';
import type { CardId } from './detailState';
import { Express } from './space/Express';
import { Overview } from './space/Overview';
import { Question } from './space/Question';
import type { SpaceTool as SpaceToolView } from './space/SpaceTool';
import { Toolbox } from './space/Toolbox';
import { AudienceCard, PriceCard } from './space/Sheets';
import { PURPLE, RED } from './space/colors';
import type { Scene } from './space/scene';
import './space/space.css';

type Star = 'audience' | 'price';
type Phase = 'idle' | 'asking' | 'analyzing' | 'error';

/** Las herramientas se descargan al abrir la primera. */
const loadTool = once(() => import('./space/SpaceTool').then((m) => m.SpaceTool));

/** Lo mínimo que se ve la energía acelerada (el cálculo en sí es casi instantáneo). */
const ANALYZE_MS = 2200;

const calm = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function SpaceScreen() {
  const panel = classic.value.panel;
  const ran = ranBrief(panel);
  const flow = ranFlow(panel);
  const [phase, setPhase] = useState<Phase>('idle');
  const [questions, setQuestions] = useState<readonly QuestionId[]>([]);
  const [star, setStar] = useState<Star | null>(null);
  const [tool, setTool] = useState<CardId | null>(null);
  const [Tool, setToolView] = useState<typeof SpaceToolView | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const orb = useRef<HTMLSpanElement>(null);
  const audience = useRef<HTMLSpanElement>(null);
  const price = useRef<HTMLSpanElement>(null);
  const scene = useRef<Scene | null>(null);
  const energy = useRef(0);
  const [drawn, setDrawn] = useState(false);
  const done = phase === 'idle' && ran !== null && flow !== null;

  // Los dibujos se cargan después de la pantalla; sin WebGL se quedan los círculos de CSS.
  useEffect(() => {
    let alive = true;
    import('./space/scene')
      .then(({ startScene }) => {
        if (!alive || !canvas.current) return;
        scene.current = startScene(canvas.current, {
          orb: () => orb.current,
          suns: [
            { el: () => audience.current, colors: PURPLE },
            { el: () => price.current, colors: RED },
          ],
          energy: () => energy.current,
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
  }, [phase, star, done]);

  async function run() {
    setPhase('analyzing');
    setStar(null);
    try {
      const current = classic.value.panel ?? {};
      const viab = buildFlow(analyze(readBrief(current).inp)).rep.viab;
      const [ok] = await Promise.all([saveAnalysis(viab, new Date(), true), wait(calm() ? 0 : ANALYZE_MS)]);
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

  // La herramienta elegida: se descarga, se abre y se lleva a la vista.
  useEffect(() => {
    if (!tool) return;
    let alive = true;
    loadTool()
      .then((view) => {
        if (!alive) return;
        setToolView(() => view);
        requestAnimationFrame(() => {
          const card = document.getElementById(`cp-fc-${tool}`);
          card?.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
          card?.querySelector<HTMLElement>('h3')?.focus({ preventScroll: true });
        });
      })
      .catch((error: unknown) => {
        reportError(error, 'cargar la herramienta de Compite');
      });
    return () => {
      alive = false;
    };
  }, [tool]);

  function openFull() {
    navigate({ kind: 'tab', tab: 'valida', sub: 'analisis' });
  }

  const status =
    phase === 'analyzing'
      ? 'Analizando tu competencia…'
      : done
        ? 'Toca una estrella para ver más'
        : 'Toca la esfera para empezar';
  const stale = done && isStale(effectivePanel(panel));
  const question = phase === 'asking' ? questions[0] : undefined;

  return (
    <div class={`sp${done ? ' is-done' : ''}${drawn ? ' is-drawn' : ''}`}>
      <h2 class="sr-only">Análisis de competencia</h2>
      <div class="sp-stage">
        <canvas ref={canvas} class="sp-canvas" aria-hidden="true" />
        {done && (
          <button
            type="button"
            class="sp-star sp-star--audience"
            aria-pressed={star === 'audience'}
            aria-describedby="sp-audience-d"
            onClick={() => {
              setStar(star === 'audience' ? null : 'audience');
            }}
          >
            <span ref={audience} class="sp-disc" />
            <span class="sp-name">Público</span>
            <span id="sp-audience-d" class="sp-sub">
              A quién le venden
            </span>
          </button>
        )}
        <button
          type="button"
          class="sp-orb"
          aria-label={done ? 'Repetir el análisis de competencia' : 'Analizar mi competencia'}
          aria-disabled={phase === 'analyzing' || phase === 'asking'}
          onClick={() => {
            if (phase !== 'asking') start();
          }}
        >
          <span ref={orb} class="sp-disc" />
        </button>
        {done && (
          <button
            type="button"
            class="sp-star sp-star--price"
            aria-pressed={star === 'price'}
            aria-describedby="sp-price-d"
            onClick={() => {
              setStar(star === 'price' ? null : 'price');
            }}
          >
            <span ref={price} class="sp-disc" />
            <span class="sp-name">Precio</span>
            <span id="sp-price-d" class="sp-sub">
              Manejo del precio
            </span>
          </button>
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

      {done && star === 'audience' && <AudienceCard panel={panel} ran={ran} flow={flow} onOpen={setTool} />}
      {done && star === 'price' && (
        <PriceCard panel={panel} ran={ran} flow={flow} niche={nicheForRan(ran)} onOpen={setTool} />
      )}

      {done && (
        <>
          <Express panel={panel} />
          <Overview data={overview(panel, ran, flow, nicheForRan(ran))} onOpen={setTool} />
          <Toolbox
            active={tool}
            onToggle={(id) => {
              setTool(tool === id ? null : id);
            }}
          >
            {tool &&
              (Tool ? (
                <Tool
                  panel={panel}
                  ran={ran}
                  tool={tool}
                  onOpen={setTool}
                  onClose={() => {
                    setTool(null);
                  }}
                  onFix={openFull}
                />
              ) : (
                <Skeleton lines={3} label="Cargando la herramienta…" />
              ))}
          </Toolbox>
        </>
      )}

      {done && (
        <div class="sp-actions">
          <button type="button" class="btn btn--primary" onClick={openFull}>
            Ver análisis completo
          </button>
          <button type="button" class="btn btn--ghost" onClick={start}>
            Repetir análisis
          </button>
        </div>
      )}
    </div>
  );
}
