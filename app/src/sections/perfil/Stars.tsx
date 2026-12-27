/**
 * El hueco de «tu perfil» en la pantalla: le dice al motor dónde dibujar y pone los nombres de las estrellas.
 * Sin motor (o con la imagen quieta), dibuja aquí la misma constelación, sin movimiento.
 */
import { useLayoutEffect, useRef } from 'preact/hooks';
import { QUESTIONS, QUESTION_TEXT } from '../../domain/project/firstTime';
import {
  ASTRO_RADIUS,
  PROFILE_BOX,
  linksOf,
  starPositions,
  type ProfileData,
  type ProfilePlace,
} from '../../engine/profile';
import { liveStage, look } from '../../state/visual';

interface StarsProps {
  readonly data: ProfileData;
  readonly place: ProfilePlace;
  /** Desde dónde salen las partículas de la última respuesta. */
  readonly origin?: { readonly x: number; readonly y: number } | null;
}

function Still({ data, place }: StarsProps) {
  const at = starPositions(data, place);
  const [halfW, halfH] = PROFILE_BOX[place];
  return (
    <svg
      class="stars-still"
      viewBox={`${String(-halfW)} ${String(-halfH)} ${String(halfW * 2)} ${String(halfH * 2)}`}
    >
      {place === 'astro' && (
        <>
          <circle class="stars-astro-halo" r={ASTRO_RADIUS * 1.35} />
          <circle class="stars-astro" r={ASTRO_RADIUS} />
        </>
      )}
      {linksOf(place).map(([a, b]) => {
        const [p, q] = [at[a], at[b]];
        return p && q && data.stars[a] === 'encendida' && data.stars[b] === 'encendida' ? (
          <line key={`${String(a)}-${String(b)}`} x1={p[0]} y1={-p[1]} x2={q[0]} y2={-q[1]} />
        ) : null;
      })}
      {at.map((p, i) =>
        data.stars[i] === 'absorbida' ? null : (
          <circle
            key={QUESTIONS[i]}
            class={`star is-${data.stars[i] ?? 'pendiente'}${i === data.current ? ' is-now' : ''}`}
            cx={p[0]}
            cy={-p[1]}
            r={data.stars[i] === 'encendida' ? 0.07 : 0.05}
          />
        ),
      )}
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
    const scroller = el.closest('.perfil');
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
  return (
    <div
      ref={box}
      class="stars"
      aria-hidden="true"
      style={{ '--half-w': String(halfW), '--half-h': String(halfH) }}
    >
      {look.value !== 'vivo' && look.value !== 'cargando' && <Still data={data} place={place} />}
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
