/**
 * Agentes, el centro de la barra: la constelación de siempre, con Astro en medio y Orión en su órbita, sobre una
 * ciudad de rascacielos de noche. Se tocan directamente. Los que aún no están diseñados no salen.
 */
import { useState } from 'preact/hooks';
import { places } from '../../app/navigation';
import cityUrl from '../../assets/movil/ciudad.webp';
import wideCityUrl from '../../assets/movil/ciudad-ancha.webp';
import { ASTRO, ORION } from '../../domain/project/places';
import { tier } from '../../state/visual';
import { Film } from '../../ui/Film';
import { GoLink } from '../../ui/GoLink';
import { Sky } from '../../ui/Sky';
import { AstroScreen } from '../astro/AstroScreen';
import { READY } from './agents';
import { OrionScreen } from './OrionScreen';
import './agentes.css';

/**
 * Las estrellas con estela: [distancia al centro, ángulo, estela en grados, tamaño, segundos por vuelta]. Con segundos
 * negativos giran al revés. Cada una es una pieza pequeña que el móvil solo tiene que girar.
 */
const COMETS: readonly (readonly [
  radius: number,
  angle: number,
  tail: number,
  size: number,
  turn: number,
])[] = [
  [22, 40, 34, 0.75, 90],
  [31, 165, 26, 0.9, 110],
  [27, 262, 30, 0.7, 100],
  [39, 12, 18, 0.95, -140],
  [35, 128, 24, 0.7, -120],
  [42, 236, 16, 0.85, -150],
  [47, 78, 14, 0.9, 190],
  [44.5, 192, 18, 0.7, 170],
  [47, 318, 13, 0.8, 190],
];
const STEPS = 9;

function Comet({ comet: [r, angle, tail, size, turn] }: { readonly comet: (typeof COMETS)[number] }) {
  // Se dibuja a la derecha del centro (ángulo 0), en un recorte justo a su medida, y el giro la lleva a su sitio.
  const back = turn > 0 ? -1 : 1;
  const at = (degrees: number): readonly [number, number] => {
    const a = (back * degrees * Math.PI) / 180;
    return [r * Math.cos(a), r * Math.sin(a)];
  };
  const glow = size * 2.6;
  const [endX, endY] = at(tail);
  const [x, y] = [endX - 1, Math.min(endY, 0) - glow];
  const [w, h] = [r + glow - x, Math.abs(endY) + glow * 2];
  const percent = (value: number): string => `${value.toFixed(3)}%`;
  return (
    <svg
      class={`comet${turn < 0 ? ' comet--back' : ''}`}
      viewBox={[x, y, w, h].map((v) => v.toFixed(3)).join(' ')}
      style={{
        left: percent(50 + x),
        top: percent(50 + y),
        width: percent(w),
        height: percent(h),
        transformOrigin: `${percent((-x / w) * 100)} ${percent((-y / h) * 100)}`,
        '--from': `${String(angle)}deg`,
        '--turn': `${String(Math.abs(turn))}s`,
      }}
    >
      {Array.from({ length: STEPS }, (_, k) => {
        const [a, b] = [at((tail * (k + 1)) / STEPS), at((tail * k) / STEPS)];
        return (
          <path
            key={k}
            class="comet-tail"
            d={`M${a.map((v) => v.toFixed(3)).join(' ')}L${b.map((v) => v.toFixed(3)).join(' ')}`}
            opacity={(0.6 * (1 - k / STEPS) ** 1.6).toFixed(2)}
          />
        );
      })}
      <circle class="comet-glow" cx={r} cy="0" r={glow} />
      <circle class="comet-star" cx={r} cy="0" r={size * 0.8} />
    </svg>
  );
}

function Constellation() {
  // En el móvil se mueve un retrato cada vez; en un ordenador, los dos.
  const [turn, setTurn] = useState<'astro' | 'orion'>('astro');
  const both = tier.value === 'completo';
  return (
    <div class="agents-tab">
      <div class="agents-night" aria-hidden="true">
        <Sky full />
        <picture>
          <source
            media="(min-width: 700px) and (orientation: landscape)"
            srcset={wideCityUrl}
            width="2560"
            height="1000"
          />
          <img class="agents-city" src={cityUrl} width="1290" height="1060" alt="" decoding="async" />
        </picture>
      </div>
      <header class="agents-head">
        <h2 class="section-title">Tus agentes</h2>
        <p class="muted">Toca uno para hablar con él.</p>
      </header>
      <div class="constellation">
        <span class="ring ring--near" aria-hidden="true" />
        <span class="ring ring--far" aria-hidden="true" />
        <div class="comets" aria-hidden="true">
          {COMETS.map((comet) => (
            <Comet key={comet[1]} comet={comet} />
          ))}
        </div>
        <span class="ray" aria-hidden="true" />
        <ul class="agents-list" aria-label="Tus agentes">
          {READY.map(({ id, name, role }) => (
            <li key={id}>
              <GoLink
                class={`agent agent--${id === 'astro' ? 'astro' : 'orion'}`}
                to={id === 'astro' ? ASTRO : ORION}
              >
                <span class="agent-face">
                  {both ? (
                    <Film name={id === 'astro' ? 'retrato-astro' : 'retrato-orion'} />
                  ) : id === 'astro' ? (
                    <Film
                      name="retrato-astro"
                      turn={turn === 'astro'}
                      onLap={() => {
                        setTurn('orion');
                      }}
                    />
                  ) : (
                    <Film
                      name="retrato-orion"
                      turn={turn === 'orion'}
                      onLap={() => {
                        setTurn('astro');
                      }}
                    />
                  )}
                </span>
                <span class="agent-label">
                  <span class="agent-name">{name}</span>
                  <span class="agent-role">{role}</span>
                </span>
              </GoLink>
            </li>
          ))}
        </ul>
      </div>
      <GoLink class="btn btn--primary btn--wide agents-main" to={ASTRO}>
        Hablar con Astro
      </GoLink>
    </div>
  );
}

export function AgentesSection() {
  const sub = places.value.agentes;
  if (sub === 'astro') return <AstroScreen />;
  if (sub === 'orion') return <OrionScreen />;
  return <Constellation />;
}
