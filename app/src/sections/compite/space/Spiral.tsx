/**
 * La espiral sin WebGL (o mientras carga): brazos discontinuos y nodos que giran. Y las balizas, que
 * se encienden solo al analizar. Todo es decorativo: lo que pasa se lee en el texto de estado.
 */
import { BEACONS, armPath, armPoint } from './spiral';

const ARMS = [0, Math.PI];
const NODES = [0.55, 0.78, 0.96];

export function Spiral() {
  return (
    <svg class="sp-spiral" viewBox="-180 -125 360 250" aria-hidden="true" focusable="false">
      <g transform="scale(1 0.69)">
        <g class="sp-turn">
          <g class="sp-spin">
            {ARMS.map((offset) => (
              <g key={offset}>
                <path class="sp-arm" d={armPath(offset)} />
                {NODES.map((t) => {
                  const [x, y] = armPoint(t, offset);
                  return <circle key={t} class="sp-node" cx={x} cy={y} r={2.2} />;
                })}
              </g>
            ))}
            <path class="sp-arm sp-arm--faint" d={armPath(Math.PI / 2)} />
            <path class="sp-arm sp-arm--faint" d={armPath((3 * Math.PI) / 2)} />
          </g>
        </g>
      </g>
    </svg>
  );
}

export function Beacons() {
  return (
    <ul class="sp-beacons" aria-hidden="true">
      {BEACONS.map((b, i) => (
        <li
          key={b.id}
          class={`sp-beacon sp-beacon--${b.id}`}
          style={{
            left: `${String(b.x)}%`,
            top: `calc(50% + ${String(b.y)}px)`,
            animationDelay: `${String(i * 0.32)}s`,
          }}
        >
          <i />
          <span>{b.label}</span>
        </li>
      ))}
    </ul>
  );
}
