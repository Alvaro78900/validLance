/**
 * Tu precio: pruébalo arrastrando y mira al momento dónde quedas, cuánto ganas y cuántas ventas
 * necesitas. Solo se guarda cuando tocas «Quedarme con…»: el precio lo decides tú.
 */
import { useState } from 'preact/hooks';
import type { PanelObject } from '../../../../classic/panel';
import { priceFromCost, whyOf } from '../../../../domain/compite/decide';
import { cleanPrice, priceDecision } from '../../../../domain/compite/decisions';
import {
  axisMax,
  breakEven,
  cleanAmount,
  marginOf,
  money,
  monthResult,
  positionText,
  precioData,
  pricePoints,
  stepFor,
} from '../../../../domain/compite/precio';
import type { IdeaPrice } from '../../../../domain/compite/brief';
import type { PriceSheet } from '../../../../domain/compite/space';
import { saveNumbers, savePrice } from '../../../../state/compite';
import { Field } from '../../Field';
import { MethodHelp } from '../shared';
import { Why } from '../Why';
import { PriceLine } from './PriceLine';

/** Márgenes para probar con un toque cuando sabes lo que te cuesta. */
const MARGINS = [30, 60] as const;

const written = (value: number | null): string => (value === null ? '' : String(value).replace('.', ','));

/** La parte del precio que se va en costes y la que ganas. */
function Split({
  price,
  cost,
  unit,
}: {
  readonly price: number;
  readonly cost: number;
  readonly unit: string;
}) {
  const profit = price - cost;
  const spent = Math.min(100, Math.round((cost / price) * 100));
  return (
    <div class="pr-split">
      <div class="pr-split-bar" aria-hidden="true">
        <i class="pr-split-cost" style={{ width: `${String(spent)}%` }} />
        {profit > 0 && <i class="pr-split-gain" style={{ width: `${String(100 - spent)}%` }} />}
      </div>
      <p>
        <span class="pr-key pr-key--cost" aria-hidden="true" /> Te cuesta {money(cost, unit)}
        <span class="pr-gap" />
        <span class="pr-key pr-key--gain" aria-hidden="true" />{' '}
        {profit >= 0 ? `Ganas ${money(profit, unit)}` : `Pierdes ${money(-profit, unit)}`}
      </p>
    </div>
  );
}

export function PriceTry({
  panel,
  sheet,
  idea,
}: {
  readonly panel: PanelObject | null;
  readonly sheet: PriceSheet | null;
  /** El precio que escribiste en tu idea, si había. */
  readonly idea: IdeaPrice | null;
}) {
  const decision = priceDecision(panel);
  const data = precioData(panel);
  const points = pricePoints(panel);
  const unit = decision.u || sheet?.unit || '€';
  const band = sheet?.band ?? null;
  const why = whyOf(panel, 'price');
  const [trial, setTrial] = useState<number | null>(null);
  const [text, setText] = useState('');
  // Lo escrito a mano puede alargar el eje; la barra no, para que no crezca mientras la arrastras.
  const [typed, setTyped] = useState(0);
  const price = trial ?? decision.v;
  const max = axisMax([...points.map((p) => p.price), decision.v ?? 0, band?.hi ?? 0, typed]);
  const margin = price === null ? null : marginOf(price, data.cost);
  const needed = price === null ? null : breakEven(price, data.cost, data.fixed);
  const month = price === null ? null : monthResult(price, data.cost, data.fixed, data.sales);
  const saved = price !== null && price === decision.v;

  const picks = [
    ...(idea ? [{ label: 'El de tu idea', value: idea.v }] : []),
    ...(sheet?.options.flatMap((o) => (o.start === null ? [] : [{ label: o.title, value: o.start }])) ?? []),
    ...MARGINS.flatMap((m) => {
      const value = data.cost === null ? null : priceFromCost(String(data.cost), String(m));
      return value === null ? [] : [{ label: `Con ${String(m)} % de margen`, value }];
    }),
  ];
  const pick = (value: number) => {
    setTrial(value);
    setTyped(value);
    setText(written(value));
  };

  return (
    <>
      <section class="cs-block" aria-labelledby="pr-mine-t">
        <h3 id="pr-mine-t">Tu precio frente a ellos</h3>
        <MethodHelp>
          Pone tu precio junto al de cada rival para que veas si sales caro o barato. No hay un precio
          correcto: depende de lo que das y de lo que te cuesta.
        </MethodHelp>
        <p class="dc-now" role="status">
          {decision.v === null ? (
            'Tu precio: sin decidir.'
          ) : (
            <>
              Tu precio: <b>{money(decision.v, unit)}</b>
              {why ? ` · ${why}` : ''}
            </>
          )}
        </p>
        <PriceLine points={points} price={price} trying={!saved} band={band} unit={unit} max={max} />

        <div class="pr-try" id="pr-try">
          <label class="pr-slider">
            <span>
              Prueba un precio <b aria-hidden="true">{price === null ? '—' : money(price, unit)}</b>
            </span>
            <input
              type="range"
              min={0}
              max={max}
              step={stepFor(max)}
              value={price ?? 0}
              aria-valuetext={price === null ? 'Sin precio' : money(price, unit)}
              onInput={(e) => {
                setTrial(Number(e.currentTarget.value));
                setText('');
              }}
            />
          </label>
          <label class="cp-mr-f">
            <span>O escríbelo ({unit})</span>
            <input
              class="text-input"
              inputMode="decimal"
              autoComplete="off"
              value={text}
              onInput={(e) => {
                const next = e.currentTarget.value;
                setText(next);
                const value = cleanPrice(next);
                setTrial(value);
                setTyped(value ?? 0);
              }}
            />
          </label>
          {picks.length > 0 && (
            <div class="ex-chips" role="group" aria-label="Precios para probar">
              {picks.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  class="ex-chip"
                  aria-pressed={price === p.value}
                  onClick={() => {
                    pick(p.value);
                  }}
                >
                  {p.label}: {money(p.value, unit)}
                </button>
              ))}
            </div>
          )}
          {picks.length > 0 && (
            <p class="fine">
              {(sheet?.options.some((o) => o.start !== null) ?? false) && (
                <>
                  Barato, mercado y premium salen de lo habitual en tu sector.{' '}
                  <span class="cs-tag">{band?.t === 'p' ? 'Publicado' : 'Estimación'}</span>{' '}
                </>
              )}
              {data.cost !== null && 'Con margen: ese tanto por ciento de cada venta es ganancia.'}
            </p>
          )}
        </div>

        <dl class="pr-stats">
          <div class="pr-stat pr-stat--wide">
            <dt>Frente a tus rivales</dt>
            <dd>
              {price && points.length ? (
                positionText(price, points)
              ) : (
                <>
                  Sin dato <small>{points.length ? 'prueba un precio' : 'faltan precios de rivales'}</small>
                </>
              )}
            </dd>
          </div>
          <div class={`pr-stat${margin && margin.profit <= 0 ? ' is-bad' : margin ? ' is-good' : ''}`}>
            <dt>Ganas por venta</dt>
            <dd>
              {margin ? (
                <>
                  {money(margin.profit, unit)} <small>{margin.pct} %</small>
                </>
              ) : (
                <>
                  Sin dato <small>escribe tu coste abajo</small>
                </>
              )}
            </dd>
          </div>
          <div class="pr-stat">
            <dt>Ventas al mes para cubrir gastos</dt>
            <dd>
              {needed !== null ? (
                needed
              ) : margin && margin.profit <= 0 ? (
                'No se cubren'
              ) : (
                <>
                  Sin dato <small>coste y gastos abajo</small>
                </>
              )}
            </dd>
          </div>
        </dl>

        <button
          type="button"
          class="btn btn--primary btn--wide"
          disabled={!price || saved}
          onClick={() => {
            if (!price) return;
            void savePrice({ v: price, u: unit });
            setTrial(null);
            setText('');
          }}
        >
          {saved
            ? 'Es tu precio'
            : price
              ? `Quedarme con ${money(price, unit)}`
              : 'Mueve la barra para probar'}
        </button>
        {decision.v !== null && (
          <button
            type="button"
            class="cs-link"
            onClick={() => {
              void savePrice({ v: null });
              setTrial(null);
              setText('');
            }}
          >
            Quitar mi precio
          </button>
        )}
      </section>

      <section class="cs-block" id="pr-cost" aria-labelledby="pr-num-t">
        <h3 id="pr-num-t">Tus números</h3>
        <MethodHelp>
          Margen es lo que te queda de cada venta tras pagar lo que cuesta. El punto de equilibrio son las
          ventas al mes que pagan tus gastos fijos (alquiler, herramientas, cuotas…).
        </MethodHelp>
        <Field
          label={`Te cuesta cada venta (${unit})`}
          decimal
          value={written(data.cost)}
          onSave={(v) => void saveNumbers({ cost: cleanAmount(v) })}
        />
        <div class="pr-two">
          <Field
            label="Gastos fijos al mes (€)"
            decimal
            value={written(data.fixed)}
            onSave={(v) => void saveNumbers({ fixed: cleanAmount(v) })}
          />
          <Field
            label="Ventas al mes que esperas"
            decimal
            value={written(data.sales)}
            onSave={(v) => void saveNumbers({ sales: cleanAmount(v) })}
          />
        </div>
        {price && data.cost !== null ? <Split price={price} cost={data.cost} unit={unit} /> : null}
        {month !== null && data.sales !== null && (
          <p class="pr-month">
            Con {data.sales} {data.sales === 1 ? 'venta' : 'ventas'} al mes{' '}
            {month >= 0 ? 'ganarías' : 'perderías'} <b>{money(Math.abs(month))}</b> al mes.{' '}
            <span class="cs-tag">Estimación</span>{' '}
            <small>(precio − coste) × ventas − gastos, sin impuestos.</small>
          </p>
        )}
      </section>

      <section class="cs-block" aria-labelledby="pr-why-t">
        <h3 id="pr-why-t">¿Por qué ese precio?</h3>
        <Why panel={panel} decision="price" />
      </section>
    </>
  );
}
