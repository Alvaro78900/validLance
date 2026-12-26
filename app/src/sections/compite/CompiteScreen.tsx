/**
 * El análisis completo: tu idea arriba (se actualiza sola) y los 9 apartados como tarjetas, con su
 * estado y su conclusión. Debajo, el resumen, el informe y las fuentes. Lee y guarda tus datos
 * compartidos con la clásica (lo mismo que ella, con copia y «Deshacer»). Se descarga aparte.
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { PanelObject } from '../../classic/panel';
import { effectivePanel, recordAt, textAt } from '../../classic/state';
import { MODELS } from '../../data/classic.generated';
import { analyze } from '../../domain/compite/analyze';
import { headline } from '../../domain/compite/answers';
import {
  appendStem,
  briefText,
  isStale,
  modelEngine,
  ranBrief,
  marketAdjust,
  ranAnalysis,
  userRivals,
  readBrief,
  withAdjust,
  withBriefText,
  type BriefAdjust,
} from '../../domain/compite/brief';
import type { StemKey } from '../../domain/compite/intake';
import { edgeOf, myRivals, RIVAL_TYPES, SIZES, type MyRival } from '../../domain/compite/myRivals';
import { audienceOf, priceDecision, type PriceDecision } from '../../domain/compite/decisions';
import { buildFlow, formatNumber } from '../../domain/compite/market';
import { nicheForRan } from '../../domain/compite/niches';
import { overview } from '../../domain/compite/overview';
import { reportFileName, reportText, type SavedReading } from '../../domain/compite/report';
import { pickableFrom } from '../../domain/idea/businessModel';
import { activeModel, modelBarLabel } from '../../domain/project/model';
import { readProjectIdea } from '../../domain/project/reading';
import { copyText, downloadText } from '../../lib/download';
import { classic } from '../../state/classic';
import { discardEdit, resetAdjust, saveAdjust, saveAnalysis, saveBriefText } from '../../state/compite';
import { reportError } from '../../state/errors';
import { showToast } from '../../state/toasts';
import { Icon } from '../../ui/Icon';
import { ModelSheet } from '../proyecto/ModelSheet';
import { Home, Now } from './areas/Home';
import { openTool, takeAdjust } from './areas/nav';
import { BriefEdit, BriefRecap } from './BriefCard';
import { SimulationNote } from './common';
import { Sources } from './RealCompetitors';
import { Overview } from './space/Overview';
import './compite.css';
import './space/space.css';
import './areas/areas.css';

const TOO_SHORT = 'Cuéntanos tu idea con al menos una frase: qué ofreces y a quién.';
const SAVE_DELAY_MS = 500;
/** Tras dejar de escribir, cuánto se espera para actualizar el análisis solo. */
const LIVE_DELAY_MS = 900;

/** El presupuesto que escribiste en «Ajusta tu análisis», como texto. */
const budgetText = (panel: PanelObject): string => {
  const value = recordAt(recordAt(recordAt(panel, 'compite'), 'brief'), 'adj')['budget'];
  return typeof value === 'number' || typeof value === 'string' ? String(value) : '';
};
/** Presupuesto y nombre tal como están guardados (las dos casillas que se guardan con retraso). */
const fieldsOf = (panel: PanelObject) => ({
  budget: budgetText(panel),
  name: textAt(recordAt(panel, 'idea'), 'name'),
});
/** Tu precio y tu público para el informe (solo si los has decidido). */
function decisionsText(price: PriceDecision, audience: string): string {
  if (price.v === null && !audience) return '';
  const lines = ['## Tu precio y tu público (decididos por ti)'];
  if (price.v !== null)
    lines.push(`- Tu precio: ${formatNumber(price.v, price.v % 1 ? 2 : 0)} ${price.u || '€'}`);
  if (price.refs.length)
    lines.push(
      `- Precios de tu competencia que apuntaste: ${price.refs
        .map((r) => `${formatNumber(r, r % 1 ? 2 : 0)} ${price.u || '€'}`)
        .join(', ')}`,
    );
  if (audience) lines.push(`- Tu público: ${audience}`);
  return lines.join('\n');
}
/** Tus fichas de competidores para el informe (solo si has apuntado algo). */
function sheetText(rivals: readonly MyRival[], edge: string): string {
  if (!rivals.length && !edge) return '';
  const lines = ['## Mis competidores (apuntados por ti)'];
  for (const r of rivals) {
    const parts = [
      RIVAL_TYPES.find((t) => t.id === r.type)?.label.toLowerCase() ?? '',
      SIZES.find((t) => t.id === r.size)?.label.toLowerCase() ?? '',
      r.offer && `ofrece: ${r.offer}`,
      r.price === null ? '' : `precio: ${formatNumber(r.price, r.price % 1 ? 2 : 0)}`,
      r.priceNote && `precio publicado: ${r.priceNote}`,
      r.good && `hace bien: ${r.good}`,
      r.bad && `flojea en: ${r.bad}`,
      r.web && `web: ${r.web}`,
    ].filter(Boolean);
    lines.push(`- ${r.name}${parts.length ? ` — ${parts.join('; ')}` : ''}`);
  }
  if (edge) lines.push('', `En qué voy a ser mejor: ${edge}`);
  return lines.join('\n');
}
const flags = (value: unknown): Record<string, boolean> =>
  value && typeof value === 'object' ? (value as Record<string, boolean>) : {};

/** Guarda con un pequeño retraso lo que escribes (y deja forzarlo al analizar). */
function useDelayedSave<T>(save: (value: T) => Promise<boolean>) {
  const timer = useRef(0);
  const pending = useRef<{ value: T } | null>(null);
  const flush = (): Promise<boolean> | null => {
    window.clearTimeout(timer.current);
    const next = pending.current;
    pending.current = null;
    return next ? save(next.value) : null;
  };
  useEffect(
    () => () => {
      void flush();
    },
    // Al salir de la pantalla se guarda lo pendiente.
    [],
  );
  return {
    schedule(value: T) {
      pending.current = { value };
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => void flush(), SAVE_DELAY_MS);
    },
    flush,
    /** Olvida lo pendiente sin guardarlo («Descartar cambios»). */
    cancel() {
      window.clearTimeout(timer.current);
      pending.current = null;
    },
  };
}

export function CompiteScreen() {
  const panel = classic.value.panel;
  const full = effectivePanel(panel);
  const ran = ranBrief(panel);
  const stored = briefText(panel);

  const [draft, setDraft] = useState(stored);
  const [fields, setFields] = useState(() => fieldsOf(full));
  const [editing, setEditing] = useState(false);
  /** Sin análisis todavía, tu idea va primero; después, al final. No salta mientras escribes. */
  const [ideaFirst] = useState(ran === null);
  const [focusText, setFocusText] = useState(0);
  const [applying, setApplying] = useState(false);
  /** Has escrito o ajustado algo en esta visita (solo entonces se actualiza solo). */
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState('');
  const [adjOpen, setAdjOpen] = useState(false);
  const [modelOpen, setModelOpen] = useState(false);
  const textSave = useDelayedSave(saveBriefText);
  const fieldSave = useDelayedSave((change: BriefAdjust) => saveAdjust(change));
  const lastStored = useRef(stored);

  // Si tu idea cambia fuera de aquí (la clásica, otra pestaña, «Deshacer»), se ve al momento.
  useEffect(() => {
    if (stored !== lastStored.current) {
      lastStored.current = stored;
      setDraft(stored);
    }
  }, [stored]);
  useEffect(() => {
    setFields(fieldsOf(full));
    // Solo cuando cambian de verdad en tus datos.
  }, [panel]);

  /** Tus datos con lo que estás escribiendo, aunque aún no se haya guardado. */
  const live: PanelObject = useMemo(
    () => withAdjust(withBriefText(panel ?? {}, draft), { budget: fields.budget, name: fields.name }),
    [panel, draft, fields],
  );
  const reading = useMemo(() => readBrief(live), [live]);
  const stale = ran ? isStale(live) : false;
  const flow = useMemo(
    () => (ran ? buildFlow(ranAnalysis(ran), marketAdjust(panel), userRivals(panel)) : null),
    [panel, ran],
  );
  const engine = modelEngine(full);
  const model = activeModel(panel);
  const compite = recordAt(full, 'compite');
  const adopt = flags(compite['adopt']);
  const niche = ran ? nicheForRan(ran) : null;
  const editMode = !ran || editing;

  // «Ajústalo» desde un apartado: se abre aquí el ajuste de lo detectado en tu idea.
  useEffect(() => {
    if (!takeAdjust()) return;
    setEditing(true);
    setAdjOpen(true);
    setFocusText((n) => n + 1);
  }, []);

  /** Actualiza el análisis con lo que ves (sin animación ni pasos: al momento). */
  async function applyNow(quiet: boolean) {
    if (applying) return;
    if (draft.trim().length < 12) {
      if (!quiet) {
        setError(TOO_SHORT);
        setFocusText((n) => n + 1);
      }
      return;
    }
    setError('');
    setApplying(true);
    try {
      // Primero lo pendiente de escribir, para que el análisis guarde justo lo que ves.
      await textSave.flush();
      await fieldSave.flush();
      if (draft !== briefText(classic.value.panel)) await saveBriefText(draft);
      await saveAnalysis(buildFlow(analyze(reading.inp)).rep.viab, new Date(), quiet);
    } catch (err) {
      reportError(err, 'analizar tu idea');
    } finally {
      setApplying(false);
    }
  }

  // Sin botón de «Analizar»: cuando dejas de escribir (o cambias un ajuste), se actualiza solo.
  // Solo con lo que cambias tú aquí: abrir la pantalla nunca reescribe tus datos.
  const needsUpdate = touched && (!ran || stale) && draft.trim().length >= 12;
  useEffect(() => {
    if (!needsUpdate || applying) return;
    const timer = window.setTimeout(() => void applyNow(true), LIVE_DELAY_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [needsUpdate, applying, draft, fields, panel]);

  function addStem(key: StemKey) {
    setTouched(true);
    const next = appendStem(draft, key);
    setDraft(next);
    textSave.schedule(next);
    setFocusText((n) => n + 1);
  }

  function changeAdjust(change: BriefAdjust) {
    setTouched(true);
    if (change.budget !== undefined || change.name !== undefined) {
      const budget =
        change.budget !== undefined ? change.budget.replace(/\D/g, '').slice(0, 8) : fields.budget;
      const name = change.name ?? fields.name;
      setFields({ budget, name });
      fieldSave.schedule({ budget, name });
      return;
    }
    void saveAdjust(change);
  }

  function report() {
    if (!flow || !ran) return null;
    return {
      text: reportText({
        flow,
        adopt,
        road: flags(compite['road']),
        star: flags(compite['star']),
        ran: { text: ran.text, det: (ran.det as SavedReading | undefined) ?? null },
        niche,
        strategy: [
          sheetText(myRivals(panel), edgeOf(panel)),
          decisionsText(priceDecision(panel), audienceOf(panel)),
        ]
          .filter(Boolean)
          .join('\n\n'),
      }),
      file: reportFileName(flow.rep.name),
    };
  }

  const modelLabel = MODELS[model.key] ? modelBarLabel(model) : engine;
  const projectReading = readProjectIdea(panel);

  const idea = editMode ? (
    <BriefEdit
      draft={draft}
      reading={reading}
      placeholder={MODELS[model.key]?.hero ?? 'Qué ofreces, a quién, cuánto cobrarías y con cuánto empiezas'}
      hasRan={ran !== null}
      applying={applying || needsUpdate}
      error={error}
      focus={focusText}
      adjust={{
        values: {
          sector: textAt(recordAt(full, 'idea'), 'sector') || 'auto',
          model: textAt(recordAt(recordAt(compite, 'brief'), 'adj'), 'model') || 'auto',
          st: textAt(recordAt(recordAt(compite, 'brief'), 'adj'), 'st') || 'auto',
          scope: textAt(recordAt(compite, 'brief'), 'scope') || 'auto',
          budget: fields.budget,
          name: fields.name,
        },
        engine,
        engineLabel: modelLabel,
        open: adjOpen,
        onToggle: setAdjOpen,
        onChange: changeAdjust,
        onReset: () => void resetAdjust(),
        onChangeModel: () => {
          setModelOpen(true);
        },
      }}
      onDraft={(text) => {
        setDraft(text);
        // Mientras escribes, la caja sigue abierta aunque el análisis se actualice solo.
        setEditing(true);
        setTouched(true);
        if (error && text.trim().length >= 12) setError('');
        textSave.schedule(text);
      }}
      onAdd={addStem}
      onRun={() => void applyNow(false)}
      onDone={() => {
        void applyNow(true);
        setEditing(false);
      }}
      onDiscard={() => {
        // Lo escrito sin guardar se olvida; los datos vuelven a los del último análisis.
        textSave.cancel();
        fieldSave.cancel();
        void discardEdit().then(() => {
          const restored = classic.value.panel;
          const text = briefText(restored);
          lastStored.current = text;
          setDraft(text);
          setFields(fieldsOf(effectivePanel(restored)));
          setError('');
          setEditing(false);
        });
      }}
    />
  ) : (
    <BriefRecap
      ran={ran}
      onEdit={() => {
        setEditing(true);
        setFocusText((n) => n + 1);
      }}
    />
  );

  return (
    <div class="section-inner cp cs">
      <header class="section-head">
        <h2 class="section-title">Tu competencia</h2>
        {ran && <p class="ca-lead">{headline(panel)}</p>}
      </header>

      {ideaFirst && idea}
      {stale && !editing && (
        <p class="ca-stale" role="status">
          <span>Has cambiado tu idea desde este análisis.</span>
          <button type="button" class="btn btn--small" onClick={() => void applyNow(false)}>
            Poner al día
          </button>
        </p>
      )}
      <Now panel={panel} />
      <Home panel={panel} />
      {!ideaFirst && idea}

      {flow && ran ? (
        <>
          <details class="cs-more">
            <summary>Resumen rápido de tu mercado</summary>
            <Overview data={overview(panel, ran, flow, niche)} onOpen={openTool} />
          </details>
          <div class="cs-report">
            <button
              type="button"
              class="btn btn--small"
              onClick={() => {
                const r = report();
                if (!r) return;
                void copyText(r.text).then((ok) => {
                  showToast(ok ? 'Informe copiado como texto' : 'No se pudo copiar. Prueba con Descargar.', {
                    tone: ok ? 'info' : 'error',
                  });
                });
              }}
            >
              <Icon name="copy" size={16} /> Copiar informe
            </button>
            <button
              type="button"
              class="btn btn--small"
              onClick={() => {
                const r = report();
                if (!r) return;
                try {
                  downloadText(r.file, r.text, 'text/markdown');
                  showToast('Informe descargado', { tone: 'info' });
                } catch (err) {
                  reportError(err, 'descargar el informe');
                }
              }}
            >
              <Icon name="download" size={16} /> Descargar
            </button>
          </div>
          <details class="cs-more">
            <summary>Fuentes</summary>
            <Sources flow={flow} />
          </details>
          <SimulationNote />
        </>
      ) : null}

      <ModelSheet
        open={modelOpen}
        current={model}
        suggested={projectReading ? pickableFrom(projectReading.model) : ''}
        onClose={() => {
          setModelOpen(false);
        }}
      />
    </div>
  );
}
