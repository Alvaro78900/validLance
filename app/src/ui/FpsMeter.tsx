/** «Ver la fluidez»: los fotogramas por segundo de verdad, medidos cada medio segundo. */
import { useEffect, useState } from 'preact/hooks';

export function FpsMeter({ detail }: { readonly detail: string }) {
  const [fps, setFps] = useState(0);
  useEffect(() => {
    let frame = 0;
    let count = 0;
    let since = performance.now();
    const loop = (now: number): void => {
      count++;
      if (now - since >= 500) {
        setFps(Math.round((count * 1000) / (now - since)));
        count = 0;
        since = now;
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <p class="fps" aria-hidden="true">
      <strong>{fps} fps</strong> {detail}
    </p>
  );
}
