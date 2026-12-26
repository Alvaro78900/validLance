/**
 * Tus rivales y tu precio en una línea: cada uno es un punto con sus iniciales y tú, un rombo. Debajo,
 * la misma información escrita.
 */
import { initialsMap, money, lanes, type PricePoint } from '../../../../domain/compite/precio';
import type { PriceBand } from '../../../../domain/compite/pricing';

const ROW = 34;

export function PriceLine({
  points,
  price,
  trying,
  band,
  unit,
  max,
}: {
  readonly points: readonly PricePoint[];
  /** Tu precio (el que estás probando o el guardado). */
  readonly price: number | null;
  readonly trying: boolean;
  readonly band: PriceBand | null;
  readonly unit: string;
  readonly max: number;
}) {
  const at = (value: number) => `${String(Math.min(100, Math.max(0, (value / max) * 100)))}%`;
  const names = initialsMap(points);
  const rows = lanes(
    points.map((p) => p.price / max),
    0.1,
  );
  const height = (Math.max(0, ...rows) + 1) * ROW;
  const mine = price !== null && price > 0 ? price : null;
  if (!points.length && mine === null && !band) {
    return <p class="cs-missing">Sin dato: apunta lo que cobran tus rivales en «Qué incluyen».</p>;
  }
  return (
    <figure class="pl">
      <figcaption class="sr-only">
        Tus rivales y tu precio en una línea de 0 a {money(max, unit)}. La lista de abajo dice lo mismo.
      </figcaption>
      <div class="pl-plot" aria-hidden="true" style={{ height: `${String(height + 52)}px` }}>
        <div class="pl-inner">
          {band && (
            <span
              class="pl-band"
              style={{ left: at(band.lo), width: `${String(((band.hi - band.lo) / max) * 100)}%` }}
            />
          )}
          {points.map((p, i) => (
            <span
              key={p.id}
              class="pl-dot"
              style={{ left: at(p.price), bottom: `${String(36 + (rows[i] ?? 0) * ROW)}px` }}
            >
              {p.ref ? '€' : names.get(p.id)}
            </span>
          ))}
          <span class="pl-axis" />
          {mine !== null && (
            <span class="pl-me" style={{ left: at(mine) }}>
              <i />
              <b>Tú</b>
            </span>
          )}
        </div>
        <span class="pl-min">0</span>
        <span class="pl-max">{money(max, unit)}</span>
      </div>
      {points.length === 0 && mine === null ? (
        <p class="cs-missing">Aún no tienes precios de tus rivales: apúntalos en «Qué incluyen».</p>
      ) : (
        <ul class="pl-legend">
          {mine !== null && (
            <li class="pl-legend-me">
              <span class="pl-key pl-key--me" aria-hidden="true">
                ◆
              </span>
              <span>
                {trying ? 'Tú (probando)' : 'Tú'}: <b>{money(mine, unit)}</b>
              </span>
            </li>
          )}
          {points.map((p) => (
            <li key={p.id}>
              <span class="pl-key" aria-hidden="true">
                {p.ref ? '€' : names.get(p.id)}
              </span>
              <span>
                {p.name}: <b>{p.price === 0 ? 'Gratis' : money(p.price, unit)}</b>
              </span>
            </li>
          ))}
        </ul>
      )}
      {band && (
        <p class="fine">
          Sombreado: lo habitual en tu sector ({money(band.lo, unit)} – {money(band.hi, unit)}).{' '}
          <span class="cs-tag">{band.t === 'p' ? 'Publicado' : 'Estimación'}</span> Detalle en «Del mercado».
        </p>
      )}
    </figure>
  );
}
