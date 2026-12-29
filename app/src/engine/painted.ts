/**
 * Un dibujo caro a pantalla completa: se calcula en una textura de tamaño limitado, no en cada píxel de la pantalla,
 * y luego se coloca. Como gira muy despacio, basta con recalcularlo una de cada dos veces.
 */
import {
  Geometry,
  Mesh,
  Program,
  RenderTarget,
  Triangle,
  type OGLRenderingContext,
  type Transform,
} from 'ogl';
import type { Renderer } from 'ogl';
import { SCREEN_VERT } from './shaders';

export function freeTarget(gl: OGLRenderingContext, target: RenderTarget): void {
  for (const texture of target.textures) gl.deleteTexture(texture.texture);
  gl.deleteFramebuffer(target.buffer);
  const { depthBuffer } = target as unknown as { depthBuffer?: WebGLRenderbuffer };
  if (depthBuffer) gl.deleteRenderbuffer(depthBuffer);
}

const PLACE = /* glsl */ `#version 300 es
in vec2 position;
uniform vec4 uRect;
out vec2 vUv;
void main() {
  vUv = position * 0.5 + 0.5;
  gl_Position = vec4(position * uRect.zw + uRect.xy, 0.0, 1.0);
}`;

/** Lo macizo tapa las estrellas del fondo; lo demás se suma. */
const SHOW = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D tMap;
uniform float uShow;
out vec4 color;
void main() {
  vec4 c = texture(tMap, vUv);
  gl_FragDepth = c.a > 0.5 ? 0.99 : 1.0;
  color = c * uShow;
}`;

export class Painted {
  private readonly uniforms: Record<string, { value: unknown }> = {
    uLoop: { value: 0 },
    uAspect: { value: 1 },
    uHalf: { value: 1 },
    uTurn: { value: 0 },
    uMove: { value: [0, 0] },
    uPulse: { value: 1 },
  };
  private readonly paint: Mesh;
  private readonly show: Mesh;
  private target: RenderTarget | null = null;
  private tick = 0;

  constructor(
    private readonly gl: OGLRenderingContext,
    parent: Transform,
    fragment: string,
  ) {
    const geometry = new Triangle(gl);
    this.paint = new Mesh(gl, {
      geometry,
      program: new Program(gl, {
        vertex: SCREEN_VERT,
        fragment,
        uniforms: this.uniforms,
        depthTest: false,
        depthWrite: false,
      }),
    });
    const program = new Program(gl, {
      vertex: PLACE,
      fragment: SHOW,
      uniforms: { tMap: { value: null }, uShow: { value: 1 }, uRect: { value: [0, 0, 1, 1] } },
      cullFace: false,
      transparent: true,
      depthFunc: gl.ALWAYS,
    });
    program.setBlendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const corners = new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]);
    this.show = new Mesh(gl, {
      frustumCulled: false,
      renderOrder: -1,
      geometry: new Geometry(gl, { position: { size: 2, data: corners } }),
      program,
    });
    this.show.setParent(parent);
  }

  set visible(on: boolean) {
    this.show.visible = on;
  }

  /**
   * `rect`: dónde va en la pantalla, de −1 a 1 (centro y medio tamaño). `width` y `height`: los píxeles que mide
   * ahí; nunca se calculan más de `pixels` de ancho.
   */
  play(
    renderer: Renderer,
    size: {
      readonly width: number;
      readonly height: number;
      readonly pixels: number;
      readonly rect: readonly [x: number, y: number, halfW: number, halfH: number];
    },
    values: Readonly<Record<string, unknown>>,
    show: number,
  ): void {
    const scale = Math.min(1, size.pixels / size.width);
    const width = Math.max(1, Math.round(size.width * scale));
    const height = Math.max(1, Math.round(size.height * scale));
    this.show.program.uniforms['uRect'] = { value: [...size.rect] };
    const fresh = this.target?.width !== width || this.target.height !== height;
    if (fresh) {
      if (this.target) freeTarget(this.gl, this.target);
      this.target = new RenderTarget(this.gl, { width, height, depth: false });
      this.show.program.uniforms['tMap'] = { value: this.target.texture };
    }
    this.show.program.uniforms['uShow'] = { value: show };
    if (!this.target || (this.tick++ % 2 === 1 && !fresh)) return;
    for (const [name, value] of Object.entries({ ...values, uAspect: width / height })) {
      const uniform = this.uniforms[name];
      if (uniform) uniform.value = value;
    }
    this.gl.clearColor(0, 0, 0, 0);
    renderer.render({ scene: this.paint, target: this.target });
  }
}
