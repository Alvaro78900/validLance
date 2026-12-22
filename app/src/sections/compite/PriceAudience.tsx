/**
 * «Tu precio» y «Tu público»: te aconsejamos según tu competencia, pero decides tú.
 * - Precio: lo que cobra tu competencia (banda del oficio, precios publicados y los que apuntes tú),
 *   tres formas de colocarte con la que te aconsejamos según el nivel de competencia, y tu precio final.
 * - Público: los perfiles de cliente de tu modelo, cuánta competencia se disputa cada uno y si encaja
 *   con tu precio; eliges uno o lo escribes con tus palabras.
 */
import { useEffect, useId, useRef, useState } from 'preact/hooks';
import type { NicheEntry } from '../../data/market.types';
import {
  audienceCompetition,
  leastDisputed,
  personaAudience,
  personaAxes,
  priceFit,
  type AudienceCompetition,
  type Dispute,
  type MapRival,
} from '../../domain/compite/audience';
import type { CompetitionLevel } from '../../domain/compite/competition';
import {
  AUDIENCE_MAX,
  MAX_REFS,
  cleanPrice,
  type PriceChange,
  type PriceDecision,
} from '../../domain/compite/decisions';
import { formatNumber } from '../../domain/compite/market';
import { NICHE_STAMP } from '../../domain/compite/niches';
import {
  activeBand,
  presetBand,
  priceAdvice,
  priceVerdict,
  sourceOf,
  userBand,
  type PriceBand,
  type TierId,
} from '../../domain/compite/pricing';
import { Icon } from '../../ui/Icon';
import { ExternalLink } from './common';

const SAVE_DELAY_MS = 400;

/** «25 €/h», «12,5 €». */
export const priceText = (v: number, unit: string): string =>
  `${formatNumber(v, v % 1 ? 2 : 0)} ${unit || '€'}`.trim();

const KIND: Readonly<Record<PriceBand['t'], readonly [string, string]>> = {
  p: ['Publicado', 'ok'],
  e: ['Estimado', 'warn'],
  u: ['Dato tuyo', 'acc'],
};

/** La unidad con la que empieza tu precio: la tuya, la de la banda del oficio o la de tu idea. */
export function startUnit(
  decision: PriceDecision,
  market: PriceBand | null,
  per: string | undefined,
): string {
  if (decision.u) return decision.u;
  if (market) return market.u;
  return per ? `€/${per}` : '€';
}

interface PriceProps {
  readonly level: CompetitionLevel;
  readonly levelLabel: string;
  /** Ya te diferencias (has aplicado alguna propuesta de «Diferénciate»). */
  readonly differentiated: boolean;
  /** La plantilla de oficio que se reconoció en tu idea, si hay. */
  readonly preset: string | null;
  readonly presetName: string;
  /** El precio que escribiste en tu idea, si había. */
  readonly ideaPrice: { readonly v: number; readonly per?: string } | null;
  readonly niche: NicheEntry | null;
  readonly decision: PriceDecision;
  readonly onSave: (change: PriceChange) => void;
}

function BandLine({ band, title }: { readonly band: PriceBand; readonly title: string }) {
  const [kind, tone] = KIND[band.t];
  return (
    <div class="cp-pr-band">
      <p>
        <b>{title}:</b> de {priceText(band.lo, band.u)} a {priceText(band.hi, band.u)}{' '}
        <span class="muted">(lo habitual, {priceText(band.mid, band.u)})</span>{' '}
        <span class={`cp-tag cp-tag--${tone}`}>{kind}</span>
      </p>
      {band.note && <p class="fine">{band.note}</p>}
      {band.src.map((key) => {
        const src = sourceOf(key);
        return src ? (
          <ExternalLink key={key} href={src.u}>
            {src.n}
            {src.d ? ` · ${src.d}` : ''}
          </ExternalLink>
        ) : null;
      })}
    </div>
  );
}

/** Los precios de tu competencia que apuntas tú (con 2 ya hay una banda tuya). */
function OwnRefs({
  refs,
  unit,
  onChange,
}: {
  readonly refs: readonly number[];
  readonly unit: string;
  readonly onChange: (refs: readonly number[]) => void;
}) {
  const id = useId();
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const add = () => {
    const v = cleanPrice(value);
    if (v === null) {
      setError('Escribe un precio mayor que 0');
      return;
    }
    setError('');
    setValue('');
    onChange([...refs, v]);
  };
  return (
    <div class="cp-pr-refs">
      <p class="cp-sub-t">Apunta lo que cobran tus competidores</p>
      <p class="fine">
        Mira 3 o 4 competidores y escribe su precio por lo mismo que ofreces tú. Con 2 precios ya te
        comparamos con tus propios datos.
      </p>
      {refs.length > 0 && (
        <ul class="cp-chips" aria-label="Precios que has apuntado">
          {refs.map((r, i) => (
            <li key={`${String(r)}-${String(i)}`} class="chip cp-pr-ref">
              {priceText(r, unit)}
              <button
                type="button"
                class="cp-pr-del"
                aria-label={`Quitar ${priceText(r, unit)}`}
                onClick={() => {
                  onChange(refs.filter((_, j) => j !== i));
                }}
              >
                <Icon name="close" size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {refs.length < MAX_REFS ? (
        <form
          class="cp-pr-add"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            add();
          }}
        >
          <label for={`${id}-ref`}>Precio de un competidor ({unit})</label>
          <div class="cp-pr-row">
            <input
              id={`${id}-ref`}
              class="input"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={value}
              aria-describedby={`${id}-err`}
              onInput={(event) => {
                setValue(event.currentTarget.value);
              }}
            />
            <button type="submit" class="btn btn--small">
              <Icon name="plus" size={16} /> Apuntar
            </button>
          </div>
          <p class="form-error" id={`${id}-err`} role="alert">
            {error}
          </p>
        </form>
      ) : (
        <p class="fine">Has apuntado {MAX_REFS}: suficientes para compararte.</p>
      )}
    </div>
  );
}

export function PriceTool(props: PriceProps) {
  const id = useId();
  const { decision, level } = props;
  const market = presetBand(props.preset);
  const unit = startUnit(decision, market, props.ideaPrice?.per);
  const own = userBand(decision.refs, unit);
  const band = activeBand(own, market);
  const advice = priceAdvice(band, level, props.differentiated);
  const published = (props.niche?.c ?? []).filter((c) => c.price);

  // Lo que escribes se ve al momento y se guarda tras una pausa.
  const [draft, setDraft] = useState(decision.v === null ? '' : String(decision.v).replace('.', ','));
  const [unitDraft, setUnitDraft] = useState(unit);
  const timer = useRef(0);
  const lastSaved = useRef(decision.v);
  useEffect(() => {
    if (decision.v !== lastSaved.current) {
      lastSaved.current = decision.v;
      setDraft(decision.v === null ? '' : String(decision.v).replace('.', ','));
    }
  }, [decision.v]);
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
    },
    [],
  );
  const schedule = (change: PriceChange) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      if ('v' in change) lastSaved.current = change.v ?? null;
      props.onSave(change);
    }, SAVE_DELAY_MS);
  };
  const choose = (v: number) => {
    window.clearTimeout(timer.current);
    setDraft(String(v).replace('.', ','));
    lastSaved.current = v;
    props.onSave({ v, u: unitDraft });
  };

  const price = cleanPrice(draft);
  const verdict = priceVerdict(price, band, level, advice.recommended);

  return (
    <div class="cp-area cp-pr">
      <p class="muted">
        Te aconsejamos según tu competencia; <b>el precio final lo decides tú</b>. Nada se aplica solo.
      </p>

      <div class="cp-pr-sec" aria-labelledby={`${id}-ref-t`}>
        <h4 id={`${id}-ref-t`}>Lo que cobra tu competencia</h4>
        {market && <BandLine band={market} title={`Banda de ${props.presetName.toLowerCase()}`} />}
        {published.length > 0 && (
          <div>
            <p class="cp-sub-t">
              Precios publicados de competidores reales{' '}
              <span class="cp-tag cp-tag--ok">Verificados · {NICHE_STAMP}</span>
            </p>
            <ul class="cp-pr-pub">
              {published.map((c) => (
                <li key={c.n}>
                  <ExternalLink href={c.u}>{c.n}</ExternalLink>: {c.price}
                </li>
              ))}
            </ul>
          </div>
        )}
        {!market && !published.length && !own && (
          <p class="cp-note">
            <Icon name="alert" size={18} />
            <span>
              <b>No tenemos precios fiables de tu nicho.</b> No te damos una cifra inventada: apunta lo que
              cobran tus competidores y te comparamos con eso.
            </span>
          </p>
        )}
        <OwnRefs
          refs={decision.refs}
          unit={unit}
          onChange={(refs) => {
            props.onSave({ refs, u: unitDraft });
          }}
        />
        {own && <BandLine band={own} title="Tu banda" />}
      </div>

      <div class="cp-pr-sec" aria-labelledby={`${id}-adv-t`}>
        <h4 id={`${id}-adv-t`}>Cómo colocarte con {props.levelLabel.toLowerCase()}</h4>
        <p>{advice.why}</p>
        <ul class="cp-pr-opts">
          {advice.options.map((o) => (
            <li key={o.id} class={`cp-pr-opt${o.recommended ? ' is-rec' : ''}`}>
              <p class="cp-pr-opt-h">
                <b>{o.title}</b>
                {o.recommended && (
                  <span class="cp-tag cp-tag--acc">
                    <Icon name="bulb" size={12} /> Te lo aconsejamos
                  </span>
                )}
              </p>
              {o.from !== null && o.to !== null && band && (
                <p class="cp-pr-range">
                  {priceText(o.from, band.u)} – {priceText(o.to, band.u)}
                </p>
              )}
              <p class="fine">
                <b>Cuándo:</b> {o.when}
              </p>
              <p class="fine">
                <b>Ojo:</b> {o.risk}
              </p>
              {o.start !== null && (
                <button
                  type="button"
                  class="btn btn--small btn--ghost"
                  onClick={() => {
                    choose(o.start ?? 0);
                  }}
                >
                  Probar con {priceText(o.start, unitDraft)}
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>

      <div class="cp-pr-sec cp-pr-mine" aria-labelledby={`${id}-mine-t`}>
        <h4 id={`${id}-mine-t`}>Tu precio</h4>
        <div class="cp-pr-row">
          <label class="cp-pr-fld">
            <span>Precio</span>
            <input
              id={`${id}-v`}
              class="input"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="Sin decidir"
              value={draft}
              onInput={(event) => {
                const text = event.currentTarget.value;
                setDraft(text);
                schedule({ v: cleanPrice(text), u: unitDraft });
              }}
            />
          </label>
          <label class="cp-pr-fld cp-pr-unit">
            <span>Unidad</span>
            <input
              id={`${id}-u`}
              class="input"
              type="text"
              maxLength={24}
              autoComplete="off"
              value={unitDraft}
              onInput={(event) => {
                const text = event.currentTarget.value;
                setUnitDraft(text);
                schedule({ u: text });
              }}
            />
          </label>
        </div>
        {price === null && props.ideaPrice && (
          <button
            type="button"
            class="chip"
            onClick={() => {
              choose(props.ideaPrice?.v ?? 0);
            }}
          >
            <Icon name="plus" size={14} /> Usar el de tu idea:{' '}
            {priceText(props.ideaPrice.v, props.ideaPrice.per ? `€/${props.ideaPrice.per}` : '€')}
          </button>
        )}
        <div class="cp-pr-verdict" aria-live="polite">
          {price === null ? (
            <p class="fine">Aún no has decidido tu precio. Usa las referencias de arriba y elige el tuyo.</p>
          ) : verdict?.tier ? (
            <>
              <p>
                <span class={`cp-tag cp-tag--${verdict.tier.c}`}>{verdict.tier.l}</span>{' '}
                {verdict.matches ? (
                  <span class="cp-tag cp-tag--ok">
                    <Icon name="check" size={12} /> Encaja con el consejo
                  </span>
                ) : (
                  <span class="cp-tag">Tu decisión</span>
                )}
              </p>
              <p class="fine">{verdict.tier.d}</p>
              {verdict.note && <p class="fine">{verdict.note}</p>}
            </>
          ) : (
            <p class="fine">
              Guardado: {priceText(price, unitDraft)}. Para ver dónde queda frente a tu competencia, apunta al
              menos 2 precios de competidores.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

const DISPUTE: Readonly<Record<Dispute, readonly [string, string]>> = {
  alto: ['Muy disputado', 'risk'],
  medio: ['Disputado', 'warn'],
  bajo: ['Con hueco', 'ok'],
};

interface AudienceProps {
  readonly model: string;
  readonly modelLabel: string;
  readonly rivals: readonly MapRival[];
  /** Tu público guardado (`idea.audience`). */
  readonly audience: string;
  /** El público que detectamos en tu idea, si había. */
  readonly detected: string;
  /** El tramo de tu precio, para ver si encaja con cada público. */
  readonly tier: TierId | null;
  readonly onSave: (text: string, done: string) => void;
}

function PersonaCard({
  item,
  axes,
  chosen,
  recommended,
  tier,
  onChoose,
}: {
  readonly item: AudienceCompetition;
  readonly axes: { readonly a: string; readonly b: string };
  readonly chosen: boolean;
  readonly recommended: boolean;
  readonly tier: TierId | null;
  readonly onChoose: () => void;
}) {
  const p = item.persona;
  const [label, tone] = DISPUTE[item.dispute];
  const fit = priceFit(item.sensitivity, tier);
  return (
    <li class={`cp-au${chosen ? ' is-on' : ''}`}>
      <div class="cp-au-h">
        <div>
          <h5>{p.n}</h5>
          {p.ti && <p class="muted">{p.ti}</p>}
        </div>
        <span class={`cp-tag cp-tag--${tone}`}>{label}</span>
      </div>
      <p class="fine">
        {p.age && <>Edad {p.age} · </>}
        {p.tk && <>Gasto típico {p.tk} · </>}
        {axes.a} {p.a}/5 · {axes.b} {p.b}/5
      </p>
      <p class="fine">
        <b>Quién se lo disputa:</b>{' '}
        {item.rivals.length ? item.rivals.join(', ') : 'casi nadie en su zona de precio'}
      </p>
      {fit && (
        <p class={`fine cp-au-fit cp-au-fit--${fit.lv}`}>
          <Icon name={fit.lv === 'ok' ? 'check' : 'alert'} size={14} /> {fit.t}
        </p>
      )}
      {recommended && (
        <p>
          <span class="cp-tag cp-tag--acc">
            <Icon name="bulb" size={12} /> Te lo aconsejamos: el menos disputado
          </span>
        </p>
      )}
      <details class="cp-au-more">
        <summary>Cómo es y dónde encontrarlo</summary>
        {p.hab.length > 0 && (
          <>
            <p class="cp-sub-t">Cómo compra</p>
            <ul>
              {p.hab.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          </>
        )}
        {p.obj.length > 0 && (
          <>
            <p class="cp-sub-t">Lo que le frena</p>
            <ul>
              {p.obj.map((o) => (
                <li key={o}>{o}</li>
              ))}
            </ul>
          </>
        )}
        {p.ch.length > 0 && (
          <>
            <p class="cp-sub-t">Dónde encontrarlo</p>
            <ul>
              {p.ch.map((c) => (
                <li key={c.n}>
                  <b>{c.n}:</b> {c.w}
                </li>
              ))}
            </ul>
          </>
        )}
        {p.q.length > 0 && (
          <>
            <p class="cp-sub-t">Pregúntale antes de lanzar</p>
            <ul>
              {p.q.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ul>
          </>
        )}
      </details>
      <button
        type="button"
        class={`btn btn--small${chosen ? '' : ' btn--ghost'}`}
        aria-pressed={chosen ? 'true' : 'false'}
        onClick={onChoose}
      >
        {chosen ? (
          <>
            <Icon name="check" size={16} /> Es tu público
          </>
        ) : (
          'Elegir este público'
        )}
      </button>
    </li>
  );
}

export function AudienceTool(props: AudienceProps) {
  const id = useId();
  const list = audienceCompetition(props.model, props.rivals);
  const best = leastDisputed(list);
  const axes = personaAxes(props.model);
  const [draft, setDraft] = useState(props.audience);
  const timer = useRef(0);
  const lastSaved = useRef(props.audience);
  useEffect(() => {
    if (props.audience !== lastSaved.current) {
      lastSaved.current = props.audience;
      setDraft(props.audience);
    }
  }, [props.audience]);
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
    },
    [],
  );
  const set = (text: string, done: string) => {
    window.clearTimeout(timer.current);
    setDraft(text);
    lastSaved.current = text;
    props.onSave(text, done);
  };
  const current = draft.trim();
  return (
    <div class="cp-area cp-au-w">
      <p class="muted">
        Estos son los públicos típicos de {props.modelLabel.toLowerCase()} y cuánta competencia se los disputa
        ya. <b>El público lo eliges tú</b>: uno de estos o el que escribas.
      </p>

      <div class="cp-pr-sec" aria-labelledby={`${id}-mine-t`}>
        <h4 id={`${id}-mine-t`}>Tu público</h4>
        <label class="cp-au-lbl">
          <span class="fine">Escríbelo con tus palabras (a quién vendes, con qué problema)</span>
          <textarea
            id={`${id}-aud`}
            class="input cp-au-in"
            rows={2}
            maxLength={AUDIENCE_MAX}
            placeholder="Aún sin decidir"
            value={draft}
            onInput={(event) => {
              const text = event.currentTarget.value;
              setDraft(text);
              window.clearTimeout(timer.current);
              timer.current = window.setTimeout(() => {
                lastSaved.current = text;
                props.onSave(text, '');
              }, SAVE_DELAY_MS);
            }}
          />
        </label>
        {props.detected && props.detected !== current && (
          <button
            type="button"
            class="chip"
            onClick={() => {
              set(props.detected, 'Público guardado');
            }}
          >
            <Icon name="plus" size={14} /> Usar el que detectamos en tu idea: {props.detected}
          </button>
        )}
        <p class="fine">Se guarda en tu proyecto y lo usan también Genera y tu landing.</p>
      </div>

      {list.length > 0 ? (
        <div class="cp-pr-sec" aria-labelledby={`${id}-list-t`}>
          <h4 id={`${id}-list-t`}>Públicos posibles y su competencia</h4>
          <p class="fine">
            <span class="cp-tag cp-tag--warn">Estimado</span> Contamos cuántos tipos de competidor (y
            competidores de tu mapa) venden en la zona de precio que busca cada público.
          </p>
          <ul class="cp-au-list">
            {list.map((item) => {
              const text = personaAudience(item.persona);
              return (
                <PersonaCard
                  key={item.persona.n}
                  item={item}
                  axes={axes}
                  chosen={current === text}
                  recommended={best === item}
                  tier={props.tier}
                  onChoose={() => {
                    set(current === text ? '' : text, current === text ? '' : 'Público guardado');
                  }}
                />
              );
            })}
          </ul>
        </div>
      ) : (
        <p class="fine">Para este tipo de negocio no tenemos perfiles de público: escríbelo tú arriba.</p>
      )}
    </div>
  );
}
