/**
 * La ficha de Compite: escribes tu idea, ves al momento lo que se entiende y lo ajustas si hace falta.
 * Con un análisis guardado se ve en pequeño («Editar idea») y avisa si el informe se ha quedado viejo.
 */
import { useEffect, useId, useRef } from 'preact/hooks';
import { SECTORS } from '../../data/classic.generated';
import { EST_LITE } from '../../data/estrategia-lite.generated';
import type { BriefAdjust, RanBrief } from '../../domain/compite/brief';
import type { BriefReading, StemKey } from '../../domain/compite/intake';
import { formatNumber } from '../../domain/compite/market';
import { eur } from '../../domain/compite/shared';
import { MKT } from '../../data/market.generated';
import { Icon } from '../../ui/Icon';

const SOURCE_LABEL: Readonly<Record<string, string>> = {
  texto: 'del texto',
  supuesto: 'supuesto',
  tuyo: 'tuyo',
  perfil: 'de tu perfil',
};

/** Color de la precisión según el nivel (0 a 4), como la clásica. */
const LEVEL_TONE = ['warn', 'warn', 'gold', 'ok', 'ok'] as const;

interface Understood {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly tag: string;
  readonly tone: 'ok' | 'warn';
  readonly title?: string;
}

/** Lo que entendemos de tu idea, en fichas (`y()` de la clásica). Sirve para la lectura viva y la guardada. */
export function understoodItems(reading: {
  readonly sector: { readonly auto: boolean; readonly conf: string; readonly label: string };
  readonly model: {
    readonly auto: boolean;
    readonly weak: boolean;
    readonly label: string;
    readonly stName?: string;
  };
  readonly scope: { readonly id: string; readonly where?: string; readonly src: string };
  readonly budget: { readonly v: number; readonly src: string };
  readonly price?: { readonly v: number; readonly per?: string } | null;
  readonly audience?: string;
}): Understood[] {
  const { sector, model, scope, budget } = reading;
  const sectorTag = sector.auto ? (sector.conf === 'baja' ? 'sin reconocer' : 'detectado') : 'tuyo';
  const modelTag = model.auto ? (model.weak ? 'supuesto' : 'detectado') : 'tuyo';
  const scopeTag = scope.src === 'tuyo' ? 'tuyo' : scope.src === 'texto' ? 'detectado' : 'supuesto';
  const general = sector.conf === 'baja' && sector.auto;
  const items: Understood[] = [
    {
      key: 'sector',
      label: 'Sector',
      value: general ? 'General' : sector.label,
      tag: sectorTag,
      tone: sectorTag === 'sin reconocer' ? 'warn' : 'ok',
      ...(general ? { title: 'No hemos reconocido un sector concreto: se usan cifras generales' } : {}),
    },
    {
      key: 'model',
      label: 'Modelo',
      value: model.label,
      tag: modelTag,
      tone: modelTag === 'supuesto' ? 'warn' : 'ok',
      ...(model.stName ? { title: `Cobro: ${model.stName}` } : {}),
    },
    {
      key: 'scope',
      label: 'Ámbito',
      value: scope.id === 'auto' || !scope.where ? 'Según el sector' : scope.where,
      tag: scopeTag,
      tone: scopeTag === 'supuesto' ? 'warn' : 'ok',
    },
    {
      key: 'budget',
      label: 'Presupuesto',
      value: eur(budget.v),
      tag: SOURCE_LABEL[budget.src] ?? budget.src,
      tone: budget.src === 'supuesto' ? 'warn' : 'ok',
    },
  ];
  if (reading.price?.v) {
    items.push({
      key: 'price',
      label: 'Precio',
      value: `${formatNumber(reading.price.v, reading.price.v % 1 ? 2 : 0)} €${reading.price.per ? ` / ${reading.price.per}` : ''}`,
      tag: 'del texto',
      tone: 'ok',
    });
  }
  if (reading.audience)
    items.push({ key: 'aud', label: 'Público', value: reading.audience, tag: 'detectado', tone: 'ok' });
  return items;
}

export function UnderstoodList({ items }: { readonly items: readonly Understood[] }) {
  return (
    <ul class="cp-understood">
      {items.map((item) => (
        <li key={item.key} class={`cp-u cp-u--${item.tone}`} title={item.title}>
          <span class="cp-u-k">{item.label}</span>
          <b class="cp-u-v">{item.value}</b>
          <i class="cp-u-t">{item.tag}</i>
        </li>
      ))}
    </ul>
  );
}

export function Meter({
  value,
  tone,
  label,
}: {
  readonly value: number;
  readonly tone: string;
  readonly label: string;
}) {
  return (
    <div
      class={`cp-meter cp-meter--${tone}`}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value)}
    >
      <i style={{ width: `${String(Math.max(0, Math.min(100, value)))}%` }} />
    </div>
  );
}

function Precision({
  reading,
  onAdd,
}: {
  readonly reading: BriefReading;
  readonly onAdd: (key: StemKey) => void;
}) {
  if (reading.empty) {
    return (
      <div class="cp-prec">
        <div class="cp-prec-h">
          <span>Precisión del análisis</span>
          <span class="cp-tag">Sin texto</span>
        </div>
        <Meter value={0} tone="warn" label="Precisión del análisis" />
        <p class="fine">
          Con una sola frase ya puedes analizar; con un párrafo, el resultado se adapta mucho más a tu idea.
        </p>
      </div>
    );
  }
  const detail = reading.detail;
  const tone = LEVEL_TONE[detail.level] ?? 'warn';
  return (
    <div class="cp-prec">
      <div class="cp-prec-h">
        <span>Precisión del análisis</span>
        <span class={`cp-tag cp-tag--${tone}`}>
          <Icon name={tone === 'ok' ? 'check' : 'alert'} size={14} /> {detail.label}
        </span>
      </div>
      <Meter value={detail.score} tone={tone} label="Precisión del análisis" />
      <p class="fine">
        {detail.msg} ({String(detail.words)} {detail.words === 1 ? 'palabra' : 'palabras'})
      </p>
      {detail.missing.length > 0 && (
        <div class="cp-missing">
          <span class="fine">Para afinar, añade:</span>
          {detail.missing.map((m) => (
            <button
              key={m.k}
              type="button"
              class="chip cp-add"
              onClick={() => {
                onAdd(m.k);
              }}
            >
              + {m.l}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

interface AdjustProps {
  readonly reading: BriefReading;
  readonly values: {
    readonly sector: string;
    readonly model: string;
    readonly st: string;
    readonly scope: string;
    readonly budget: string;
    readonly name: string;
  };
  /** Motor del modelo activo («» si no hay): entonces el modelo no se elige aquí. */
  readonly engine: string;
  readonly engineLabel: string;
  readonly open: boolean;
  readonly onToggle: (open: boolean) => void;
  readonly onChange: (change: BriefAdjust) => void;
  readonly onReset: () => void;
  readonly onChangeModel: () => void;
}

const SCOPES = [
  ['auto', 'Detectar del texto'],
  ['local', 'Local (una ciudad)'],
  ['nacional', 'Toda España'],
  ['global', 'Internacional'],
] as const;

function Adjust({
  reading,
  values,
  engine,
  engineLabel,
  open,
  onToggle,
  onChange,
  onReset,
  onChangeModel,
}: AdjustProps) {
  const id = useId();
  const now = (text: string) => (reading.empty ? '' : `Ahora: ${text}`);
  const structs = engine
    ? (EST_LITE.MODELS.find((m) => m.id === engine)?.st ?? []).map((st) => ({
        id: st,
        n: EST_LITE.STRUCTS[st]?.n ?? st,
      }))
    : [];
  const value = (event: Event) => (event.currentTarget as HTMLInputElement | HTMLSelectElement).value;
  return (
    <details
      class="cp-adj"
      open={open}
      onToggle={(event) => {
        onToggle(event.currentTarget.open);
      }}
    >
      <summary>
        <Icon name="pen" size={16} /> Ajustar lo detectado <small class="muted">(opcional)</small>
      </summary>
      <div class="cp-adj-grid">
        <label class="cp-field">
          <span class="field-label">Sector</span>
          <select
            class="text-input"
            value={values.sector}
            onChange={(e) => {
              onChange({ sector: value(e) });
            }}
          >
            <option value="auto">Detectar automáticamente</option>
            {SECTORS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
          <small class="fine">
            {now(`${reading.sector.label}${reading.sector.auto ? ' (detectado)' : ''}`)}
          </small>
        </label>
        {engine ? (
          <>
            <div class="cp-field">
              <span class="field-label" id={`${id}-m`}>
                Modelo de negocio
              </span>
              <div class="cp-lock" role="group" aria-labelledby={`${id}-m`}>
                <b>{engineLabel}</b>
                <button type="button" class="btn btn--small btn--ghost" onClick={onChangeModel}>
                  Cambiar
                </button>
              </div>
              <small class="fine">
                {now(
                  `${reading.model.label}${reading.model.auto ? (reading.model.weak ? ' (supuesto)' : ' (detectado)') : ''}`,
                )}
              </small>
            </div>
            <label class="cp-field">
              <span class="field-label">Cómo cobras</span>
              <select
                class="text-input"
                value={values.st}
                onChange={(e) => {
                  onChange({ st: value(e) });
                }}
              >
                <option value="auto">Detectar del texto</option>
                {structs.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.n}
                  </option>
                ))}
              </select>
              <small class="fine">Cambia la estructura de precio del análisis.</small>
            </label>
          </>
        ) : (
          <label class="cp-field">
            <span class="field-label">Modelo de negocio</span>
            <select
              class="text-input"
              value={values.model}
              onChange={(e) => {
                onChange({ model: value(e) });
              }}
            >
              <option value="auto">Detectar automáticamente</option>
              {EST_LITE.MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.n}
                </option>
              ))}
            </select>
            <small class="fine">
              {now(
                `${reading.model.label}${reading.model.auto ? (reading.model.weak ? ' (supuesto)' : ' (detectado)') : ''}`,
              )}
            </small>
          </label>
        )}
        <label class="cp-field">
          <span class="field-label">Ámbito</span>
          <select
            class="text-input"
            value={values.scope}
            onChange={(e) => {
              onChange({ scope: value(e) });
            }}
          >
            {SCOPES.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
          <small class="fine">
            {now(
              `${reading.scope.where || 'según el sector'}${reading.scope.src === 'supuesto' ? ' (supuesto)' : ''}`,
            )}
          </small>
        </label>
        <label class="cp-field">
          <span class="field-label">Presupuesto inicial (€)</span>
          <input
            class="text-input"
            inputMode="numeric"
            autoComplete="off"
            maxLength={8}
            value={values.budget}
            placeholder={reading.empty ? 'Automático' : `Automático: ${formatNumber(reading.budget.v)} €`}
            onInput={(e) => {
              onChange({ budget: value(e) });
            }}
          />
        </label>
        <label class="cp-field">
          <span class="field-label">Nombre del proyecto</span>
          <input
            class="text-input"
            maxLength={40}
            autoComplete="off"
            value={values.name}
            placeholder={reading.empty ? 'Se pondrá solo' : reading.name.v || 'Se pondrá solo'}
            onInput={(e) => {
              onChange({ name: value(e) });
            }}
          />
        </label>
      </div>
      <button type="button" class="btn btn--small btn--ghost" onClick={onReset}>
        <Icon name="refresh" size={16} /> Volver a todo automático
      </button>
    </details>
  );
}

interface EditProps {
  readonly draft: string;
  readonly reading: BriefReading;
  readonly placeholder: string;
  readonly hasRan: boolean;
  /** Se está actualizando el análisis con lo que escribes. */
  readonly applying: boolean;
  readonly error: string;
  readonly adjust: Omit<AdjustProps, 'reading'>;
  readonly onDraft: (text: string) => void;
  readonly onAdd: (key: StemKey) => void;
  readonly onRun: () => void;
  /** «Listo»: cierra la edición (el análisis ya va al día). */
  readonly onDone: () => void;
  readonly onDiscard: () => void;
  /** Cada vez que cambia este número (y no es 0), el cursor va a la caja de texto. */
  readonly focus: number;
}

export function BriefEdit(props: EditProps) {
  const { draft, reading, hasRan, applying, error } = props;
  const area = useRef<HTMLTextAreaElement>(null);
  const titleId = useId();
  useEffect(() => {
    if (!props.focus || !area.current) return;
    const el = area.current;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }, [props.focus]);
  return (
    <section class="card card--hero cp-brief" aria-labelledby={titleId}>
      <div class="cp-brief-head">
        <h2 id={titleId} class="card-title">
          Tu idea de negocio
        </h2>
        <span class="cp-tag cp-tag--gold">Datos de {MKT.corte}</span>
      </div>
      <p class="muted">
        Una frase o un párrafo, con tus palabras. Las herramientas se actualizan solas mientras escribes.
      </p>
      <form
        class="stack"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          props.onRun();
        }}
      >
        <textarea
          ref={area}
          class="idea-input cp-text"
          rows={4}
          maxLength={1500}
          aria-label="Tu idea de negocio"
          aria-describedby={`${titleId}-note`}
          placeholder={props.placeholder}
          value={draft}
          onInput={(event) => {
            props.onDraft(event.currentTarget.value);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              props.onRun();
            }
          }}
        />
        <p class="form-error" role="alert">
          {error}
        </p>
        <div class="cp-brief-actions">
          <span class="fine cp-live-state" aria-live="polite">
            {applying ? 'Actualizando…' : hasRan ? 'Al día' : ''}
          </span>
          {hasRan ? (
            <>
              <button type="button" class="btn btn--ghost" onClick={props.onDiscard}>
                Descartar cambios
              </button>
              <button type="button" class="btn btn--primary" onClick={props.onDone}>
                Listo
              </button>
            </>
          ) : (
            <button type="submit" class="btn btn--primary">
              Ver mi competencia
            </button>
          )}
        </div>
        <p class="fine" id={`${titleId}-note`}>
          Cuanto mejor y más detallada sea la información que des sobre tu idea, más preciso, profundo y
          personalizado será el análisis y las recomendaciones.
        </p>
        <div class="cp-insight">
          <Precision reading={reading} onAdd={props.onAdd} />
          <div class="cp-live">
            <p class="cp-live-h">Lo que entendemos de tu idea</p>
            {reading.empty ? (
              <p class="fine">
                Escribe tu idea y verás aquí, al momento, lo que entendemos: sector, modelo de negocio, ámbito
                y presupuesto.
              </p>
            ) : (
              <UnderstoodList items={understoodItems(reading)} />
            )}
          </div>
        </div>
        <Adjust reading={reading} {...props.adjust} />
        {!draft.trim() && (
          <div class="fine cp-guide">
            Aún no hay nada escrito. Empieza por lo básico, con una frase basta:
            <ol>
              <li>Qué ofreces</li>
              <li>A quién se lo vendes</li>
              <li>Cuánto cobrarías</li>
              <li>Con cuánto empiezas</li>
            </ol>
          </div>
        )}
        <p class="fine">
          <Icon name="lock" size={14} /> Se calcula en tu dispositivo y no se envía nada. Es una simulación:
          mezcla datos de mercado publicados y estimaciones marcadas como tal.
        </p>
      </form>
    </section>
  );
}

interface RecapProps {
  readonly ran: RanBrief;
  /** Tu idea cambió fuera de aquí (en la clásica o en otra pestaña) desde este análisis. */
  readonly stale: boolean;
  readonly onUpdate: () => void;
  readonly onEdit: () => void;
}

/** La ficha en pequeño con el análisis guardado. */
export function BriefRecap({ ran, stale, onUpdate, onEdit }: RecapProps) {
  const det = ran.det as Parameters<typeof understoodItems>[0] | undefined;
  return (
    <section class="card cp-recap" aria-label="La idea que analizaste">
      <div class="cp-recap-row">
        <div class="cp-recap-text">
          <p class="cp-recap-name">{ran.name}</p>
          <p class="muted">{ran.text}</p>
        </div>
        <button type="button" class="btn btn--small" onClick={onEdit}>
          <Icon name="pen" size={16} /> Editar idea
        </button>
      </div>
      {det ? (
        <details class="cp-recap-more">
          <summary>Lo que entendemos de tu idea</summary>
          <UnderstoodList items={understoodItems(det)} />
        </details>
      ) : null}
      {stale && (
        <div class="cp-stale">
          <Icon name="refresh" size={18} />
          <span>Tu idea ha cambiado desde este análisis.</span>
          <button type="button" class="btn btn--small btn--primary" onClick={onUpdate}>
            Poner al día
          </button>
        </div>
      )}
    </section>
  );
}
