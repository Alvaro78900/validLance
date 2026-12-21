/**
 * Análisis de competencia en el resumen: nivel (alta, media o baja) y por qué, quién compite contigo,
 * qué alternativas usan tus clientes y cómo plantear tu servicio según ese nivel.
 */
import { useId } from 'preact/hooks';
import type { CompetitionAnalysis } from '../../domain/compite/competition';
import { NICHE_STAMP } from '../../domain/compite/niches';
import { Icon } from '../../ui/Icon';
import { ExternalLink } from './common';

/** «a, b y c». */
const listOf = (items: readonly string[]) =>
  items.length <= 1
    ? (items[0] ?? '')
    : `${items.slice(0, -1).join(', ')} y ${items[items.length - 1] ?? ''}`;

const TONE = { alta: 'risk', media: 'warn', baja: 'ok' } as const;

/** Barra con las tres zonas (baja, media, alta) y la marca de tu mercado. */
function LevelBar({ a }: { readonly a: CompetitionAnalysis }) {
  return (
    <div
      class="cp-lv"
      role="img"
      aria-label={`Presión competitiva: ${String(a.score)} sobre 100, ${a.label.toLowerCase()}`}
    >
      <div class="cp-lv-track">
        <i class="cp-lv-z cp-lv-z--baja" />
        <i class="cp-lv-z cp-lv-z--media" />
        <i class="cp-lv-z cp-lv-z--alta" />
        <span class="cp-lv-mark" style={{ left: `${String(a.score)}%` }} />
      </div>
      <div class="cp-lv-l" aria-hidden="true">
        <span>Baja</span>
        <span>Media</span>
        <span>Alta</span>
      </div>
    </div>
  );
}

function SourceBadge({ src }: { readonly src: 'real' | 'est' | 'tuyo' }) {
  if (src === 'real')
    return (
      <span class="cp-bd cp-bd--p">
        <Icon name="check" size={12} /> Real
      </span>
    );
  if (src === 'tuyo')
    return (
      <span class="cp-bd cp-bd--u">
        <Icon name="pen" size={12} /> Tuyo
      </span>
    );
  return (
    <span class="cp-bd cp-bd--e">
      <Icon name="compare" size={12} /> Estimado
    </span>
  );
}

export function CompetitionBlock({ analysis: a }: { readonly analysis: CompetitionAnalysis }) {
  const id = useId();
  const tone = TONE[a.level];
  return (
    <section class={`cp-comp cp-comp--${tone}`} aria-labelledby={`${id}-t`}>
      <div class="cp-comp-hd">
        <p class="eyebrow">Análisis de competencia</p>
        <h3 id={`${id}-t`} class="cp-comp-t">
          {a.label} <span class="muted">en {a.nicheLabel.toLowerCase()}</span>
        </h3>
        <span class={`cp-tag cp-tag--big cp-tag--${tone}`}>
          <Icon name={a.level === 'baja' ? 'check' : 'alert'} size={14} /> {a.score}/100
        </span>
      </div>
      <LevelBar a={a} />
      <p>{a.meaning}</p>
      {!a.verified && (
        <p class="cp-note">
          <Icon name="alert" size={18} />
          <span>
            <b>Aún no tenemos verificados los competidores de tu nicho.</b> Este nivel usa los datos del
            sector ({a.nicheLabel.toLowerCase()}). Busca los reales en «Competidores reales», más abajo, y
            compáralos con esta lista.
          </span>
        </p>
      )}

      <details class="cp-why">
        <summary>Por qué la competencia es {a.level}</summary>
        <ul class="cp-fac">
          {a.factors.map((f) => (
            <li key={f.id}>
              <div class="cp-fac-h">
                <span>{f.label}</span>
                <b>{f.value}</b>
                <SourceBadge src={f.src} />
              </div>
              <span class="cp-fac-b" aria-hidden="true">
                <i style={{ width: `${String(Math.max(4, f.push))}%` }} />
              </span>
              <small class="fine">{f.why}</small>
            </li>
          ))}
        </ul>
        <p class="fine">
          Cada barra indica cuánto empuja ese motivo hacia una competencia alta. Las cifras «Estimado» vienen
          del perfil del sector de ValidLance, no de un estudio de tu mercado concreto.
        </p>
      </details>

      <div class="cp-comp-sec">
        <div class="cp-card-h">
          <h4>Quién compite contigo</h4>
          {a.verified ? (
            <span class="cp-tag cp-tag--ok">
              <Icon name="check" size={12} /> Verificados · {NICHE_STAMP}
            </span>
          ) : (
            <span class="cp-tag cp-tag--warn">Tipos de empresa del sector (estimado)</span>
          )}
        </div>
        <ul class="cp-rivals">
          {a.rivals.slice(0, 6).map((r) => (
            <li key={r.name} class="cp-rival">
              <div class="cp-rival-h">
                {r.url ? (
                  <ExternalLink href={r.url}>
                    <b>{r.name}</b>
                  </ExternalLink>
                ) : (
                  <b>{r.name}</b>
                )}
              </div>
              {r.what && <p>{r.what}</p>}
              <p class="fine">
                <b>Cómo cobra:</b> {r.model}
                {r.real && (r.price ? ` · ${r.price}` : ' · precio no publicado: míralo en su web')}
              </p>
              {r.weak && (
                <p class="fine">
                  <b>Flojea en:</b> {r.weak}. <b>Cómo ganarle:</b> {r.attack}.
                </p>
              )}
            </li>
          ))}
        </ul>
        <p class="fine">{a.structure}</p>
      </div>

      {a.alternatives.length > 0 && (
        <div class="cp-comp-sec">
          <h4>Otras opciones que ya usan tus clientes</h4>
          <ul class="cp-alts">
            {a.alternatives.map((alt) => (
              <li key={alt.name}>
                <span>
                  <b>{alt.name}</b>
                  <span class="muted"> · {alt.price}</span>
                </span>
                {alt.weak && <small class="fine">Flojea en {alt.weak}</small>}
              </li>
            ))}
          </ul>
          {a.gaps.length > 0 && (
            <p class="cp-gap">
              <Icon name="trend" size={16} />
              <span>
                <b>Lo que nadie hace bien:</b> {listOf(a.gaps)}. Ahí está tu oportunidad de diferenciarte.
              </span>
            </p>
          )}
          <p class="fine">Tipos de alternativa estimados para el sector, no empresas concretas.</p>
        </div>
      )}

      <div class="cp-comp-sec">
        <h4>Cómo plantear tu servicio con competencia {a.level}</h4>
        <ol class="cp-play">
          {a.playbook.map((step, i) => (
            <li key={step.title}>
              <span class="cp-n" aria-hidden="true">
                {i + 1}
              </span>
              <span>
                <b>{step.title}</b>
                <small>{step.text}</small>
              </span>
            </li>
          ))}
        </ol>
        <div class="cp-avoid">
          <b>
            <Icon name="close" size={14} /> Evita
          </b>
          <ul>
            {a.avoid.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
