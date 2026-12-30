/** La galaxia de un agente: él en el centro y, alrededor como planetas, lo que puedes tocar. */
import { toChildArray, type ComponentChildren } from 'preact';
import { useRef } from 'preact/hooks';
import { usesFilm } from '../state/visual';
import './galaxia.css';
import { Portrait, type AgentFace } from './Portrait';
import { useStageArea } from './useStageArea';

interface GalaxyStageProps {
  readonly who: AgentFace;
  readonly title: string;
  /** La galaxia ya dibujada, para cuando no se dibuja en directo. */
  readonly still: string;
  /** Cómo se llama la lista de planetas. */
  readonly list: string;
  readonly children: ComponentChildren;
}

export function GalaxyStage({ who, title, still, list, children }: GalaxyStageProps) {
  const stage = useRef<HTMLDivElement>(null);
  useStageArea(stage);
  return (
    <div ref={stage} class={`gx-stage gx-stage--${who}`}>
      {usesFilm() && <img class="gx-still" src={still} width="1080" height="1172" alt="" decoding="async" />}
      <h2 class="sr-only">{title}</h2>
      <div class="gx-system">
        <svg class="gx-orbits" viewBox="-100 -100 200 200" aria-hidden="true">
          <ellipse rx="96" ry="62" />
          <ellipse rx="70" ry="44" />
        </svg>
        <div class="gx-core" aria-hidden="true">
          <Portrait who={who} />
        </div>
        <ul class="gx-planets" aria-label={list}>
          {toChildArray(children).map((planet, i) => (
            <li key={i} class={`gx-planet gx-planet--${String(i + 1)}`}>
              {planet}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
