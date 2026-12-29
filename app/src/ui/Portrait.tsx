/** El retrato de un agente, recortado en círculo y con su aro. Su tamaño lo pone la pantalla que lo usa. */
import { Film } from './Film';
import './portrait.css';

export type AgentFace = 'astro' | 'orion';

interface PortraitProps {
  readonly who: AgentFace;
  /** Con dos en la misma pantalla se turnan (ver `Film`). */
  readonly turn?: boolean;
  readonly onLap?: () => void;
}

export function Portrait({ who, ...turns }: PortraitProps) {
  return (
    <span class={`portrait portrait--${who}`}>
      <Film name={`retrato-${who}`} {...turns} />
    </span>
  );
}
