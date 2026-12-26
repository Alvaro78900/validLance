/**
 * Apartado 1 · Competidores: quiénes son (por tipo), en qué grupo juegan (precio y tamaño) y su ficha.
 * Lo que apuntas aquí lo usan todos los demás apartados: no se pide dos veces.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { PanelObject } from '../../../classic/panel';
import type { RanBrief } from '../../../domain/compite/brief';
import {
  competitorsAction,
  isFree,
  lookupLinks,
  PRICE_LEVELS,
  priceLevel,
  strategicGroups,
  typeCounts,
  type RivalAction,
} from '../../../domain/compite/competitors';
import { priceDecision } from '../../../domain/compite/decisions';
import { formatNumber } from '../../../domain/compite/market';
import {
  BILLING,
  MAX_SHEET,
  myRivals,
  priceFromText,
  RIVAL_TYPES,
  SIZES,
  webLink,
  type MyRival,
  type MyRivalChange,
  type RivalType,
} from '../../../domain/compite/myRivals';
import { nicheForRan } from '../../../domain/compite/niches';
import { rivalId } from '../../../domain/compite/choices';
import { addMyRival, changeMyRival, removeMyRival } from '../../../state/compite';
import { Icon } from '../../../ui/Icon';
import { ExternalLink } from '../common';
import { Field } from '../Field';
import { Choices } from './Choices';
import { takeRival } from './nav';
import { Origin } from './origin';
import { Todo } from './parts';
import { Suggestions } from './Suggestions';

/** Cada tipo tiene su forma, además de su color. */
const SHAPE: Readonly<Record<RivalType, string>> = { direct: '●', indirect: '▲', substitute: '■' };
const PLURAL: Readonly<Record<RivalType, string>> = {
  direct: 'Directos',
  indirect: 'Indirectos',
  substitute: 'Sustitutos',
};

const money = (v: number): string => `${formatNumber(v, v % 1 ? 2 : 0)} €`;
/** Escribir «0» significa que es gratis. */
const priceWord = (r: MyRival): string =>
  r.price !== null ? money(r.price) : isFree(r) ? 'Gratis' : 'Sin precio';
const calm = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function Mark({ type }: { readonly type: RivalType | '' }) {
  return (
    <span class={`cs-shape cs-shape--${type || 'none'}`} aria-hidden="true">
      {type ? SHAPE[type] : '○'}
    </span>
  );
}

function Counts({ rivals }: { readonly rivals: readonly MyRival[] }) {
  const counts = typeCounts(rivals);
  return (
    <ul class="cs-counts" aria-label="Competidores por tipo">
      {RIVAL_TYPES.map((t) => (
        <li key={t.id}>
          <Mark type={t.id} />
          <b>{counts[t.id]}</b> <span>{PLURAL[t.id]}</span>
        </li>
      ))}
    </ul>
  );
}

function Groups({
  panel,
  rivals,
}: {
  readonly panel: PanelObject | null;
  readonly rivals: readonly MyRival[];
}) {
  const groups = strategicGroups(rivals);
  const prices = rivals.map((r) => r.price).filter((p): p is number => p !== null);
  const mine = priceDecision(panel ?? {}).v;
  const myLevel = mine === null ? null : priceLevel(mine, prices);
  return (
    <section class="cs-block" aria-labelledby="cs-groups-t">
      <h3 id="cs-groups-t">Grupos de rivales</h3>
      {groups.placed.length < 2 ? (
        <p class="fine">
          Para verlos en grupos apunta el precio y el tamaño de 2 o más. El grupo dice contra quién compites
          de verdad.
        </p>
      ) : (
        <>
          <table class="cs-grid">
            <caption class="sr-only">Competidores según su precio y su tamaño</caption>
            <thead>
              <tr>
                <th scope="col">
                  <span class="sr-only">Tamaño</span>
                </th>
                {PRICE_LEVELS.map((l) => (
                  <th key={l.id} scope="col">
                    {l.label}
                    {myLevel === l.id && <small class="cs-you">tu precio</small>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...SIZES].reverse().map((size) => (
                <tr key={size.id}>
                  <th scope="row">{size.label}</th>
                  {PRICE_LEVELS.map((level) => (
                    <td key={level.id}>
                      {groups.placed
                        .filter((p) => p.size === size.id && p.level === level.id)
                        .map((p) => (
                          <span key={p.rival.id} class="cs-chipname">
                            <Mark type={p.rival.type} /> {p.rival.name}
                          </span>
                        ))}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p class="fine">
            Barato y caro se comparan con la mitad de los precios que apuntaste: 15 % por debajo o por encima.
            Los gratis van con los baratos.
          </p>
        </>
      )}
      {groups.placed.length >= 2 && groups.missing.length > 0 && (
        <p class="fine">
          Sin colocar (les falta precio o tamaño): {groups.missing.map((r) => r.name).join(', ')}.
        </p>
      )}
    </section>
  );
}

function Sheet({
  rival,
  open,
  onToggle,
}: {
  readonly rival: MyRival;
  readonly open: boolean;
  readonly onToggle: (open: boolean) => void;
}) {
  const r = rival;
  const change = (patch: MyRivalChange) => void changeMyRival(r.id, patch);
  const link = webLink(r.web);
  const [more, setMore] = useState(false);
  return (
    <details
      id={`cs-r-${r.id}`}
      class="cs-card"
      open={open}
      onToggle={(e) => {
        onToggle(e.currentTarget.open);
      }}
    >
      <summary>
        <span class="cp-mr-av" aria-hidden="true">
          {r.name.slice(0, 1).toUpperCase()}
        </span>
        <span class="cs-card-h">
          <b>{r.name}</b>
          <small>
            <Mark type={r.type} />{' '}
            {r.type ? (RIVAL_TYPES.find((t) => t.id === r.type)?.label ?? '') : 'Sin tipo'} · {priceWord(r)}
          </small>
        </span>
        <Icon name="chevron" size={18} />
      </summary>
      <div class="cs-card-b">
        {r.origin && (
          <p class="cs-src">
            <span class="cs-tag">
              {r.origin === 'niche'
                ? 'De la lista de tu nicho'
                : 'Estimación: tipo de alternativa de tu sector'}
            </span>
          </p>
        )}
        <p class="cs-look">
          <span>Míralo aquí:</span>
          {lookupLinks(r.name).map((l) => (
            <ExternalLink key={l.label} href={l.url}>
              {l.label}
            </ExternalLink>
          ))}
        </p>
        <Choices
          legend="Tipo"
          options={RIVAL_TYPES}
          value={r.type}
          onPick={(type) => {
            change({ type });
          }}
        />
        <p class="ex-help">
          {RIVAL_TYPES.find((t) => t.id === r.type)?.help ??
            'Directo: vende lo mismo que tú al mismo cliente.'}
        </p>
        <Field
          label="Lo que cobra (€, por lo mismo que vendes tú)"
          decimal
          value={r.price === null ? '' : String(r.price).replace('.', ',')}
          onSave={(v) => {
            change(priceFromText(v));
          }}
        />
        <Origin
          value={r.price === null && !isFree(r) ? '' : priceWord(r)}
          hint="Míralo en su web o pide presupuesto. Si es gratis, pon 0."
        />
        <Field
          label="Qué hace bien"
          multiline
          value={r.good}
          onSave={(good) => {
            change({ good });
          }}
        />
        <Field
          label="Dónde flojea"
          multiline
          value={r.bad}
          onSave={(bad) => {
            change({ bad });
          }}
        />
        <details
          class="cs-more"
          open={more}
          onToggle={(e) => {
            setMore(e.currentTarget.open);
          }}
        >
          <summary>Más datos (opcional)</summary>
          <Choices
            legend="Tamaño aproximado"
            options={SIZES}
            value={r.size ?? ''}
            onPick={(size) => {
              change({ size });
            }}
          />
          <p class="ex-help">
            {SIZES.find((s) => s.id === r.size)?.help ??
              'Míralo en su página «equipo» o por cuántas reseñas tiene.'}
          </p>
          <Field
            label="Qué ofrece"
            multiline
            value={r.offer ?? ''}
            onSave={(offer) => {
              change({ offer });
            }}
          />
          <Origin src={r.src?.offer} value={r.offer ?? ''} hint="Míralo en su web." />
          <Field
            label="Web o red social"
            value={r.web}
            onSave={(web) => {
              change({ web });
            }}
          />
          <Origin src={r.src?.web} value={r.web} hint="Búscala en Google (enlaces abajo)." />
          {link && <ExternalLink href={link}>Abrir su web</ExternalLink>}
          {r.priceNote && (
            <>
              <p class="cs-note">Publica: {r.priceNote}</p>
              <Origin src={r.src?.priceNote} value={r.priceNote} />
            </>
          )}
          <Choices
            legend="Cómo cobra"
            options={BILLING}
            value={r.billing}
            onPick={(billing) => {
              change({ billing });
            }}
          />
        </details>
        <button
          type="button"
          class="btn btn--small btn--danger"
          onClick={() => void removeMyRival(r.id, r.name)}
        >
          <Icon name="trash" size={16} /> Quitar {r.name}
        </button>
      </div>
    </details>
  );
}

export function Competitors({
  panel,
  ran,
}: {
  readonly panel: PanelObject | null;
  readonly ran: RanBrief | null;
}) {
  const rivals = myRivals(panel);
  const niche = ran ? nicheForRan(ran) : null;
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const input = useRef<HTMLInputElement>(null);
  const full = rivals.length >= MAX_SHEET;

  const toggle = (id: string, on: boolean) => {
    setOpen((current) => {
      if (current.has(id) === on) return current;
      const next = new Set(current);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  };
  const show = (id: string) => {
    toggle(id, true);
    requestAnimationFrame(() => {
      const card = document.getElementById(`cs-r-${id}`);
      card?.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
      card?.querySelector('summary')?.focus({ preventScroll: true });
    });
  };
  const add = (value: string, extra: MyRivalChange = {}) => {
    if (!value.trim()) {
      setError('Escribe el nombre del competidor');
      input.current?.focus();
      return;
    }
    setError('');
    const id = rivalId();
    void addMyRival(value, extra, id).then((ok) => {
      if (!ok) return;
      setName('');
      // La ficha recién añadida se abre para completarla.
      toggle(id, true);
    });
  };

  // Desde «Tú y ellos» se llega con una ficha elegida.
  useEffect(() => {
    const id = takeRival();
    if (id) show(id);
  }, []);

  const action: RivalAction = competitorsAction(rivals);
  const runAction = () => {
    if (action.kind === 'add') {
      input.current?.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
      input.current?.focus({ preventScroll: true });
    } else if (action.kind === 'open') show(action.rivalId);
    else if (action.kind === 'reviews') toggle(action.rivalId, true);
  };
  const reviews =
    action.kind === 'reviews'
      ? lookupLinks(action.name).find((l) => l.label === 'Opiniones')?.url
      : undefined;

  return (
    <>
      {action.kind !== 'next' && (
        <Todo label={action.label} onClick={runAction} {...(reviews ? { href: reviews } : {})} />
      )}

      <section class="cs-block" aria-labelledby="cs-sheets-t">
        <h3 id="cs-sheets-t">{rivals.length ? 'Sus fichas' : 'Apunta el primero'}</h3>
        {rivals.length > 0 && (
          <ul class="cs-sheets" aria-label="Mis competidores">
            {rivals.map((r) => (
              <li key={r.id}>
                <Sheet
                  rival={r}
                  open={open.has(r.id)}
                  onToggle={(on) => {
                    toggle(r.id, on);
                  }}
                />
              </li>
            ))}
          </ul>
        )}
        {full ? (
          <p class="fine">Tienes {MAX_SHEET} fichas (el máximo): quita una para añadir otra.</p>
        ) : (
          <form
            class="ex-add"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              add(name);
            }}
          >
            <input
              ref={input}
              class="text-input"
              aria-label="Nombre del competidor"
              placeholder="Nombre del competidor"
              maxLength={40}
              autoComplete="off"
              value={name}
              onInput={(e) => {
                setName(e.currentTarget.value);
              }}
            />
            <button type="submit" class="btn btn--small">
              <Icon name="plus" size={16} /> Añadir
            </button>
          </form>
        )}
        <p class="form-error" role="alert">
          {error}
        </p>
        {!full && <Suggestions panel={panel} ran={ran} niche={niche} rivals={rivals} onAdd={add} />}
      </section>

      {rivals.length > 1 && (
        <details class="cs-more">
          <summary>Verlos por tipo, precio y tamaño</summary>
          <Counts rivals={rivals} />
          <Groups panel={panel} rivals={rivals} />
        </details>
      )}
    </>
  );
}
