/**
 * El hueco de «tu perfil» en la pantalla: le dice al motor dónde dibujar y pone los nombres de las estrellas.
 * Sin motor (o con la imagen quieta), dibuja aquí la misma constelación.
 */
import { useLayoutEffect, useRef } from 'preact/hooks';
import { QUESTIONS, QUESTION_TEXT } from '../../domain/project/firstTime';
import {
  PROFILE_BOX,
  linksOf,
  starPositions,
  type ProfileData,
  type ProfilePlace,
} from '../../engine/profile';
import { liveStage, look, usesFilm } from '../../state/visual';
import { Film } from '../../ui/Film';
import { Sky } from '../../ui/Sky';
import './perfil.css';

interface StarsProps {
  readonly data: ProfileData;
  readonly place: ProfilePlace;
  /** Desde dónde salen las partículas de la última respuesta. */
  readonly origin?: { readonly x: number; readonly y: number } | null;
}

/** Las estrellas y sus líneas, nítidas en cualquier pantalla. Cada una se enciende (o se va hacia Astro) sola. */
function Still({ data, place }: StarsProps) {
  const at = starPositions(data, place);
  const [halfW, halfH] = PROFILE_BOX[place];
  return (
    <svg
      class="stars-still"
      viewBox={`${String(-halfW)} ${String(-halfH)} ${String(halfW * 2)} ${String(halfH * 2)}`}
    >
      <defs>
        <radialGradient id="star-glow">
          <stop offset="0" stop-color="#ff5a70" stop-opacity="0.85" />
          <stop offset="0.35" stop-color="#c41e3a" stop-opacity="0.34" />
          <stop offset="1" stop-color="#c41e3a" stop-opacity="0" />
        </radialGradient>
      </defs>
      {linksOf(place).map(([a, b]) => {
        const [p, q] = [at[a], at[b]];
        return p && q && data.stars[a] === 'encendida' && data.stars[b] === 'encendida' ? (
          <line key={`${String(a)}-${String(b)}`} pathLength={1} x1={p[0]} y1={-p[1]} x2={q[0]} y2={-q[1]} />
        ) : null;
      })}
      {at.map((p, i) => (
        <g
          key={QUESTIONS[i]}
          class={`star is-${data.stars[i] ?? 'pendiente'}${i === data.current ? ' is-now' : ''}`}
          style={{ '--x': `${String(p[0])}px`, '--y': `${String(-p[1])}px` }}
        >
          <circle class="star-glow" r="0.26" />
          <circle class="star-ring" r="0.055" />
          <path
            class="star-core"
            d="M0-.13Q.018-.018 .13 0Q.018 .018 0 .13Q-.018 .018-.13 0Q-.018-.018 0-.13Z"
          />
        </g>
      ))}
    </svg>
  );
}

export function Stars({ data, place, origin = null }: StarsProps) {
  const box = useRef<HTMLDivElement>(null);
  const stage = liveStage.value;
  const key = `${data.stars.join()}|${String(data.current)}`;

  useLayoutEffect(() => {
    const el = box.current;
    if (!stage || !el) return;
    const measure = (): void => {
      const { x, y, width, height } = el.getBoundingClientRect();
      if (width) stage.engine.setArea({ x, y, width, height });
    };
    measure();
    const watcher = new ResizeObserver(measure);
    watcher.observe(el);
    // En pantallas pequeñas se baja por las opciones: la constelación sube con ellas.
    const scroller = el.closest('.perfil, .pane');
    scroller?.addEventListener('scroll', measure, { passive: true });
    return () => {
      scroller?.removeEventListener('scroll', measure);
      watcher.disconnect();
    };
  }, [stage, place]);

  useLayoutEffect(() => {
    stage?.engine.setProfile(data, origin);
  }, [stage, key]);

  const [halfW, halfH] = PROFILE_BOX[place];
  const film = usesFilm();
  return (
    <div
      ref={box}
      class="stars"
      aria-hidden="true"
      style={{ '--half-w': String(halfW), '--half-h': String(halfH) }}
    >
      {film && place === 'cielo' && <Sky />}
      {film && place === 'astro' && <Film name="astro" />}
      {(film || look.value === 'off') && <Still data={data} place={place} />}
      {place === 'cielo' &&
        starPositions(data, place).map((p, i) => {
          const question = QUESTIONS[i];
          if (!question || (data.stars[i] !== 'encendida' && i !== data.current)) return null;
          return (
            <span
              key={question}
              class={`star-name${p[1] > 0.3 ? ' is-high' : ''}${i === data.current ? ' is-now' : ''}`}
              style={{ '--x': String(p[0]), '--y': String(p[1]) }}
            >
              {QUESTION_TEXT[question].name}
            </span>
          );
        })}
    </div>
  );
}
