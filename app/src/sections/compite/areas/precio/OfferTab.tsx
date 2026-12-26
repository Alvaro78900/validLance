/** Cuánto y cómo cobra cada uno, sus promociones y lo que incluye, marcado punto por punto. */
import { useState } from 'preact/hooks';
import type { PanelObject } from '../../../../classic/panel';
import { isFree } from '../../../../domain/compite/competitors';
import { priceDecision } from '../../../../domain/compite/decisions';
import { ME } from '../../../../domain/compite/express';
import {
  billingSummary,
  featureInsights,
  initialsMap,
  MAX_FEATURES,
  money,
  precioData,
  type Has,
} from '../../../../domain/compite/precio';
import { BILLING, myRivals, priceFromText, type MyRival } from '../../../../domain/compite/myRivals';
import { addFeature, changeMyRival, cycleHas, removeFeature, saveMyPromo } from '../../../../state/compite';
import { Icon } from '../../../../ui/Icon';
import { Field } from '../../Field';
import { Choices } from '../Choices';
import { MethodHelp } from '../shared';

const IDEAS = ['Prueba gratis', 'Garantía', 'Soporte rápido', 'Sin permanencia'];
const CELL: Readonly<Record<Has | 'u', { readonly sign: string; readonly word: string }>> = {
  y: { sign: '✓', word: 'sí' },
  n: { sign: '✕', word: 'no' },
  u: { sign: '?', word: 'sin mirar' },
};

const priceWord = (r: MyRival, unit: string): string =>
  r.price !== null ? money(r.price, unit) : isFree(r) ? 'Gratis' : 'Precio: sin dato';

function RivalPrice({
  rival,
  unit,
  sign,
}: {
  readonly rival: MyRival;
  readonly unit: string;
  readonly sign: string;
}) {
  const billing = BILLING.find((b) => b.id === rival.billing);
  return (
    <details class="cs-card">
      <summary>
        <span class="cp-mr-av" aria-hidden="true">
          {sign}
        </span>
        <span class="cs-card-h">
          <b>{rival.name}</b>
          <small>
            {priceWord(rival, unit)} ·{' '}
            {billing && billing.id !== 'unknown' ? billing.label : 'cómo cobra: sin dato'}
            {rival.promo ? ` · ${rival.promo}` : ''}
          </small>
        </span>
        <Icon name="chevron" size={18} />
      </summary>
      <div class="cs-card-b">
        <Field
          label={`Lo que cobra (${unit}; 0 si es gratis)`}
          decimal
          value={rival.price === null ? (isFree(rival) ? '0' : '') : String(rival.price).replace('.', ',')}
          onSave={(v) => void changeMyRival(rival.id, priceFromText(v))}
        />
        <Choices
          legend="Cómo cobra"
          options={BILLING}
          value={rival.billing}
          onPick={(next) => void changeMyRival(rival.id, { billing: next })}
        />
        <Field
          label="Promoción que ofrece"
          placeholder="Ej.: primer mes gratis"
          value={rival.promo ?? ''}
          onSave={(promo) => void changeMyRival(rival.id, { promo })}
        />
        <p class="fine">Lo escribes tú. Lo que cambies aquí cambia en todos los apartados.</p>
      </div>
    </details>
  );
}

function Features({
  panel,
  rivals,
}: {
  readonly panel: PanelObject | null;
  readonly rivals: readonly MyRival[];
}) {
  const [name, setName] = useState('');
  const { features } = precioData(panel);
  const signs = initialsMap(rivals);
  const who = [{ id: ME, name: 'Tú' }, ...rivals];
  const { onlyYou, youMissing } = featureInsights(features, rivals);
  const ideas = IDEAS.filter((idea) => !features.some((f) => f.name.toLowerCase() === idea.toLowerCase()));
  const full = features.length >= MAX_FEATURES;
  return (
    <section class="cs-block" aria-labelledby="pr-feat-t">
      <h3 id="pr-feat-t">Qué incluye cada uno</h3>
      <MethodHelp>
        La tabla compara lo que das por tu precio con lo que dan ellos. Lo que solo tienes tú es tu argumento;
        lo que ellos dan y tú no, decide si te hace falta.
      </MethodHelp>
      {features.length > 0 && (
        <>
          <p class="cs-key">✓ lo incluye · ✕ no · ? sin mirar (toca para cambiar)</p>
          <div class="ft-wrap">
            <table class="ft">
              <thead>
                <tr>
                  <th scope="col">Tú</th>
                  {rivals.map((r) => (
                    <th key={r.id} scope="col">
                      <span aria-hidden="true">{signs.get(r.id)}</span>
                      <span class="sr-only">{r.name}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              {features.map((f) => (
                <tbody key={f.id}>
                  <tr>
                    <th scope="rowgroup" colSpan={who.length}>
                      <span>{f.name}</span>
                      <button
                        type="button"
                        class="ft-x"
                        aria-label={`Quitar ${f.name}`}
                        onClick={() => void removeFeature(f.id, f.name)}
                      >
                        <Icon name="close" size={14} />
                      </button>
                    </th>
                  </tr>
                  <tr>
                    {who.map((w) => {
                      const has = f.has[w.id] ?? 'u';
                      return (
                        <td key={w.id}>
                          <button
                            type="button"
                            class={`ft-cell ft-cell--${has}`}
                            aria-label={`${w.name}, ${f.name}: ${CELL[has].word}`}
                            onClick={() => void cycleHas(f.id, w.id)}
                          >
                            {CELL[has].sign}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                </tbody>
              ))}
            </table>
          </div>
          {rivals.length > 0 && (
            <p class="fine">{rivals.map((r) => `${signs.get(r.id) ?? ''} = ${r.name}`).join(' · ')}</p>
          )}
        </>
      )}
      {onlyYou.length > 0 && (
        <p class="pr-note pr-note--good">
          <b>✓ Solo tú:</b> {onlyYou.join(', ')}. Cuéntalo cuando vendas.
        </p>
      )}
      {youMissing.length > 0 && (
        <p class="pr-note pr-note--warn">
          <b>! Ellos lo tienen y tú no:</b> {youMissing.join(', ')}.
        </p>
      )}
      {full ? (
        <p class="fine">Ya tienes {MAX_FEATURES}: quita alguno para añadir otro.</p>
      ) : (
        <>
          <form
            class="cs-add"
            onSubmit={(e) => {
              e.preventDefault();
              if (name.trim()) void addFeature(name);
              setName('');
            }}
          >
            <label class="cp-mr-f">
              <span>Algo que se puede incluir</span>
              <input
                id="pr-new"
                class="text-input"
                maxLength={40}
                autoComplete="off"
                placeholder="Ej.: clase de prueba"
                value={name}
                onInput={(e) => {
                  setName(e.currentTarget.value);
                }}
              />
            </label>
            <button type="submit" class="btn btn--small">
              Añadir
            </button>
          </form>
          {ideas.length > 0 && (
            <div class="ex-chips" role="group" aria-label="Ideas para añadir">
              {ideas.map((idea) => (
                <button key={idea} type="button" class="ex-idea" onClick={() => void addFeature(idea)}>
                  + {idea}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}

export function OfferTab({ panel }: { readonly panel: PanelObject | null }) {
  const rivals = myRivals(panel);
  const unit = priceDecision(panel).u || '€';
  const summary = billingSummary(rivals);
  const signs = initialsMap(rivals);
  return (
    <>
      <section class="cs-block" id="pr-prices" aria-labelledby="pr-prices-t">
        <h3 id="pr-prices-t">Cuánto y cómo cobran</h3>
        <MethodHelp>
          El modelo de cobro es cómo se paga: una vez, cada mes, gratis con extras o por comisión. Una
          promoción sirve para que te prueben; si dura siempre, ya es tu precio.
        </MethodHelp>
        {summary && <p class="cs-note">{summary}</p>}
        {rivals.length === 0 ? (
          <p class="note">Apunta tus rivales en Competidores y saldrán aquí.</p>
        ) : (
          <ul class="cs-sheets">
            {rivals.map((r) => (
              <li key={r.id}>
                <RivalPrice rival={r} unit={unit} sign={signs.get(r.id) ?? ''} />
              </li>
            ))}
          </ul>
        )}
        <Field
          label="Tu promoción (si vas a tener)"
          placeholder="Ej.: primer mes a mitad de precio"
          value={precioData(panel).promo}
          onSave={(v) => void saveMyPromo(v)}
        />
      </section>
      <Features panel={panel} rivals={rivals} />
    </>
  );
}
