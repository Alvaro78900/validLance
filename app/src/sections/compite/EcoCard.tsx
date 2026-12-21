/**
 * «Tu mapa de la competencia»: aquí no damos un mapa hecho. Lo monta cada persona con los competidores
 * que conoce (nombre, precio, especialización y cuota) y los recoloca cuando quiera. Se guardan en
 * `compite.rivals`, como en la clásica. Debajo, las alternativas del sector, en texto (sin gráficos).
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { NicheEntry } from '../../data/market.types';
import { MAX_RIVALS, type NewRival, type RivalChange } from '../../domain/compite/choices';
import { mapBox, placeBubbles, shareText, toX, toY } from '../../domain/compite/ecoMap';
import { priceLabel, specLabel, type Flow, type MapCompetitor } from '../../domain/compite/market';
import { Icon } from '../../ui/Icon';
import { ExternalLink } from './common';
import { Provenance } from './Summary';
import { useWidth } from './useWidth';

interface Props {
  readonly flow: Flow;
  readonly niche: NicheEntry | null;
  readonly selected: string | null;
  readonly onSelect: (id: string) => void;
  readonly onAdd: (rival: NewRival) => Promise<boolean>;
  readonly onMove: (id: string, change: RivalChange) => void;
  readonly onRemove: (comp: MapCompetitor) => void;
}

const where = (c: { readonly x: number; readonly y: number }): string =>
  `precio ${priceLabel(c.x)}, especialización ${specLabel(c.y)}`;

/** El mapa, solo con tus competidores y contigo. */
function YourMap({
  flow,
  rivals,
  selected,
  onSelect,
}: {
  readonly flow: Flow;
  readonly rivals: readonly MapCompetitor[];
  readonly selected: string | null;
  readonly onSelect: (id: string) => void;
}) {
  const [ref, width] = useWidth(360);
  const box = mapBox(width);
  const plotW = box.w - box.left - box.right;
  const plotH = box.h - box.top - box.bottom;
  const placed = placeBubbles(box, rivals, flow.eco.me);
  const order = [...placed].sort((a, b) => Number(a.comp.id === selected) - Number(b.comp.id === selected));
  const mx = toX(box, flow.eco.me.x);
  const my = toY(box, flow.eco.me.y);
  return (
    <div class="cp-eco-wrap" ref={ref}>
      <svg
        class="cp-eco-sv"
        viewBox={`0 0 ${String(box.w)} ${String(box.h)}`}
        width={box.w}
        height={box.h}
        role="group"
        aria-label="Tu mapa de la competencia: precio frente a especialización; el tamaño de cada círculo es la cuota que le das"
      >
        {[0, 5, 10].map((v) => (
          <g key={v} class={v === 0 ? 'ax' : 'gl'}>
            <line x1={box.left} x2={box.w - box.right} y1={toY(box, v)} y2={toY(box, v)} />
            <line y1={box.top} y2={box.top + plotH} x1={toX(box, v)} x2={toX(box, v)} />
          </g>
        ))}
        <text class="q-l" x={box.left + 8} y={box.top + 14}>
          A medida y económico
        </text>
        <text class="q-l" x={box.w - box.right - 8} y={box.top + 14} text-anchor="end">
          A medida y caro
        </text>
        <text class="q-l" x={box.left + 8} y={box.top + plotH - 8}>
          Estándar y económico
        </text>
        <text class="q-l" x={box.w - box.right - 8} y={box.top + plotH - 8} text-anchor="end">
          Estándar y caro
        </text>
        <text class="ax-t" x={box.left + plotW / 2} y={box.h - 8} text-anchor="middle">
          Precio: de más barato a más caro
        </text>
        <text
          class="ax-t"
          transform={`translate(13 ${String(box.top + plotH / 2)}) rotate(-90)`}
          text-anchor="middle"
        >
          Especialización: de estándar a a medida
        </text>
        {order.map((p) => {
          const on = p.comp.id === selected;
          const label = `${p.comp.name}: ${where(p.comp)}, cuota ${shareText(p.comp.share)} por ciento`;
          return (
            <g
              key={p.comp.id}
              class={`bub-g${on ? ' sel' : ''}`}
              tabindex={0}
              role="button"
              aria-pressed={on}
              aria-label={label}
              onClick={() => {
                onSelect(p.comp.id);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onSelect(p.comp.id);
                }
              }}
            >
              <title>{label}</title>
              <circle class="hit" cx={p.cx} cy={p.cy} r={Math.max(p.r, 15)} />
              <circle class="bub bub--usr" cx={p.cx} cy={p.cy} r={p.r} />
              <text class="bl" x={p.label.x} y={p.label.y} text-anchor={p.label.anchor}>
                {p.text}
              </text>
            </g>
          );
        })}
        <g class="me" role="img" aria-label={`Tú: ${where(flow.eco.me)} (según tu descripción)`}>
          <path
            d={`M${String(mx)} ${String(my - 9)}L${String(mx + 9)} ${String(my)}L${String(mx)} ${String(my + 9)}L${String(mx - 9)} ${String(my)}Z`}
          />
          <text class="bl" x={mx + 13} y={my + 4}>
            Tú
          </text>
        </g>
      </svg>
      <div class="cp-leg">
        <span>
          <i class="lg lg--usr" />
          Tus competidores
        </span>
        <span>
          <i class="lg lg--me" />
          Tú (según tu descripción)
        </span>
        <span class="muted">Tamaño = cuota que le das</span>
      </div>
    </div>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  text,
  onChange,
}: {
  readonly label: string;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly text: string;
  readonly onChange: (value: number) => void;
}) {
  return (
    <label class="cp-slider">
      <span>{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={1}
        value={value}
        aria-valuetext={text}
        onInput={(e) => {
          onChange(Number(e.currentTarget.value));
        }}
      />
      <b>{text}</b>
    </label>
  );
}

/** Uno de tus competidores, para recolocarlo o quitarlo. */
function RivalRow({
  comp,
  on,
  onMove,
  onRemove,
}: {
  readonly comp: MapCompetitor;
  readonly on: boolean;
  readonly onMove: (id: string, change: RivalChange) => void;
  readonly onRemove: (comp: MapCompetitor) => void;
}) {
  // Lo que mueves se ve al momento en el deslizador; se guarda 300 ms después del último cambio.
  const [draft, setDraft] = useState({ x: comp.x, y: comp.y, share: comp.share });
  const pending = useRef<RivalChange>({});
  const timer = useRef(0);
  useEffect(() => {
    setDraft({ x: comp.x, y: comp.y, share: comp.share });
  }, [comp.x, comp.y, comp.share]);
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
    },
    [],
  );
  const change = (part: RivalChange) => {
    setDraft((d) => ({ ...d, ...part }));
    pending.current = { ...pending.current, ...part };
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      onMove(comp.id, pending.current);
      pending.current = {};
    }, 300);
  };
  return (
    <li class={`cp-yr${on ? ' is-on' : ''}`} id={`cp-yr-${comp.id}`}>
      <div class="cp-dt-h">
        <b>{comp.name}</b>
        <button
          type="button"
          class="btn btn--small btn--ghost"
          onClick={() => {
            onRemove(comp);
          }}
        >
          <Icon name="trash" size={16} /> Quitar <span class="sr-only">{comp.name}</span>
        </button>
      </div>
      <Slider
        label="Precio (0 barato, 10 caro)"
        value={Math.round(draft.x)}
        min={0}
        max={10}
        text={`${String(Math.round(draft.x))} · ${priceLabel(draft.x)}`}
        onChange={(x) => {
          change({ x });
        }}
      />
      <Slider
        label="Especialización (0 estándar, 10 a medida)"
        value={Math.round(draft.y)}
        min={0}
        max={10}
        text={`${String(Math.round(draft.y))} · ${specLabel(draft.y)}`}
        onChange={(y) => {
          change({ y });
        }}
      />
      <Slider
        label="Cuota aproximada"
        value={Math.round(draft.share)}
        min={1}
        max={40}
        text={`${String(Math.round(draft.share))} %`}
        onChange={(share) => {
          change({ share });
        }}
      />
    </li>
  );
}

interface Suggestion {
  readonly name: string;
  readonly x: number;
  readonly y: number;
}

/** «Añadir competidor», con sugerencias que rellenan el formulario (decides tú si lo añades). */
function AddRival({
  count,
  suggestions,
  onAdd,
}: {
  readonly count: number;
  readonly suggestions: readonly Suggestion[];
  readonly onAdd: (rival: NewRival) => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [x, setX] = useState(5);
  const [y, setY] = useState(5);
  const [share, setShare] = useState(5);
  const [error, setError] = useState('');
  const nameRef = useRef<HTMLInputElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (open) nameRef.current?.focus();
  }, [open]);

  const start = (s?: Suggestion) => {
    setName(s?.name ?? '');
    setX(Math.round(s?.x ?? 5));
    setY(Math.round(s?.y ?? 5));
    setShare(5);
    setError('');
    setOpen(true);
  };
  const close = () => {
    setOpen(false);
    setError('');
    requestAnimationFrame(() => toggleRef.current?.focus());
  };

  if (count >= MAX_RIVALS) {
    return (
      <p class="fine">
        Ya tienes {MAX_RIVALS} competidores en tu mapa (el máximo): quita uno para añadir otro.
      </p>
    );
  }
  if (!open) {
    return (
      <div class="cp-eco-add">
        <button
          ref={toggleRef}
          type="button"
          class="btn btn--small btn--primary"
          onClick={() => {
            start();
          }}
        >
          <Icon name="plus" size={16} /> {count ? 'Añadir otro competidor' : 'Añadir mi primer competidor'}
        </button>
        {suggestions.length > 0 && (
          <div class="cp-sugg">
            <p class="fine">¿Te sirve alguno de estos? Tócalo para empezar con su nombre:</p>
            <div class="cp-chips">
              {suggestions.map((s) => (
                <button
                  key={s.name}
                  type="button"
                  class="chip"
                  onClick={() => {
                    start(s);
                  }}
                >
                  <Icon name="plus" size={14} /> {s.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }
  return (
    <form
      class="cp-eco-form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!name.trim()) {
          setError('Escribe el nombre del competidor');
          nameRef.current?.focus();
          return;
        }
        void onAdd({ name, x, y, share }).then((ok) => {
          if (ok) close();
        });
      }}
    >
      <label class="cp-field">
        <span class="field-label">Nombre</span>
        <input
          ref={nameRef}
          class="text-input"
          maxLength={40}
          autoComplete="off"
          placeholder="Nombre del competidor"
          value={name}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? 'cp-ea-err' : undefined}
          onInput={(e) => {
            setName(e.currentTarget.value);
            if (error) setError('');
          }}
        />
      </label>
      {error && (
        <p id="cp-ea-err" class="form-error" role="alert">
          {error}
        </p>
      )}
      <Slider
        label="Precio (0 barato, 10 caro)"
        value={x}
        min={0}
        max={10}
        text={`${String(x)} · ${priceLabel(x)}`}
        onChange={setX}
      />
      <Slider
        label="Especialización (0 estándar, 10 a medida)"
        value={y}
        min={0}
        max={10}
        text={`${String(y)} · ${specLabel(y)}`}
        onChange={setY}
      />
      <Slider
        label="Cuota aproximada"
        value={share}
        min={1}
        max={40}
        text={`${String(share)} %`}
        onChange={setShare}
      />
      <p class="fine">Pon lo que sepas o creas: lo puedes cambiar cuando quieras.</p>
      <div class="cp-row">
        <button type="submit" class="btn btn--small btn--primary">
          <Icon name="plus" size={16} /> Añadir
        </button>
        <button type="button" class="btn btn--small btn--ghost" onClick={close}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

function Notes({ items, icon }: { readonly items: readonly string[]; readonly icon: 'alert' | 'bulb' }) {
  return (
    <ul class="cp-dt-l">
      {items.map((t) => (
        <li key={t}>
          <Icon name={icon} size={16} />
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}

/** Las alternativas típicas del sector, en texto: qué son, cuánto pesan, dónde flojean y cómo aprovecharlo. */
function SectorAlternatives({ flow }: { readonly flow: Flow }) {
  const comps = flow.eco.comps.filter((c) => !c.user).sort((a, b) => b.share - a.share);
  const alts = flow.eco.alts.map((a) => a.name.toLowerCase());
  return (
    <div class="cp-eco-share">
      <h4 id="cp-alt-t" class="cp-sub-t">
        Alternativas que ya existen en tu sector
      </h4>
      <p class="fine">
        Son tipos de alternativa, no empresas concretas: una estimación por sector para que sepas con qué te
        comparan tus clientes.
        {flow.D.comp.length > 0 &&
          ' Las cuotas publicadas llevan su fuente; el resto son estimaciones, porque la mayoría de empresas no publica sus ventas en España.'}
      </p>
      <ul class="cp-alt-l">
        {comps.map((c) => (
          <li key={c.id}>
            <details class="cp-alt">
              <summary>
                <span class="cp-alt-n">
                  <b>{c.name}</b>
                  <small>
                    {c.kind} · {c.tyL}
                  </small>
                </span>
                <span class="cp-alt-v">
                  ≈ {shareText(c.share)} % <Provenance d={c.cuota} />
                </span>
              </summary>
              <div class="cp-alt-b">
                <p>
                  <span class="muted">Cuota {flow.eco.shareOf}:</span> ≈ {shareText(c.share)} %
                  {c.cuota.m && c.cuota.t !== 'p' ? ` (${c.cuota.m})` : ''}
                  {c.cuota.src && (
                    <>
                      {' '}
                      · <ExternalLink href={c.cuota.src.u}>{c.cuota.src.n}</ExternalLink>
                    </>
                  )}
                </p>
                <p>
                  <span class="muted">Precio:</span> {c.precio.txt} <Provenance d={c.precio} />
                  {c.thrL && <span class="muted"> · {c.thrL}</span>}
                </p>
                {c.debil.length > 0 && (
                  <>
                    <p class="cp-sub-t">Dónde flojea</p>
                    <Notes items={c.debil} icon="alert" />
                  </>
                )}
                {c.ataque.length > 0 && (
                  <>
                    <p class="cp-sub-t">Cómo aprovecharlo</p>
                    <Notes items={c.ataque} icon="bulb" />
                  </>
                )}
                {c.web && <ExternalLink href={`https://${c.web}`}>{c.web}</ExternalLink>}
              </div>
            </details>
          </li>
        ))}
      </ul>
      <p class="fine">
        El resto del mercado (≈ {shareText(Math.round(flow.eco.rest))} %) son otras empresas y demanda sin
        cubrir.
        {alts.length > 0 && ` También compites con «${alts.join('» y «')}», que no tienen empresa detrás.`}
      </p>
    </div>
  );
}

export function EcoCard({ flow, niche, selected, onSelect, onAdd, onMove, onRemove }: Props) {
  const yours = flow.eco.comps.filter((c) => c.user);
  const taken = new Set(yours.map((c) => c.name.toLowerCase()));
  const suggestions: Suggestion[] = (
    niche
      ? niche.c.map((c) => ({ name: c.n, x: 5, y: 5 }))
      : flow.eco.comps.filter((c) => !c.user).map((c) => ({ name: c.name, x: c.x, y: c.y }))
  )
    .filter((s) => !taken.has(s.name.toLowerCase()))
    .slice(0, 6);
  const select = (id: string) => {
    onSelect(id);
    requestAnimationFrame(() => {
      document.getElementById(`cp-yr-${id}`)?.scrollIntoView({ block: 'nearest' });
    });
  };
  return (
    <div class="cp-eco">
      <div class="cp-eco-map">
        <p class="fine">
          Aquí no te damos un mapa hecho: lo montas tú con los competidores que conoces. Coloca a cada uno por
          su precio y por lo especializado que es, y mira dónde queda sitio para ti. Puedes cambiarlo cuando
          quieras.
        </p>
        {yours.length > 0 ? (
          <>
            <YourMap flow={flow} rivals={yours} selected={selected} onSelect={select} />
            <ul class="cp-yr-l" aria-label="Tus competidores">
              {yours.map((c) => (
                <RivalRow key={c.id} comp={c} on={c.id === selected} onMove={onMove} onRemove={onRemove} />
              ))}
            </ul>
          </>
        ) : (
          <div class="cp-eco-e">
            <Icon name="eye" size={22} />
            <p>
              <b>Tu mapa está vacío.</b> Añade a los competidores que conozcas (los que salen al buscar tu
              servicio, los que te nombran tus clientes…) y aparecerán aquí.
            </p>
          </div>
        )}
        <AddRival count={yours.length} suggestions={suggestions} onAdd={onAdd} />
      </div>
      <SectorAlternatives flow={flow} />
    </div>
  );
}
