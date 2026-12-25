/**
 * «Tu decisión»: eliges cómo sacar tu precio o tu público, lo fijas y apuntas por qué. Nada viene
 * puesto: las propuestas solo se guardan cuando las tocas.
 */
import { useState } from 'preact/hooks';
import type { PanelObject } from '../../../classic/panel';
import { REASONS, priceFromCost, whyOf, type Decision } from '../../../domain/compite/decide';
import { cleanPrice } from '../../../domain/compite/decisions';
import { formatNumber } from '../../../domain/compite/market';
import type { AudienceSheet, PriceSheet } from '../../../domain/compite/space';
import { saveAudience, savePrice, saveWhy } from '../../../state/compite';
import { Field } from '../Field';

const money = (v: number, unit: string): string => `${formatNumber(v, v % 1 ? 2 : 0)} ${unit}`;

function Method<T extends string>({
  legend,
  options,
  value,
  onPick,
}: {
  readonly legend: string;
  readonly options: readonly { readonly id: T; readonly label: string }[];
  readonly value: T | null;
  readonly onPick: (id: T) => void;
}) {
  return (
    <fieldset class="ex-set">
      <legend>{legend}</legend>
      <div class="ex-chips">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            class="ex-chip"
            aria-pressed={value === o.id}
            onClick={() => {
              onPick(o.id);
            }}
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function Why({ panel, decision }: { readonly panel: PanelObject | null; readonly decision: Decision }) {
  const why = whyOf(panel, decision);
  return (
    <>
      <div class="ex-chips" role="group" aria-label="Razones para elegir">
        {REASONS[decision].map((r) => (
          <button
            key={r}
            type="button"
            class="ex-idea"
            aria-pressed={why === r}
            onClick={() => void saveWhy(decision, r)}
          >
            {r}
          </button>
        ))}
      </div>
      <Field label="¿Por qué?" value={why} multiline onSave={(v) => void saveWhy(decision, v)} />
    </>
  );
}

export function PriceDecide({
  panel,
  sheet,
}: {
  readonly panel: PanelObject | null;
  readonly sheet: PriceSheet;
}) {
  const [method, setMethod] = useState<'market' | 'cost' | 'own' | null>(null);
  const [cost, setCost] = useState('');
  const [margin, setMargin] = useState('');
  const { unit, yours } = sheet;
  const priced = sheet.options.filter((o) => o.start !== null);
  const fromCost = priceFromCost(cost, margin);
  const use = (v: number) => void savePrice({ v, u: unit });
  const why = whyOf(panel, 'price');
  return (
    <div class="dc">
      <p class="dc-now" role="status">
        {yours === null ? (
          'Tu precio: sin decidir.'
        ) : (
          <>
            Tu precio: <b>{money(yours, unit)}</b>
            {why ? ` · ${why}` : ''}
          </>
        )}
      </p>
      <Method
        legend="¿Cómo quieres sacarlo?"
        options={[
          { id: 'market', label: 'Según la competencia' },
          { id: 'cost', label: 'Según mis costes' },
          { id: 'own', label: 'Lo pongo yo' },
        ]}
        value={method}
        onPick={setMethod}
      />
      {method === 'market' &&
        (priced.length ? (
          <div class="ex-chips" role="group" aria-label="Posiciones de precio">
            {priced.map((o) => (
              <button
                key={o.id}
                type="button"
                class="ex-idea"
                aria-pressed={yours !== null && yours === o.start}
                onClick={() => {
                  if (o.start !== null) use(o.start);
                }}
              >
                <b>
                  {o.title}: {money(o.start ?? 0, unit)}
                </b>
                <br />
                <small>
                  {o.recommended ? 'Te la aconsejo. ' : ''}
                  {o.when}
                </small>
              </button>
            ))}
          </div>
        ) : (
          <p class="ex-help">No tengo precios fiables. Apunta los de 2 competidores y saldrán aquí.</p>
        ))}
      {method === 'cost' && (
        <>
          <div class="dc-two">
            <label class="cp-mr-f">
              <span>Te cuesta cada venta ({unit})</span>
              <input
                class="text-input"
                inputMode="decimal"
                autoComplete="off"
                value={cost}
                onInput={(e) => {
                  setCost(e.currentTarget.value);
                }}
              />
            </label>
            <label class="cp-mr-f">
              <span>Margen que quieres (%)</span>
              <input
                class="text-input"
                inputMode="decimal"
                autoComplete="off"
                value={margin}
                onInput={(e) => {
                  setMargin(e.currentTarget.value);
                }}
              />
            </label>
          </div>
          {fromCost === null ? (
            <p class="ex-help">Escribe el coste y un margen de 0 a 90. Sin impuestos.</p>
          ) : (
            <button
              type="button"
              class="btn btn--primary btn--small"
              onClick={() => {
                use(fromCost);
              }}
            >
              Usar {money(fromCost, unit)}
            </button>
          )}
        </>
      )}
      {(method === 'own' || yours !== null) && (
        <Field
          label={`Tu precio (${unit})`}
          value={yours === null ? '' : String(yours).replace('.', ',')}
          decimal
          onSave={(v) => {
            if (!v.trim()) void savePrice({ v: null });
            else if (cleanPrice(v) !== null) void savePrice({ v: cleanPrice(v), u: unit });
          }}
        />
      )}
      <Why panel={panel} decision="price" />
    </div>
  );
}

export function AudienceDecide({
  panel,
  sheet,
}: {
  readonly panel: PanelObject | null;
  readonly sheet: AudienceSheet;
}) {
  const [method, setMethod] = useState<'profile' | 'own' | null>(null);
  const why = whyOf(panel, 'audience');
  return (
    <div class="dc">
      <p class="dc-now" role="status">
        {sheet.yours ? (
          <>
            Tu público: <b>{sheet.yours}</b>
            {why ? ` · ${why}` : ''}
          </>
        ) : (
          'Tu público: sin decidir.'
        )}
      </p>
      <Method
        legend="¿Cómo quieres definirlo?"
        options={[
          { id: 'profile', label: 'Elegir un perfil' },
          { id: 'own', label: 'Lo escribo yo' },
        ]}
        value={method}
        onPick={setMethod}
      />
      {method === 'profile' && (
        <div class="ex-chips" role="group" aria-label="Perfiles (estimados)">
          {sheet.profiles.map((p) => (
            <button
              key={p.persona.n}
              type="button"
              class="ex-idea"
              aria-pressed={sheet.yours === p.persona.n}
              onClick={() => void saveAudience(p.persona.n)}
            >
              <b>{p.persona.n}</b>
              <br />
              <small>
                {p.rivals.length ? `Se lo disputan ${String(p.rivals.length)}` : 'Casi nadie se lo disputa'}
              </small>
            </button>
          ))}
        </div>
      )}
      {(method === 'own' || sheet.yours !== '') && (
        <Field label="Tu público" value={sheet.yours} onSave={(v) => void saveAudience(v)} />
      )}
      <Why panel={panel} decision="audience" />
    </div>
  );
}
