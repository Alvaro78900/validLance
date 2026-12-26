/**
 * Los 9 apartados como tarjetas: nombre, la pregunta que responde, su estado y su conclusión en una
 * línea (solo si está listo; si no, lo que falta). La «Ruta esencial» lleva al siguiente sin terminar.
 */
import { useEffect } from 'preact/hooks';
import type { PanelObject } from '../../../classic/panel';
import {
  nextEssential,
  readyCount,
  SECTIONS,
  sectionNumber,
  sectionStatus,
} from '../../../domain/compite/sections';
import { goTo, takeLastSection } from './nav';
import { StateBadge } from './parts';

export function AreaCards({ panel }: { readonly panel: PanelObject | null }) {
  const statuses = SECTIONS.map((s) => ({ def: s, status: sectionStatus(s.id, panel) }));
  const next = nextEssential(panel);
  // Al volver de un apartado, el foco va a su tarjeta.
  useEffect(() => {
    const last = takeLastSection();
    if (last) document.getElementById(`cs-tile-${last}`)?.focus();
  }, []);
  return (
    <section class="cs-home" aria-labelledby="cs-home-t">
      <h3 id="cs-home-t" class="sr-only">
        Los 9 apartados
      </h3>
      <div class="cs-ready">
        <p>
          {readyCount(panel)} de {SECTIONS.length} apartados listos
        </p>
        <div class="cs-meter" aria-hidden="true">
          {statuses.map(({ def, status }) => (
            <i key={def.id} class={status.state === 'pending' ? '' : `is-${status.state}`} />
          ))}
        </div>
        {next ? (
          <button
            type="button"
            class="btn btn--primary cs-route"
            onClick={() => {
              goTo(next.id);
            }}
          >
            Ruta esencial: sigue por {next.name}
          </button>
        ) : (
          <p class="fine">Tienes los 4 esenciales. Los avanzados afinan la decisión.</p>
        )}
      </div>
      <ul class="cs-cards">
        {statuses.map(({ def, status }) => (
          <li key={def.id}>
            <button
              type="button"
              id={`cs-tile-${def.id}`}
              class={`cs-tile cs-tile--${def.essential ? 'essential' : 'advanced'} cs-tile--${def.id}`}
              onClick={() => {
                goTo(def.id);
              }}
            >
              <span class="cs-tile-n" aria-hidden="true">
                {sectionNumber(def.id)}
              </span>
              <span class="cs-tile-top">
                <b>{def.name}</b> <StateBadge state={status.state} />
              </span>
              <span class="cs-tile-q">{def.question}</span>
              <span class="cs-tile-line">{status.state === 'done' ? status.conclusion : status.note}</span>
              <span class="cs-tile-tag">{def.essential ? 'Esencial' : 'Avanzado'}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
