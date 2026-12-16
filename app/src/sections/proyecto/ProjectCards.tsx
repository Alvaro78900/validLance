/**
 * Tu idea (con lo que Astro ha entendido de ella) y tu modelo de negocio, con el botón para cambiarlo.
 */
import { useState } from 'preact/hooks';
import { pickableFrom } from '../../domain/idea/businessModel';
import type { IdeaReading } from '../../domain/idea/readIdea';
import { activeModel, modelBarLabel, modelInfo } from '../../domain/project/model';
import { readProjectIdea } from '../../domain/project/reading';
import { formatEuros } from '../../lib/format';
import { classic, project } from '../../state/classic';
import { chooseModel } from '../../state/project';
import { Icon, isIconName } from '../../ui/Icon';
import { ModelSheet } from './ModelSheet';

const BUDGET_SOURCE: Readonly<Record<string, string>> = {
  texto: 'lo dices en tu idea',
  perfil: 'de tu perfil',
  supuesto: 'supuesto, no lo dices',
  tuyo: 'ajustado por ti',
};

const SCOPES: Readonly<Record<string, string>> = {
  local: 'Local',
  nacional: 'Nacional',
  global: 'Internacional',
};

function Understood({ reading }: { readonly reading: IdeaReading }) {
  const scope =
    reading.scope.id === 'auto'
      ? 'Según el sector (no lo dices)'
      : `${SCOPES[reading.scope.id] ?? ''}${reading.scope.where ? `: ${reading.scope.where}` : ''}`;
  return (
    <div class="understood">
      <h3 class="card-title">Lo que he entendido</h3>
      <dl class="facts facts--two">
        <div>
          <dt>Sector</dt>
          <dd>
            {reading.sector.label}
            {reading.sector.confidence === 'baja' && <span class="fine"> (no lo tengo claro)</span>}
          </dd>
        </div>
        {reading.niche && (
          <div>
            <dt>Nicho</dt>
            <dd>{reading.niche.label}</dd>
          </div>
        )}
        {reading.audience && (
          <div>
            <dt>Para quién</dt>
            <dd>{reading.audience}</dd>
          </div>
        )}
        {reading.need && (
          <div>
            <dt>Qué resuelve</dt>
            <dd>{reading.need}</dd>
          </div>
        )}
        {reading.price && (
          <div>
            <dt>Precio</dt>
            <dd>
              {formatEuros(reading.price.v)}
              {reading.price.per ? ` / ${reading.price.per}` : ''}
            </dd>
          </div>
        )}
        <div>
          <dt>Presupuesto</dt>
          <dd>
            {formatEuros(reading.budget.v)}{' '}
            <span class="fine">({BUDGET_SOURCE[reading.budget.src] ?? ''})</span>
          </dd>
        </div>
        <div>
          <dt>Ámbito</dt>
          <dd>{scope}</dd>
        </div>
      </dl>
    </div>
  );
}

export function ProjectCard() {
  const p = project.value;
  if (p === null) return null;
  const reading = readProjectIdea(classic.value.panel);
  const audience = p.audience;
  return (
    <section class="card card--hero" aria-labelledby="proj-name">
      <p class="eyebrow">Tu idea, según el análisis de Astro</p>
      <h2 id="proj-name" class="hero-title" tabIndex={-1}>
        {p.name || 'Tu idea'}
      </h2>
      {p.pitch && <p class="pitch">{p.pitch}</p>}
      {(audience || p.ownerName) && (
        <dl class="facts">
          {audience && (
            <div>
              <dt>Para quién</dt>
              <dd>{audience}</dd>
            </div>
          )}
          {p.ownerName && (
            <div>
              <dt>Emprendedor/a</dt>
              <dd>{p.ownerName}</dd>
            </div>
          )}
        </dl>
      )}
      {reading && <Understood reading={reading} />}
    </section>
  );
}

export function ModelCard() {
  const [open, setOpen] = useState(false);
  const panel = classic.value.panel;
  const model = activeModel(panel);
  const info = model.key ? modelInfo(model.key) : null;
  const reading = readProjectIdea(panel);
  const suggested = reading ? pickableFrom(reading.model) : '';
  // Si entraste sin idea quedó «Otro»: si tu idea apunta a otro modelo, se ofrece con un toque.
  const offer = suggested && model.key === 'otro' && !model.custom ? modelInfo(suggested) : null;
  const icon = info?.icon ?? 'm-otro';
  return (
    <section class="card" aria-labelledby="model-title">
      <div class="model-row">
        <span class="model-icon">{isIconName(icon) && <Icon name={icon} />}</span>
        <span class="model-text">
          <span id="model-title" class="row-desc">
            Tu modelo de negocio
          </span>
          <span class="model-name">{model.key ? modelBarLabel(model) : 'Sin elegir'}</span>
        </span>
      </div>
      {info && <p class="muted">{info.description}</p>}
      {offer && (
        <p class="model-offer">
          Por lo que cuentas, tu idea parece <strong>{offer.bar}</strong>.{' '}
          <button type="button" class="text-link" onClick={() => void chooseModel({ id: offer.id })}>
            Usar este modelo
          </button>
        </p>
      )}
      <button
        type="button"
        class="btn"
        onClick={() => {
          setOpen(true);
        }}
      >
        {model.key ? 'Cambiar modelo' : 'Elegir modelo'}
      </button>
      <ModelSheet
        open={open}
        current={model}
        suggested={suggested}
        onClose={() => {
          setOpen(false);
        }}
      />
    </section>
  );
}
