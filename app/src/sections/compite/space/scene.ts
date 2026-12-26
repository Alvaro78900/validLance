/**
 * Dibuja la escena en un solo lienzo. La posición y el tamaño de cada cuerpo los manda el botón HTML
 * que tiene debajo (así el lienzo sigue a la pantalla, al teclado y a las transiciones sin cuentas
 * aparte). Se para fuera de pantalla y con la app en segundo plano; con «menos movimiento», quieto.
 */
import type { SunColors } from './colors';
import { BEAM, GALAXY, STAR, VERTEX } from './shaders';

export interface SceneTargets {
  /** El botón de la espiral: su centro y su anchura mandan dónde y cómo de grande se dibuja. */
  readonly galaxy: () => HTMLElement | null;
  readonly suns: readonly { readonly el: () => HTMLElement | null; readonly colors: SunColors }[];
  /** 0 (en calma) o 1 (analizando). */
  readonly energy: () => number;
  /** Cuánto va de la aparición de las estrellas, de 0 a 1. */
  readonly reveal: () => number;
}

export interface Scene {
  /** Vuelve a dibujar (tras un cambio con «menos movimiento»). */
  readonly refresh: () => void;
  readonly stop: () => void;
}

interface Program {
  readonly p: WebGLProgram;
  readonly u: (name: string) => WebGLUniformLocation | null;
}

function compile(gl: WebGLRenderingContext, fragment: string): Program | null {
  const shader = (type: number, source: string) => {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  };
  const v = shader(gl.VERTEX_SHADER, VERTEX);
  const f = shader(gl.FRAGMENT_SHADER, fragment);
  const p = gl.createProgram();
  if (!v || !f) return null;
  gl.attachShader(p, v);
  gl.attachShader(p, f);
  gl.bindAttribLocation(p, 0, 'aPos');
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
  const cache = new Map<string, WebGLUniformLocation | null>();
  return {
    p,
    u(name) {
      if (!cache.has(name)) cache.set(name, gl.getUniformLocation(p, name));
      return cache.get(name) ?? null;
    },
  };
}

/** Devuelve `null` si el aparato no puede con WebGL: se queda el dibujo sencillo de CSS. */
export function startScene(canvas: HTMLCanvasElement, targets: SceneTargets): Scene | null {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const galaxy = compile(gl, GALAXY);
  const sun = compile(gl, STAR);
  const beam = compile(gl, BEAM);
  if (!galaxy || !sun || !beam) return null;

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  // Los colores salen ya multiplicados por su transparencia (luz que se suma sobre el espacio).
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const scale = Math.min(window.devicePixelRatio || 1, 1.6);
  let frame = 0;
  let visible = true;
  let last = performance.now();
  let time = 12;
  let energy = 0;
  /** Con las estrellas fuera, la espiral baja su brillo y abre sus brazos por detrás de ellas. */
  let dim = 1;
  let spread = 1.12;

  interface Body {
    x: number;
    y: number;
    r: number;
  }
  const body = (el: HTMLElement | null, box: DOMRect): Body | null => {
    if (!el) return null;
    const b = el.getBoundingClientRect();
    if (!b.width) return null;
    return {
      x: (b.left + b.width / 2 - box.left) * scale,
      y: (box.bottom - (b.top + b.height / 2)) * scale,
      r: (b.width / 2) * scale,
    };
  };

  function use(prog: Program, x: number, y: number, w: number, h: number): void {
    if (!gl) return;
    gl.useProgram(prog.p);
    gl.uniform4f(prog.u('uBox'), x, y, w, h);
    gl.uniform2f(prog.u('uRes'), canvas.width, canvas.height);
    gl.uniform1f(prog.u('uScale'), scale);
    gl.uniform1f(prog.u('uTime'), time);
  }

  function draw(dt: number): void {
    if (!gl) return;
    const goal = targets.energy();
    energy = still.matches ? goal : energy + (goal - energy) * Math.min(1, dt * 4);
    // El tiempo se acumula (no se multiplica) para que acelerar no dé saltos.
    time += still.matches ? 0 : dt * (1 + energy * 2.2);
    const box = canvas.getBoundingClientRect();
    const w = Math.round(box.width * scale);
    const h = Math.round(box.height * scale);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    const c = body(targets.galaxy(), box);
    const stars = targets.suns.map((s) => ({ at: body(s.el(), box), colors: s.colors }));
    const starsOut = stars.some((s) => s.at);
    const ease = still.matches ? 1 : Math.min(1, dt * 3);
    dim += ((starsOut ? 0.62 : 1) - dim) * ease;
    spread += ((starsOut ? 1.55 : 1.12) - spread) * ease;
    const radius = c ? c.r * spread : 0;
    if (c) {
      use(galaxy as Program, c.x - radius * 1.3, c.y - radius * 0.9, radius * 2.6, radius * 1.8);
      gl.uniform2f((galaxy as Program).u('uCenter'), c.x, c.y);
      gl.uniform1f((galaxy as Program).u('uR'), radius);
      gl.uniform1f((galaxy as Program).u('uEnergy'), energy);
      gl.uniform1f((galaxy as Program).u('uDim'), dim);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    for (const s of stars) {
      if (!c || !s.at) continue;
      const pad = 14 * scale;
      const x0 = Math.min(c.x, s.at.x) - pad;
      const y0 = Math.min(c.y, s.at.y) - pad;
      use(beam as Program, x0, y0, Math.abs(c.x - s.at.x) + pad * 2, Math.abs(c.y - s.at.y) + pad * 2);
      const dir = Math.sign(s.at.x - c.x);
      gl.uniform2f((beam as Program).u('uA'), c.x + dir * radius * 0.14, c.y);
      gl.uniform2f((beam as Program).u('uB'), s.at.x - dir * s.at.r, s.at.y);
      gl.uniform3f((beam as Program).u('uHot'), ...s.colors.hot);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    for (const s of stars) {
      if (!s.at) continue;
      const half = s.at.r * 2.15;
      use(sun as Program, s.at.x - half, s.at.y - half, half * 2, half * 2);
      gl.uniform2f((sun as Program).u('uCenter'), s.at.x, s.at.y);
      gl.uniform1f((sun as Program).u('uR'), s.at.r);
      gl.uniform3f((sun as Program).u('uDark'), ...s.colors.dark);
      gl.uniform3f((sun as Program).u('uMid'), ...s.colors.mid);
      gl.uniform3f((sun as Program).u('uHot'), ...s.colors.hot);
      gl.uniform1f((sun as Program).u('uReveal'), still.matches ? 1 : targets.reveal());
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
  }

  function tick(now: number): void {
    frame = 0;
    draw(Math.min((now - last) / 1000, 0.05));
    last = now;
    if (!still.matches) run();
  }
  function run(): void {
    if (frame || !visible || document.hidden) return;
    frame = requestAnimationFrame(tick);
  }
  function pause(): void {
    cancelAnimationFrame(frame);
    frame = 0;
  }
  const resume = () => {
    pause();
    last = performance.now();
    run();
  };
  const onVisibility = () => {
    if (document.hidden) pause();
    else resume();
  };
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? true;
    if (visible) resume();
    else pause();
  });
  observer.observe(canvas);
  const resize = new ResizeObserver(resume);
  resize.observe(canvas);
  document.addEventListener('visibilitychange', onVisibility);
  still.addEventListener('change', resume);
  run();

  return {
    refresh: resume,
    stop() {
      pause();
      observer.disconnect();
      resize.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      still.removeEventListener('change', resume);
    },
  };
}
