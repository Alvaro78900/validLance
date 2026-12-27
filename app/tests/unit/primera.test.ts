import { describe, expect, it } from 'vitest';
import { hrefFor, parseHash } from '../../src/app/router';
import { needsEntry } from '../../src/classic/panel';
import {
  OPTIONS,
  QUESTIONS,
  answeredList,
  firstExtras,
  firstPanel,
  planFirst,
  processSteps,
  type Answers,
} from '../../src/domain/project/firstTime';
import { readProfile } from '../../src/domain/route/profile';
import {
  buildProfile,
  linksOf,
  profileGraph,
  starOf,
  starPositions,
  type ProfileData,
  type StarState,
} from '../../src/engine/profile';
import { KIND, astroWave } from '../../src/engine/shapes';
import { snapshot } from '../../src/engine/morph';

const NOW = new Date('2026-01-02T10:00:00Z');
const FULL: Answers = {
  experiencia: 'nunca',
  negocio: 'serv',
  idea: 'Clases de cocina online para estudiantes que viven solos',
  tiempo: '6',
  presupuesto: 'c0',
  objetivo: 'demanda',
};

describe('la primera vez: qué se guarda', () => {
  it('guarda cada respuesta donde la lee la clásica y ya no vuelve a preguntar', () => {
    const panel = firstPanel({ ver: 5 }, FULL, NOW.getTime());
    expect(readProfile(panel)).toMatchObject({
      res: ['nov'],
      hours: 6,
      cap: 'c0',
      goal: 'validar',
      done: true,
    });
    expect(panel['mdl']).toMatchObject({ id: 'serv' });
    expect(needsEntry(panel, false)).toBe(false);
    expect(JSON.parse(firstExtras(FULL, NOW)['lv_v3_perfil_inicial'] ?? '')).toEqual({
      v: 1,
      estado: 'hecho',
      exp: 'nunca',
      primero: 'demanda',
      modelo: 'elegido',
      fecha: NOW.toISOString(),
    });
  });

  it('lo que no contestas se queda como estaba, y sin nada entras igual', () => {
    const before = { ver: 5, me: { name: 'Lucía', res: ['tec', 'exp'], cap: 'c2', goal: 'vivir' } };
    const panel = firstPanel(before, { experiencia: 'nunca', objetivo: 'demanda' }, NOW.getTime());
    expect(readProfile(panel)).toMatchObject({
      name: 'Lucía',
      res: ['nov', 'tec'],
      cap: 'c2',
      goal: 'vivir',
    });
    const empty = firstPanel({ ver: 5 }, {}, NOW.getTime());
    expect(empty['mdl']).toMatchObject({ id: 'otro' });
    expect(readProfile(empty)).toMatchObject({ done: false, skip: true });
    expect(needsEntry(empty, false)).toBe(false);
  });

  it('sin tipo de negocio, lo saca de la idea; si no hay, lo deja en «Otro»', () => {
    expect(planFirst({ negocio: 'nose', idea: 'Tienda online de ropa para niños' })).toMatchObject({
      model: 'shop',
      source: 'deducido',
    });
    expect(planFirst({ negocio: null })).toMatchObject({ model: 'otro', source: 'nose' });
    const other = firstPanel({ ver: 5 }, { negocio: 'otro', otro: 'Granja escuela' }, 1);
    expect(other['mdl']).toMatchObject({ id: 'otro', custom: 'Granja escuela' });
  });

  it('todas las opciones de tiempo y presupuesto son válidas para el perfil', () => {
    for (const { id } of OPTIONS.tiempo)
      expect(readProfile(firstPanel({ ver: 5 }, { tiempo: id }, 1)).hours).toBe(Number(id));
    for (const { id } of OPTIONS.presupuesto)
      expect(readProfile(firstPanel({ ver: 5 }, { presupuesto: id }, 1)).cap).toBe(id);
  });
});

describe('Astro procesa tu perfil: cuenta lo que ha hecho de verdad', () => {
  it('con todo contestado, cada estrella se recoge', () => {
    const steps = processSteps(FULL, firstPanel({ ver: 5 }, FULL, 1));
    expect(steps[0]?.text).toBe('Leo tus respuestas: 6 de 6');
    expect(steps.some((s) => s.text.startsWith('Sin contestar'))).toBe(false);
    expect(steps.some((s) => /^Preparo tus tareas: [1-9]/.test(s.text))).toBe(true);
    expect(new Set(steps.flatMap((s) => s.uses))).toEqual(new Set(QUESTIONS));
  });

  it('dice lo que falta y no inventa tareas si no hay perfil', () => {
    const given: Answers = { idea: 'Tienda online de ropa para niños' };
    const texts = processSteps(given, firstPanel({ ver: 5 }, given, 1)).map((s) => s.text);
    expect(texts).toContain('Sin contestar: experiencia, negocio, tiempo, presupuesto y objetivo');
    expect(texts.some((t) => t.startsWith('Preparo tus tareas'))).toBe(false);
  });
});

describe('las direcciones de la primera vez', () => {
  it('cada pregunta tiene la suya', () => {
    for (const step of [...QUESTIONS, 'listo'] as const)
      expect(parseHash(hrefFor({ kind: 'perfil', step }))).toEqual({ kind: 'perfil', step });
    expect(parseHash('#/perfil/otra-cosa')).toEqual({ kind: 'perfil', step: 'experiencia' });
  });
});

describe('la constelación de tu perfil', () => {
  const data = (...lit: number[]): ProfileData => ({
    stars: QUESTIONS.map((_, i): StarState => (lit.includes(i) ? 'encendida' : 'pendiente')),
    current: 0,
  });
  const at = (list: Float32Array, i: number): number[] => Array.from(list.slice(i * 4, i * 4 + 4));

  it('solo une respuestas dadas', () => {
    expect(answeredList({ idea: 'x', tiempo: null })).toEqual([false, false, true, false, false, false]);
    expect(profileGraph(data(0), 'cielo').links).toEqual([]);
    expect(profileGraph(data(0, 1, 2), 'cielo').links).toHaveLength(3);
    expect(profileGraph(data(0, 1, 2, 3, 4, 5), 'astro').links).toHaveLength(linksOf('astro').length);
  });

  it('al contestar solo se mueven las partículas de esa estrella y sus uniones', () => {
    const [before, after] = [buildProfile(3000, data(0), 'cielo'), buildProfile(3000, data(0, 4), 'cielo')];
    const star = starPositions(data(4), 'cielo')[4] ?? [0, 0, 0];
    let own = 0;
    for (let i = 0; i < 3000; i++) {
      if (starOf(i) !== 4) expect(at(after, i)).toEqual(at(before, i));
      else {
        own++;
        const [x = 9, y = 9] = at(after, i);
        expect(Math.hypot(x - star[0], y - star[1])).toBeLessThan(0.36);
      }
    }
    expect(own).toBeGreaterThan(150);
  });

  it('lo que absorbe Astro acaba en su esfera', () => {
    const taken: ProfileData = { stars: QUESTIONS.map((): StarState => 'absorbida'), current: -1 };
    expect(starPositions(taken, 'astro').every((p) => p.every((v) => v === 0))).toBe(true);
    const shape = buildProfile(3000, taken, 'astro');
    const kinds = Array.from({ length: 3000 }, (_, i) => shape[i * 4 + 3]);
    expect(kinds.filter((k) => k === KIND.astro).length).toBeGreaterThan(2400);
  });

  it('camino del agujero negro, todo pasa por el centro', () => {
    const from = new Float32Array([1, 0, 0, KIND.astro]);
    const to = new Float32Array([-1, 0, 0, KIND.dust]);
    const state = {
      from,
      to,
      seeds: new Float32Array([0]),
      axis: [0, 1, 0] as const,
      angle: 0,
      burst: 0,
      time: 0,
    };
    const [x = 9, y = 9] = snapshot({ ...state, mix: 0.3227, pinch: 1 });
    expect(Math.hypot(x, y)).toBeLessThan(0.1);
    expect(snapshot({ ...state, mix: 0, pinch: 1 })[0]).toBeCloseTo(astroWave(0, 0));
  });
});
