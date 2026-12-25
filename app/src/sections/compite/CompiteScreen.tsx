/**
 * Compite: un espacio de trabajo, no un recorrido. Escribes tu idea, el análisis se actualiza solo, y
 * abres y cierras las herramientas de competencia que quieras, en el orden que quieras. Lee y guarda tus datos compartidos con la clásica (lo mismo que ella, con copia y «Deshacer»).
 * Se descarga aparte, solo al abrir Compite.
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { PanelObject } from '../../classic/panel';
import { effectivePanel, recordAt, textAt } from '../../classic/state';
import { MODELS } from '../../data/classic.generated';
import { analyze, withAdopt } from '../../domain/compite/analyze';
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
import { selectedRival } from '../../domain/compite/choices';
import { edgeOf, myRivals, type MyRival } from '../../domain/compite/myRivals';
import { audienceOf, priceDecision, type PriceDecision } from '../../domain/compite/decisions';
import { buildFlow, formatNumber, type MarketAdjust } from '../../domain/compite/market';
import { nicheForRan } from '../../domain/compite/niches';
import { reportFileName, reportText, type SavedReading } from '../../domain/compite/report';
import { pickableFrom } from '../../domain/idea/businessModel';
import { activeModel, modelBarLabel } from '../../domain/project/model';
import { readProjectIdea } from '../../domain/project/reading';
import { copyText, downloadText } from '../../lib/download';
import { classic } from '../../state/classic';
import {
  discardEdit,
  resetAdjust,
  resetMarket,
  saveAdjust,
  saveAnalysis,
  saveBriefText,
  saveMarket,
} from '../../state/compite';
import { reportError } from '../../state/errors';
import { showToast } from '../../state/toasts';
import { once } from '../../ui/LazyView';
import { Icon } from '../../ui/Icon';
import { Skeleton } from '../../ui/Skeleton';
import { ModelSheet } from '../proyecto/ModelSheet';
import { BriefEdit, BriefRecap } from './BriefCard';
import { SimulationNote } from './common';
import type { DetailCards as DetailCardsView } from './DetailCards';
import {
  allOpen,
  rememberCards,
  rememberedCards,
  takeAsked,
  toggleAll,
  toggleCard,
  withCard,
  type CardId,
  type OpenCards,
} from './detailState';
import { MAIN_TOOLS, TOOLS } from './tools';
import './compite.css';

/** El «Detalle por áreas» se descarga aparte, a la vez que se ve el resumen. */
const loadDetail = once(() => import('./DetailCards').then((m) => m.DetailCards));

const TOO_SHORT = 'Cuéntanos tu idea con al menos una frase: qué ofreces y a quién.';
const SAVE_DELAY_MS = 500;
/** Tras dejar de escribir, cuánto se espera para actualizar el análisis solo. */
const LIVE_DELAY_MS = 900;

const reducedMotion = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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
      r.price === null ? '' : `precio: ${formatNumber(r.price, r.price % 1 ? 2 : 0)}`,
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
  const [focusText, setFocusText] = useState(0);
  const [applying, setApplying] = useState(false);
  /** Has escrito o ajustado algo en esta visita (solo entonces se actualiza solo). */
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState('');
  const [adjOpen, setAdjOpen] = useState(false);
  const [openCards, setOpenState] = useState<OpenCards>(rememberedCards);
  const setOpenCards = (next: OpenCards | ((open: OpenCards) => OpenCards)) => {
    setOpenState((open) => {
      const value = typeof next === 'function' ? next(open) : next;
      rememberCards(value);
      return value;
    });
  };
  const [Detail, setDetail] = useState<typeof DetailCardsView | null>(null);
  const [detailFailed, setDetailFailed] = useState(false);
  /** Lo que marcan los deslizadores del mercado mientras se guarda (para verlo al momento). */
  const [mktDraft, setMktDraft] = useState<MarketAdjust | null>(null);
  const [modelOpen, setModelOpen] = useState(false);
  const textSave = useDelayedSave(saveBriefText);
  const fieldSave = useDelayedSave((change: BriefAdjust) => saveAdjust(change));
  const marketSave = useDelayedSave((change: MarketAdjust) =>
    saveMarket(change).finally(() => {
      setMktDraft(null);
    }),
  );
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
  // El detalle se pide en cuanto hay un análisis que enseñar (o al pulsar «Reintentar»).
  const hasRan = ran !== null;
  useEffect(() => {
    if (!hasRan || Detail || detailFailed) return;
    let alive = true;
    loadDetail()
      .then((view) => {
        if (alive) setDetail(() => view);
      })
      .catch((error: unknown) => {
        reportError(error, 'cargar el detalle de Compite', { notify: false });
        if (alive) setDetailFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [hasRan, Detail, detailFailed]);

  // Si vienes de una estrella, se va a su apartado en cuanto está cargado.
  useEffect(() => {
    if (!Detail) return;
    const asked = takeAsked();
    if (asked) scrollToCard(asked, true);
  }, [Detail]);

  const flow = useMemo(
    () =>
      ran ? buildFlow(ranAnalysis(ran), { ...marketAdjust(panel), ...mktDraft }, userRivals(panel)) : null,
    [panel, ran, mktDraft],
  );
  const engine = modelEngine(full);
  const model = activeModel(panel);
  const compite = recordAt(full, 'compite');
  const adopt = flags(compite['adopt']);
  const score = flow ? withAdopt(flow.rep, adopt) : null;
  const niche = ran ? nicheForRan(ran) : null;
  const editMode = !ran || editing;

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

  /** Lleva a una tarjeta del detalle, abriéndola (`Aa()` de la clásica). */
  function scrollToCard(id: CardId, focus: boolean) {
    requestAnimationFrame(() => {
      const card = document.getElementById(`cp-fc-${id}`);
      card?.scrollIntoView({ block: 'start', behavior: reducedMotion() ? 'auto' : 'smooth' });
      if (focus) card?.querySelector<HTMLElement>('h3')?.focus({ preventScroll: true });
    });
  }

  function openCard(id: CardId) {
    setOpenCards((open) => withCard(open, id));
    scrollToCard(id, true);
  }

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

  return (
    <div class="section-inner cp">
      <header class="section-head">
        <p class="eyebrow">Compite</p>
        <h2 class="section-title">Tu competencia</h2>
        <p class="muted">Escribe tu idea y apunta lo que sabes. Tú decides.</p>
      </header>

      {editMode ? (
        <BriefEdit
          draft={draft}
          reading={reading}
          placeholder={
            MODELS[model.key]?.hero ?? 'Qué ofreces, a quién, cuánto cobrarías y con cuánto empiezas'
          }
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
          stale={stale}
          onUpdate={() => void applyNow(false)}
          onEdit={() => {
            setEditing(true);
            setFocusText((n) => n + 1);
          }}
        />
      )}

      {flow && score && ran ? (
        <>
          <Toolbar
            open={openCards}
            status={toolStatus(panel)}
            onToggle={(id) => {
              const opening = !openCards[id];
              setOpenCards(toggleCard(openCards, id));
              if (opening) scrollToCard(id, false);
            }}
            onAll={() => {
              setOpenCards(toggleAll(openCards));
            }}
            onCopy={() => {
              const r = report();
              if (!r) return;
              void copyText(r.text).then((ok) => {
                showToast(ok ? 'Informe copiado como texto' : 'No se pudo copiar. Prueba con Descargar.', {
                  tone: ok ? 'info' : 'error',
                });
              });
            }}
            onDownload={() => {
              const r = report();
              if (!r) return;
              try {
                downloadText(r.file, r.text, 'text/markdown');
                showToast('Informe descargado', { tone: 'info' });
              } catch (err) {
                reportError(err, 'descargar el informe');
              }
            }}
          />
          {Detail ? (
            <Detail
              flow={flow}
              ran={ran}
              niche={niche}
              hits={(ran.det?.['niche'] as { hits?: string[] } | null | undefined)?.hits ?? []}
              score={score}
              open={openCards}
              onClose={(id) => {
                setOpenCards(toggleCard(openCards, id));
              }}
              onFix={() => {
                setEditing(true);
                setAdjOpen(true);
                setFocusText((n) => n + 1);
              }}
              onMarket={(change) => {
                const next = { ...mktDraft, ...change };
                setMktDraft(next);
                marketSave.schedule(next);
              }}
              onMarketReset={() => {
                marketSave.cancel();
                setMktDraft(null);
                void resetMarket();
              }}
              road={flags(compite['road'])}
              star={flags(compite['star'])}
              adopt={adopt}
              selected={selectedRival(panel)}
              price={priceDecision(panel)}
              rivals={myRivals(panel)}
              edge={edgeOf(panel)}
              audience={audienceOf(panel)}
              onOpen={openCard}
            />
          ) : detailFailed ? (
            <div class="note">
              No he podido cargar las herramientas. ¿Tienes conexión?{' '}
              <button
                type="button"
                class="btn btn--small"
                onClick={() => {
                  setDetailFailed(false);
                }}
              >
                Reintentar
              </button>
            </div>
          ) : (
            <Skeleton lines={3} label="Cargando las herramientas…" />
          )}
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

interface ToolbarProps {
  readonly status: ToolStatus;
  readonly open: OpenCards;
  readonly onToggle: (id: CardId) => void;
  readonly onAll: () => void;
  readonly onCopy: () => void;
  readonly onDownload: () => void;
}

/** Lo que llevas puesto en cada una de las tres principales (vacío hasta que tú pongas algo). */
type ToolStatus = Partial<Record<CardId, string>>;

function toolStatus(panel: PanelObject | null): ToolStatus {
  const rivals = myRivals(panel).length;
  const price = panel ? priceDecision(panel) : null;
  const audience = panel ? audienceOf(panel) : '';
  return {
    ...(rivals ? { mine: `${String(rivals)} ${rivals === 1 ? 'apuntado' : 'apuntados'}` } : {}),
    ...(price && price.v !== null
      ? { est: `${formatNumber(price.v, price.v % 1 ? 2 : 0)} ${price.u || '€'}` }
      : {}),
    ...(audience ? { aud: audience } : {}),
  };
}

/** Panel de fichas: tres principales con su estado; el resto, en «Más análisis». Nada viene abierto. */
function Toolbar({ open, status, onToggle, onAll, onCopy, onDownload }: ToolbarProps) {
  const extraOpen = TOOLS.some((t) => !MAIN_TOOLS.has(t.id) && open[t.id]);
  const [more, setMore] = useState(extraOpen);
  const showMore = more || extraOpen;
  const done = [...MAIN_TOOLS].filter((id) => status[id]).length;
  const tile = (t: (typeof TOOLS)[number]) => {
    const main = MAIN_TOOLS.has(t.id);
    const value = status[t.id];
    return (
      <button
        key={t.id}
        type="button"
        class={`cp-tool${main ? ' cp-tool--main' : ''}${value ? ' has-data' : ''}`}
        aria-pressed={open[t.id] ? 'true' : 'false'}
        onClick={() => {
          onToggle(t.id);
        }}
      >
        <span class="cp-tool-i">
          <Icon name={t.icon} size={main ? 24 : 20} />
        </span>
        <span class="cp-tool-l">{t.label}</span>
        {main && ' '}
        {main && <span class="cp-tool-s">{value ?? 'Sin datos'}</span>}
      </button>
    );
  };
  return (
    <section class="card cp-tools" aria-labelledby="cp-tools-t">
      <div class="cp-tools-hd">
        <h2 id="cp-tools-t" class="cp-tools-t">
          Tu panel
        </h2>
        <span class="cp-tools-n">
          {done}/{MAIN_TOOLS.size} con datos
        </span>
      </div>
      <div class="cp-meter" aria-hidden="true">
        {[...MAIN_TOOLS].map((id) => (
          <i key={id} class={status[id] ? 'on' : ''} />
        ))}
      </div>
      <div role="group" aria-label="Abre o cierra cada herramienta" class="cp-tools-w">
        <div class="cp-tools-main">{TOOLS.filter((t) => MAIN_TOOLS.has(t.id)).map(tile)}</div>
        <button
          type="button"
          class="btn btn--small btn--ghost cp-more"
          aria-expanded={showMore ? 'true' : 'false'}
          onClick={() => {
            setMore(!showMore);
          }}
        >
          <Icon name={showMore ? 'close' : 'plus'} size={16} /> Más análisis
        </button>
        {showMore && <div class="cp-tools-extra">{TOOLS.filter((t) => !MAIN_TOOLS.has(t.id)).map(tile)}</div>}
      </div>
      <div class="cp-tools-ft">
        {showMore && (
          <button type="button" class="btn btn--small btn--ghost" onClick={onAll}>
            {allOpen(open) ? 'Cerrar todas' : 'Abrir todas'}
          </button>
        )}
        <button type="button" class="btn btn--small" onClick={onCopy}>
          <Icon name="copy" size={16} /> Copiar informe
        </button>
        <button type="button" class="btn btn--small" onClick={onDownload}>
          <Icon name="download" size={16} /> Descargar
        </button>
      </div>
    </section>
  );
}
