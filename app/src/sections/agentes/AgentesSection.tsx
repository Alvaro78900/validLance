/**
 * Agentes: Astro en el centro y los demás alrededor.
 * Se carga aparte (solo cuando abres la pestaña) y el dibujo es CSS estático: no gasta batería en reposo.
 */
import { classicUrl } from '../../app/router';
import { Icon } from '../../ui/Icon';
import { ASTRO, ORBIT, STATE_LABEL, orbitAngle, type Agent } from './agents';
import './agentes.css';

function OrbitNode({ agent, index }: { readonly agent: Agent; readonly index: number }) {
  return (
    <li
      class={`orbit-node orbit-node--${agent.state} orbit-a${String(orbitAngle(index, ORBIT.length) + 90)}`}
    >
      <span class="orbit-dot" aria-hidden="true" />
      <span class="orbit-name">{agent.name}</span>
    </li>
  );
}

function AgentRow({ agent }: { readonly agent: Agent }) {
  const body = (
    <>
      <span class={`agent-avatar agent-avatar--${agent.state}`} aria-hidden="true">
        {agent.name.slice(0, 1)}
      </span>
      <span class="row-text">
        <span class="row-title">
          {agent.name} <span class={`badge badge--${agent.state}`}>{STATE_LABEL[agent.state]}</span>
        </span>
        <span class="row-desc">{agent.role}</span>
        <span class="row-desc">{agent.description}</span>
      </span>
    </>
  );
  if (agent.state === 'forming') return <li class="row-static">{body}</li>;
  return (
    <li>
      <a class="row-link" href={classicUrl(agent.classicSection)}>
        {body}
        <span class="row-end">
          <Icon name="external" size={18} />
          <span class="sr-only">(se abre en la versión clásica)</span>
        </span>
      </a>
    </li>
  );
}

export function AgentesSection() {
  return (
    <div class="section-inner">
      <header class="section-head">
        <h2 class="section-title">Tu constelación de agentes</h2>
        <p class="muted">
          Astro te guía desde el centro. A su alrededor, un agente por modelo de negocio; los que aún brillan
          como estrellas se están formando.
        </p>
      </header>
      <div class="constellation" aria-hidden="true">
        <span class="ring ring--1" />
        <span class="ring ring--2" />
        <div class="astro-core">
          <span class="astro-glow" />
          <span class="astro-name">Astro</span>
        </div>
        <ul class="orbit">
          {ORBIT.map((agent, index) => (
            <OrbitNode key={agent.id} agent={agent} index={index} />
          ))}
        </ul>
      </div>
      <ul class="rows" aria-label="Agentes">
        <AgentRow agent={ASTRO} />
        {ORBIT.map((agent) => (
          <AgentRow key={agent.id} agent={agent} />
        ))}
      </ul>
      <p class="note">
        Orión es solo educativo: nunca te dice qué comprar, vender o mantener, no da precios objetivo y
        siempre te muestra el riesgo.
      </p>
    </div>
  );
}
