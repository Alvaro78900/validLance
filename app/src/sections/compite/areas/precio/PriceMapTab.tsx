/**
 * El mapa de precio y nota: lo dibujas tú al apuntar la nota de las reseñas de cada rival. Nada viene
 * colocado. Debajo, la misma información escrita.
 */
import type { PanelObject } from '../../../../classic/panel';
import { lookupLinks } from '../../../../domain/compite/competitors';
import { priceDecision } from '../../../../domain/compite/decisions';
import {
  axisMax,
  initialsMap,
  money,
  precioData,
  priceMap,
  pricePoints,
  type MapPoint,
  type PriceMap,
} from '../../../../domain/compite/precio';
import { cleanRating, myRivals } from '../../../../domain/compite/myRivals';
import { changeMyRival, saveMyRating } from '../../../../state/compite';
import { ExternalLink } from '../../common';
import { Field } from '../../Field';
import { MethodHelp } from '../shared';

const star = (value: number): string => `★ ${String(value).replace('.', ',')}`;
const written = (value: number | undefined | null): string =>
  value === undefined || value === null ? '' : String(value).replace('.', ',');

/** Separa los puntos que caen casi en el mismo sitio. */
function shifts(points: readonly MapPoint[], max: number, low: number): readonly number[] {
  return points.map(
    (p, i) =>
      points
        .slice(0, i)
        .filter(
          (q) => Math.abs(q.price - p.price) / max < 0.08 && Math.abs(q.rating - p.rating) / (5 - low) < 0.08,
        ).length * 16,
  );
}

function Plot({
  map,
  unit,
  signs,
}: {
  readonly map: PriceMap;
  readonly unit: string;
  readonly signs: Map<string, string>;
}) {
  const max = axisMax(map.points.map((p) => p.price));
  const x = (price: number) => `${String((price / max) * 100)}%`;
  const y = (rating: number) => `${String(((rating - map.low) / (5 - map.low)) * 100)}%`;
  const moved = shifts(map.points, max, map.low);
  return (
    <figure class="qm">
      <figcaption class="sr-only">Mapa de precio y nota. La lista de abajo dice lo mismo.</figcaption>
      <div class="qm-plot" aria-hidden="true">
        <span class="qm-corner qm-corner--tl">Barato y bien valorado</span>
        <span class="qm-corner qm-corner--tr">Caro y bien valorado</span>
        <span class="qm-corner qm-corner--bl">Barato y flojo</span>
        <span class="qm-corner qm-corner--br">Caro y flojo</span>
        <div class="qm-inner">
          <span class="qm-v" style={{ left: x(map.midPrice) }} />
          <span class="qm-h" style={{ bottom: y(map.midRating) }} />
          {map.points.map((p, i) => (
            <span
              key={p.id}
              class={p.you ? 'qm-dot qm-dot--me' : 'qm-dot'}
              style={{ left: x(p.price), bottom: y(p.rating), marginLeft: `${String(moved[i] ?? 0)}px` }}
            >
              <b>{p.you ? 'Tú' : signs.get(p.id)}</b>
            </span>
          ))}
        </div>
      </div>
      <p class="qm-axis" aria-hidden="true">
        <span>↑ Nota (de {String(map.low).replace('.', ',')} a 5)</span>
        <span>Precio (0 – {money(max, unit)}) →</span>
      </p>
      <ul class="pl-legend">
        {map.points.map((p) => (
          <li key={p.id} class={p.you ? 'pl-legend-me' : undefined}>
            <span class={p.you ? 'pl-key pl-key--me' : 'pl-key'} aria-hidden="true">
              {p.you ? '◆' : signs.get(p.id)}
            </span>
            <span>
              {p.name}: <b>{p.price === 0 ? 'Gratis' : money(p.price, unit)}</b> · {star(p.rating)}
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

export function PriceMapTab({ panel }: { readonly panel: PanelObject | null }) {
  const rivals = myRivals(panel);
  const map = priceMap(panel);
  const unit = priceDecision(panel).u || '€';
  const signs = initialsMap(rivals);
  const priced = new Map(pricePoints(panel).map((p) => [p.id, p.price]));
  const plotted = map.points.filter((p) => !p.you).length;
  const data = precioData(panel);
  return (
    <section class="cs-block" aria-labelledby="pr-map-t">
      <h3 id="pr-map-t">Precio y nota de sus clientes</h3>
      <MethodHelp>
        Cada punto es un rival: más a la derecha, más caro; más arriba, mejor valorado. Una esquina vacía
        puede ser un hueco, o algo que no sale a cuenta: compruébalo.
      </MethodHelp>
      {plotted >= 2 ? (
        <Plot map={map} unit={unit} signs={signs} />
      ) : (
        <p class="cs-missing">
          Sin dato: pon la nota de 2 rivales con precio. La ves en Google Maps o en la tienda de apps.
        </p>
      )}
      {map.empty.length > 0 && (
        <p class="pr-note pr-note--good">
          <b>Nadie es «{map.empty.join('» ni «')}»:</b> posible hueco.
        </p>
      )}
      {priceDecision(panel).v === null && data.rating !== null && (
        <p class="fine">Elige tu precio en «Tu precio» para verte en el mapa.</p>
      )}
      <Field
        label="La nota que quieres ganar tú (1 a 5)"
        decimal
        value={written(data.rating)}
        onSave={(v) => void saveMyRating(v)}
      />
      <ul class="cs-sheets">
        {rivals.map((r) => {
          const reviews = lookupLinks(r.name).find((l) => l.label === 'Opiniones');
          const price = priced.get(r.id);
          return (
            <li key={r.id} class="qm-row">
              <p class="qm-row-h">
                <span class="cp-mr-av" aria-hidden="true">
                  {signs.get(r.id)}
                </span>
                <span class="cs-card-h">
                  <b>{r.name}</b>
                  <small>
                    {price === undefined ? 'Falta su precio' : price === 0 ? 'Gratis' : money(price, unit)}
                  </small>
                </span>
              </p>
              <Field
                label={`Nota de ${r.name} (1 a 5)`}
                decimal
                value={written(r.rating)}
                onSave={(v) => void changeMyRival(r.id, { rating: cleanRating(v) })}
              />
              {reviews && (
                <p class="cs-look">
                  <ExternalLink href={reviews.url}>Ver sus reseñas</ExternalLink>
                </p>
              )}
            </li>
          );
        })}
      </ul>
      <p class="fine">Las notas las apuntas tú (dato de sus reseñas). La tuya es un objetivo, no un dato.</p>
    </section>
  );
}
