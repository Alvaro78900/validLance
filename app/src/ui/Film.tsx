/**
 * Lo que en el móvil se ve ya dibujado: la V con su órbita, el agujero negro, Astro, la espiral de Compite y
 * los retratos de los agentes. Primero sale una imagen fija (el primer fotograma) y, cuando el vídeo está listo y de verdad se mueve, aparece justo encima: no hay salto.
 * Si el móvil no deja reproducirlo (ahorro de batería) o no puede leerlo, se queda la imagen.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import holeAv1 from '../assets/movil/agujero.av1.mp4';
import holeH264 from '../assets/movil/agujero.h264.mp4';
import holeHevc from '../assets/movil/agujero.hevc.mp4';
import holeStill from '../assets/movil/agujero.webp';
import astroAv1 from '../assets/movil/astro.av1.mp4';
import astroH264 from '../assets/movil/astro.h264.mp4';
import astroStill from '../assets/movil/astro.webp';
import spiralAv1 from '../assets/movil/espiral.av1.mp4';
import spiralH264 from '../assets/movil/espiral.h264.mp4';
import spiralStill from '../assets/movil/espiral.webp';
import astroFaceAv1 from '../assets/movil/retrato-astro.av1.mp4';
import astroFaceH264 from '../assets/movil/retrato-astro.h264.mp4';
import astroFaceStill from '../assets/movil/retrato-astro.webp';
import orionFaceAv1 from '../assets/movil/retrato-orion.av1.mp4';
import orionFaceH264 from '../assets/movil/retrato-orion.h264.mp4';
import orionFaceStill from '../assets/movil/retrato-orion.webp';
import vAv1 from '../assets/movil/v.av1.mp4';
import vH264 from '../assets/movil/v.h264.mp4';
import vStill from '../assets/movil/v.webp';
import { FILM_MIN_FPS } from '../engine/quality';
import { filmTooSlow, tier } from '../state/visual';

export type FilmName = 'v' | 'agujero' | 'astro' | 'espiral' | 'retrato-astro' | 'retrato-orion';

interface Source {
  readonly url: string;
  readonly type: string;
}

const H264 = 'video/mp4; codecs="avc1.640028"';
const HEVC = 'video/mp4; codecs="hvc1.1.6.L120.90"';
const AV1 = 'video/mp4; codecs="av01.0.08M.08"';

/** De cada pieza se descarga un solo vídeo: el primero de la lista que este aparato sepa leer. */
const FILMS: Readonly<
  Record<
    FilmName,
    {
      readonly still: string;
      readonly width: number;
      readonly height: number;
      readonly sources: readonly Source[];
    }
  >
> = {
  v: {
    still: vStill,
    width: 1296,
    height: 1056,
    sources: [
      { url: vH264, type: H264 },
      { url: vAv1, type: AV1 },
    ],
  },
  agujero: {
    still: holeStill,
    width: 1296,
    height: 864,
    sources: [
      { url: holeHevc, type: HEVC },
      { url: holeH264, type: H264 },
      { url: holeAv1, type: AV1 },
    ],
  },
  'retrato-astro': {
    still: astroFaceStill,
    width: 400,
    height: 400,
    sources: [
      { url: astroFaceH264, type: H264 },
      { url: astroFaceAv1, type: AV1 },
    ],
  },
  'retrato-orion': {
    still: orionFaceStill,
    width: 300,
    height: 300,
    sources: [
      { url: orionFaceH264, type: H264 },
      { url: orionFaceAv1, type: AV1 },
    ],
  },
  astro: {
    still: astroStill,
    width: 840,
    height: 840,
    sources: [
      { url: astroH264, type: H264 },
      { url: astroAv1, type: AV1 },
    ],
  },
  espiral: {
    still: spiralStill,
    width: 1200,
    height: 860,
    sources: [
      { url: spiralH264, type: H264 },
      { url: spiralAv1, type: AV1 },
    ],
  },
};

/** Los vídeos ya descargados: al volver a la pantalla salen al momento. */
const ready = new Map<string, Promise<string>>();

/**
 * Se descarga entero y se reproduce desde la memoria: así funciona sin conexión, y el bucle no vuelve a pedir
 * nada a la red.
 */
function load(url: string): Promise<string> {
  const found = ready.get(url);
  if (found) return found;
  const next = fetch(url)
    .then(async (response) => {
      if (!response.ok) throw new Error(`Vídeo no disponible (${String(response.status)})`);
      return URL.createObjectURL(await response.blob());
    })
    .catch(() => {
      ready.delete(url);
      return url;
    });
  ready.set(url, next);
  return next;
}

/** Espera a que la interfaz esté lista y quieta: el vídeo nunca compite con ella. */
function whenIdle(run: () => void): () => void {
  if ('requestIdleCallback' in window) {
    const handle = window.requestIdleCallback(run, { timeout: 1500 });
    return () => {
      window.cancelIdleCallback(handle);
    };
  }
  const timer = setTimeout(run, 400);
  return () => {
    clearTimeout(timer);
  };
}

/** Mide la fluidez durante dos segundos y avisa si no llega. Los parones de más de un segundo no cuentan. */
function watchFluency(): () => void {
  let frame = 0;
  let count = 0;
  let time = 0;
  let last = performance.now();
  const loop = (now: number): void => {
    const gap = now - last;
    last = now;
    if (gap < 1000) {
      count++;
      time += gap;
    }
    if (time < 2000) frame = requestAnimationFrame(loop);
    else if ((count * 1000) / time < FILM_MIN_FPS) filmTooSlow();
  };
  frame = requestAnimationFrame(loop);
  return () => {
    cancelAnimationFrame(frame);
  };
}

/** Trae ya la imagen de la pantalla que viene después, para que salga al momento. */
export function useNextStill(name: FilmName): void {
  useEffect(
    () =>
      whenIdle(() => {
        new Image().src = FILMS[name].still;
      }),
    [name],
  );
}

interface FilmProps {
  readonly name: FilmName;
  /** Más deprisa que de costumbre (1 = normal). */
  readonly speed?: number;
  /** Con varios en la misma pantalla se turnan: solo se mueve el que tiene el turno, y al acabar su vuelta avisa. */
  readonly turn?: boolean;
  readonly onLap?: () => void;
}

export function Film({ name, speed = 1, turn = true, onLap }: FilmProps) {
  const { still, width, height, sources } = FILMS[name];
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const moves = tier.value !== 'ligero';
  const mine = useRef(turn);
  const refresh = useRef<(() => void) | null>(null);

  useEffect(() => {
    mine.current = turn;
    refresh.current?.();
  }, [turn]);

  useEffect(() => {
    if (video.current) video.current.playbackRate = speed;
  }, [speed]);

  useEffect(() => {
    const el = video.current;
    if (!el || !moves) return;
    const playable = sources.filter(({ type }) => el.canPlayType(type) !== '');
    if (playable.length === 0) return;
    let seen = false;
    let gone = false;
    let stopWatch: (() => void) | undefined;
    // Se para fuera de la pantalla y con la app en segundo plano.
    const update = (): void => {
      if (!el.src) return;
      if (seen && mine.current && document.visibilityState === 'visible')
        void el.play().catch(() => undefined);
      else el.pause();
    };
    refresh.current = update;
    const onPlaying = (): void => {
      setPlaying(true);
      stopWatch?.();
      // Unas décimas de margen: la app acaba de abrirse.
      const timer = setTimeout(() => {
        stopWatch = watchFluency();
      }, 1200);
      stopWatch = () => {
        clearTimeout(timer);
      };
    };
    const watcher = new IntersectionObserver(([entry]) => {
      seen = entry?.isIntersecting ?? false;
      update();
    });
    watcher.observe(el);
    el.addEventListener('playing', onPlaying, { once: true });
    document.addEventListener('visibilitychange', update);
    const next = (): void => {
      const source = playable.shift();
      if (!source) return;
      void load(source.url).then((url) => {
        if (gone) return;
        el.src = url;
        update();
      });
    };
    // Algunos móviles dicen que saben leer un formato y luego no pueden: se prueba el siguiente.
    el.addEventListener('error', next);
    const cancel = whenIdle(next);
    return () => {
      gone = true;
      refresh.current = null;
      cancel();
      stopWatch?.();
      watcher.disconnect();
      document.removeEventListener('visibilitychange', update);
      el.removeEventListener('playing', onPlaying);
      el.removeEventListener('error', next);
      el.pause();
      setPlaying(false);
    };
  }, [moves, sources]);

  return (
    <div class={`film film--${name}${playing ? ' is-playing' : ''}`} aria-hidden="true">
      <img src={still} width={width} height={height} alt="" decoding="sync" />
      {moves && (
        <video
          ref={video}
          width={width}
          height={height}
          muted
          loop={!onLap}
          onEnded={onLap}
          playsInline
          disablePictureInPicture
          tabIndex={-1}
        />
      )}
    </div>
  );
}
