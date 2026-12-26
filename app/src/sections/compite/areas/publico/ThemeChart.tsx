/** Las quejas que más se repiten entre tus rivales, en barras. */
import type { MyRival } from '../../../../domain/compite/myRivals';
import { hasComplaint, themeCounts } from '../../../../domain/compite/themes';

export function ThemeChart({ rivals }: { readonly rivals: readonly MyRival[] }) {
  const counts = themeCounts(rivals);
  const complaining = rivals.filter(hasComplaint).length;
  if (!counts.length)
    return (
      <p class="cs-missing">
        Sin dato: marca abajo de qué se quejan sus clientes y verás aquí lo que más se repite.
      </p>
    );
  return (
    <figure class="pu-themes">
      <figcaption>
        <b>Lo que más se repite</b> <span class="cs-tag">Estimación</span>
      </figcaption>
      <ul>
        {counts.map((t) => (
          <li key={t.id}>
            <span>{t.label}</span>
            <b>
              {t.count} de {complaining}
            </b>
            <span class="pu-meter" aria-hidden="true">
              <i style={{ width: `${String(Math.round((t.count / complaining) * 100))}%` }} />
            </span>
          </li>
        ))}
      </ul>
      <p class="fine">Cuenta los rivales con cada queja: lo que marcas y las palabras de tus notas.</p>
    </figure>
  );
}
