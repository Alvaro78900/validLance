/**
 * Agentes, el centro de la barra: Astro en medio y los demás alrededor. Se tocan directamente. Astro y
 * Orión abren su pantalla; los que se están formando cuentan qué harán.
 */
import { useState } from 'preact/hooks';
import { places } from '../../app/navigation';
import orionUrl from '../../assets/movil/orion-mini.webp';
import { ASTRO, ORION } from '../../domain/project/places';
import { Film } from '../../ui/Film';
import { GoLink } from '../../ui/GoLink';
import { Sheet } from '../../ui/Sheet';
import { AstroScreen } from '../astro/AstroScreen';
import { ORBIT, STATE_LABEL, orbitAngle, type Agent } from './agents';
import { OrionScreen } from './OrionScreen';
import './agentes.css';

function OrbitNode({
  agent,
  index,
  onOpen,
}: {
  readonly agent: Agent;
  readonly index: number;
  readonly onOpen: () => void;
}) {
  const body = (
    <>
      {agent.state === 'forming' ? (
        <span class="orbit-dot" aria-hidden="true" />
      ) : (
        <img class="orbit-planet" src={orionUrl} width="216" height="144" alt="" />
      )}
      <span class="orbit-name">{agent.name}</span>
      <span class="orbit-state">{agent.state === 'forming' ? 'Formándose' : 'Inversión'}</span>
    </>
  );
  return (
    <li
      class={`orbit-node orbit-node--${agent.state} orbit-a${String(orbitAngle(index, ORBIT.length) + 90)}`}
    >
      {agent.state === 'forming' ? (
        <button type="button" class="orbit-hit" onClick={onOpen}>
          {body}
        </button>
      ) : (
        <GoLink class="orbit-hit" to={ORION}>
          {body}
        </GoLink>
      )}
    </li>
  );
}

function Constellation() {
  const [open, setOpen] = useState<Agent | null>(null);
  return (
    <div class="agents-tab">
      <header class="agents-head">
        <h2 class="section-title">Tus agentes</h2>
        <p class="muted">Toca uno para hablar con él.</p>
      </header>
      <div class="constellation">
        <span class="ring" aria-hidden="true" />
        <GoLink class="astro-core" to={ASTRO}>
          <span class="astro-body">
            <Film name="astro" />
          </span>
          <span class="astro-name">Astro</span>
          <span class="astro-role">Tu mentor</span>
        </GoLink>
        <ul class="orbit" aria-label="Alrededor de Astro">
          {ORBIT.map((agent, index) => (
            <OrbitNode
              key={agent.id}
              agent={agent}
              index={index}
              onOpen={() => {
                setOpen(agent);
              }}
            />
          ))}
        </ul>
      </div>
      <GoLink class="btn btn--primary btn--wide agents-main" to={ASTRO}>
        Hablar con Astro
      </GoLink>
      <Sheet
        open={open !== null}
        title={open?.name ?? ''}
        onClose={() => {
          setOpen(null);
        }}
      >
        {open && (
          <>
            <p>
              <span class={`badge badge--${open.state}`}>{STATE_LABEL[open.state]}</span>
            </p>
            <p>
              <b>{open.role}.</b> {open.description}
            </p>
            <p class="muted">Todavía no puedes hablar con este agente. Mientras tanto, pregúntale a Astro.</p>
          </>
        )}
      </Sheet>
    </div>
  );
}

export function AgentesSection() {
  const sub = places.value.agentes;
  if (sub === 'astro') return <AstroScreen />;
  if (sub === 'orion') return <OrionScreen />;
  return <Constellation />;
}
