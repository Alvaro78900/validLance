/**
 * Pruebas de oro: la hoja de ruta, el perfil y el progreso de los módulos dicen lo mismo que la clásica.
 * Los casos y las respuestas de la clásica salen de `scripts/clasica/oro-ruta.mjs`.
 */
import { describe, expect, it } from 'vitest';
import golden from './fixtures/route-golden.json';
import { projectChecks, projectProgress, lanzaStats } from '../../src/domain/project/progress';
import {
  autoDone,
  buildRoute,
  nextSteps,
  routeProgress,
  routeSignature,
  thisWeek,
  weekSlots,
  type Profile,
  type Route,
  type RouteContext,
} from '../../src/domain/route/route';
import { patchProfile, routeContext, type ProfilePatch } from '../../src/domain/route/profile';
import { effectivePanel } from '../../src/classic/state';
import type { PanelObject } from '../../src/classic/panel';

interface GoldenRoute {
  readonly profile: Partial<Profile>;
  readonly ctx: Partial<RouteContext>;
  readonly done: Record<string, number>;
  readonly route: Record<string, unknown> & { readonly steps: unknown[][]; readonly phases: unknown[][] };
  readonly sig: string;
  readonly auto: Record<string, number>;
  readonly progress: unknown;
  readonly next: string[];
  readonly week: { n: number; h: number; steps: string[] };
  readonly slots: string[];
}

const profileOf = (p: Partial<Profile>): Profile => ({
  name: '',
  occ: p.occ ?? '',
  res: p.res ?? [],
  goal: p.goal ?? '',
  goalTxt: '',
  hours: p.hours ?? 0,
  when: p.when ?? [],
  cap: p.cap ?? '',
  done: true,
  skip: false,
});

/** La ruta en el mismo formato reducido que guarda el script de oro. */
function compact(route: Route, withText: boolean): Record<string, unknown> {
  return {
    fam: route.fam,
    hours: route.hours,
    usable: route.usable,
    total: route.total,
    nWeeks: route.nWeeks,
    notes: route.notes,
    block: route.block,
    nBlocks: route.nBlocks,
    weeks: route.weeks,
    phases: route.phases.map((p) =>
      withText
        ? [p.id, p.w0, p.w1, p.h, p.steps.map((s) => s.id), p.t, p.goal]
        : [p.id, p.w0, p.w1, p.h, p.steps.map((s) => s.id)],
    ),
    steps: route.steps.map((s) =>
      withText
        ? [s.id, s.ph, s.h, s.mod, s.min, s.w, s.we, s.t, s.why]
        : [s.id, s.ph, s.h, s.mod, s.min, s.w, s.we],
    ),
  };
}

describe('hoja de ruta (oro de la clásica)', () => {
  const cases = golden.route as unknown as GoldenRoute[];

  it('hay casos de sobra', () => {
    expect(cases.length).toBeGreaterThan(100);
  });

  it.each(cases.map((c, i) => [i, c] as const))('caso %i', (i, c) => {
    const profile = profileOf(c.profile);
    const ctx = c.ctx;
    const route = buildRoute(profile, ctx);
    const withText = c.route.steps[0]?.length === 9;
    expect(compact(route, withText)).toEqual(c.route);
    expect(
      routeSignature({ ...profile, hours: c.profile.hours ?? (undefined as unknown as number) }, ctx),
    ).toBe(c.sig);
    const auto = autoDone(ctx);
    expect(auto).toEqual(c.auto);
    expect(routeProgress(route, c.done, auto)).toEqual(c.progress);
    expect(nextSteps(route, c.done, auto, 3).map((s) => s.id)).toEqual(c.next);
    const week = thisWeek(route, c.done, auto);
    expect({ ...week, steps: week.steps.map((s) => s.id) }).toEqual(c.week);
    expect(weekSlots(profile, route)).toEqual(c.slots);
    expect(i).toBeGreaterThanOrEqual(0);
  });
});

describe('cambios del perfil (LV.me.set)', () => {
  it.each(golden.patches.map((c, i) => [i, c] as const))('caso %i', (_i, c) => {
    const fresh = effectivePanel(null)['me'] as Record<string, unknown>;
    // Los casos traen también datos raros (1 en vez de true, horas en texto…), como los de la clásica.
    const me = patchProfile({ ...fresh, ...c.before }, c.patch as unknown as ProfilePatch, 1234);
    const { at, ...rest } = me;
    expect(rest).toEqual(c.me);
    expect(at).toBe(1234);
  });
});

describe('progreso de los módulos (LV.checks y LV.progress)', () => {
  it.each(golden.progress.map((c, i) => [i, c] as const))('caso %i', (_i, c) => {
    const panel = c.panel as PanelObject;
    const checks = projectChecks(panel).map((check) =>
      c.checks[0]?.length === 3 ? [check.module, check.done, check.label] : [check.module, check.done],
    );
    expect(checks).toEqual(c.checks);
    expect(projectProgress(panel)).toEqual(c.progress);
    expect(lanzaStats(effectivePanel(panel))).toEqual(c.lanza);
    expect(routeContext(panel)).toEqual(c.ctx);
  });
});
