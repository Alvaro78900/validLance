/**
 * El centro de control de Tu proyecto (el «hub» de la clásica): el saludo con lo que te recomienda
 * Astro y tus 6 apartados en orden, con su estado y su avance. Los apartados aún viven en la clásica.
 */
import { classicUrl, portedRoute } from '../../app/router';
import { SectionLink } from '../../ui/SectionLink';
import { hasIdea } from '../../classic/panel';
import { effectivePanel, recordAt } from '../../classic/state';
import { phraseOf } from '../../domain/compite/express';
import { areasLine, nextPlayLine, summaryLine } from '../../domain/project/competitionLine';
import { hubCards, hubSuggestion, type HubSuggestion } from '../../domain/project/hub';
import { firstName, readProfile } from '../../domain/route/profile';
import { classic } from '../../state/classic';
import { Icon } from '../../ui/Icon';

const SOURCE_LABEL: Readonly<Record<HubSuggestion['source'], string>> = {
  ruta: 'Siguiente paso de tu ruta',
  estado: 'Tu siguiente paso',
  idea: 'Astro te sugiere',
  modelo: 'Astro te sugiere',
};

const External = () => (
  <>
    <Icon name="external" size={14} />
    <span class="sr-only">(se abre en la versión clásica)</span>
  </>
);

/** Saludo y siguiente paso recomendado. */
export function HubHero() {
  const view = classic.value;
  const panel = view.panel;
  const profile = readProfile(panel);
  const name = profile.done ? firstName(profile.name) : '';
  const rec = hubSuggestion(panel, view.agentIdeaText);
  const full = effectivePanel(panel);
  const nothingYet = !recordAt(full, 'compite')['ran'] && !hasIdea(full) && rec.source !== 'idea';
  return (
    <section class="card card--hero hub-hero" aria-labelledby="hub-title">
      <div class="stack">
        <h2 id="hub-title" class="hero-title">
          {name ? `${name}, ¿por dónde seguimos?` : '¿Por dónde quieres empezar?'}
        </h2>
        <p class="muted">Todo para validar tu idea, en un solo sitio. Toca un apartado y empieza.</p>
      </div>
      <div class="hub-astro" role="region" aria-label="Sugerencia de Astro">
        <p class="eyebrow">{SOURCE_LABEL[rec.source]}</p>
        <p class="hub-astro-title">
          {rec.source === 'estado' || rec.source === 'ruta' ? rec.title : `Empieza por «${rec.title}»`}
        </p>
        <p class="muted">{rec.why}</p>
        {nothingYet && (
          <p class="fine">¿Ya tienes una idea en mente? Cuéntasela a Astro y ajusto la sugerencia.</p>
        )}
        <div class="hub-astro-actions">
          <SectionLink class="btn btn--primary" section={rec.to} iconSize={14}>
            <Icon name={rec.icon} size={18} /> Empezar
          </SectionLink>
          <a class="btn btn--ghost" href={classicUrl('hub')}>
            Hablar con Astro <External />
          </a>
        </div>
      </div>
    </section>
  );
}

/** «Tus apartados, en orden»: las 6 tarjetas. */
export function HubModules() {
  const view = classic.value;
  const cards = hubCards(view.panel);
  const recommended = hubSuggestion(view.panel, view.agentIdeaText).id;
  return (
    <section class="hub-modules" aria-labelledby="hub-modules-title">
      <div class="section-head">
        <h2 id="hub-modules-title" class="card-title">
          Tus apartados, en orden
        </h2>
        <p class="muted">Cada uno te dice qué haces y qué consigues. Empieza por el recomendado.</p>
      </div>
      <ul class="hub-grid">
        {cards.map((card) => {
          const isRec = card.id === recommended;
          return (
            <li key={card.id}>
              <SectionLink class={`hub-card${isRec ? ' is-rec' : ''}`} section={card.to} marker={false}>
                <span class="hub-card-top">
                  <span class="model-icon" aria-hidden="true">
                    <Icon name={card.icon} size={20} />
                  </span>
                  <span class="fine">{card.step ? `Paso ${String(card.step)}` : 'Siempre a mano'}</span>
                </span>
                <span class="hub-card-title">{card.title}</span>
                <span class="row-desc">{card.description}</span>
                {card.id === 'eco' && summaryLine(view.panel) && (
                  <span class="hub-card-get">
                    <b>{summaryLine(view.panel)}</b>
                  </span>
                )}
                {card.id === 'eco' && areasLine(view.panel) && (
                  <span class="row-desc">{areasLine(view.panel)}</span>
                )}
                {card.id === 'eco' && phraseOf(view.panel) && (
                  <span class="row-desc">{phraseOf(view.panel)}</span>
                )}
                {card.id === 'eco' && nextPlayLine(view.panel) && (
                  <span class="row-desc">{nextPlayLine(view.panel)}</span>
                )}
                <span class="hub-card-get">
                  <b>Consigues:</b> {card.get}
                </span>
                <span class="hub-bar" aria-hidden="true">
                  <i style={{ width: `${String(card.percent)}%` }} />
                </span>
                <span class="hub-card-foot">
                  <span
                    class={`badge${card.tone === 'ok' ? ' badge--active' : card.tone === 'acc' ? ' badge--early' : ''}`}
                  >
                    {card.status}
                  </span>
                  {isRec && <span class="badge badge--rec">Recomendado</span>}
                  <span class="hub-open">Abrir {!portedRoute(card.to) && <External />}</span>
                </span>
              </SectionLink>
            </li>
          );
        })}
      </ul>
      <p class="fine">
        Empiezas desde cero: solo verás lo que escribas tú. Las cifras de ValidLance son estimaciones, no
        datos reales de mercado ni asesoramiento legal o financiero.
      </p>
    </section>
  );
}
