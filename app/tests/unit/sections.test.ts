import { describe, expect, it } from 'vitest';
import type { PanelObject } from '../../src/classic/panel';
import { astro, UNKNOWN } from '../../src/domain/astro/brain';
import { briefKey, isStale, readBrief, withAdjust, withAnalysis } from '../../src/domain/compite/brief';
import {
  competitorsAction,
  competitorsStatus,
  lookupLinks,
  priceLevel,
  strategicGroups,
} from '../../src/domain/compite/competitors';
import { myRivals, withMyRival, withMyRivalChange } from '../../src/domain/compite/myRivals';
import { SECTION_IDS } from '../../src/domain/compite/sectionIds';
import { nextEssential, readyCount, SECTIONS, sectionStatus } from '../../src/domain/compite/sections';
import { armPoint, BEACONS, revealAt, REVEAL_MS } from '../../src/sections/compite/space/spiral';

/** Fichas con lo que se pida (tipo, precio, tamaño, quejas). */
function withRivals(...rivals: readonly Parameters<typeof withMyRivalChange>[2][]): PanelObject {
  let panel: PanelObject = {};
  for (const [i, change] of rivals.entries()) {
    const id = `r${String(i)}`;
    panel = withMyRivalChange(withMyRival(panel, `Rival ${String(i + 1)}`, id), id, change);
  }
  return panel;
}

describe('los 9 apartados', () => {
  it('son 9, con los esenciales 1, 3, 4 y 9', () => {
    expect(SECTIONS.map((s) => s.id)).toEqual(SECTION_IDS);
    expect(SECTIONS.filter((s) => s.essential).map((s) => s.id)).toEqual([
      'competidores',
      'publico',
      'precio',
      'estrategia',
    ]);
  });

  it('sin datos, todo pendiente y sin conclusión', () => {
    for (const id of SECTION_IDS) {
      const status = sectionStatus(id, null);
      expect(status.state, id).toBe('pending');
      expect(status.conclusion, id).toBe('');
      expect(status.note, id).not.toBe('');
    }
    expect(readyCount(null)).toBe(0);
    expect(nextEssential(null)?.id).toBe('competidores');
  });

  it('con algo puesto, en curso; los que están en construcción nunca salen como listos', () => {
    const panel: PanelObject = {
      idea: { audience: 'Padres' },
      compite: { sheet: [{ id: 'a', name: 'A', price: 10, bad: 'Tarda' }] },
    };
    expect(sectionStatus('publico', panel).state).toBe('doing');
    expect(sectionStatus('precio', panel).state).toBe('doing');
    expect(sectionStatus('opiniones', panel).state).toBe('doing');
    expect(sectionStatus('marketing', panel).state).toBe('pending');
    for (const s of SECTIONS.filter((d) => d.building))
      expect(sectionStatus(s.id, panel).state).not.toBe('done');
  });

  it('competidores: lo que falta, y listo con 3 con tipo y uno directo', () => {
    expect(competitorsStatus(myRivals(withRivals({ type: 'direct' }))).note).toBe(
      'Falta: 2 competidores más.',
    );
    expect(competitorsStatus(myRivals(withRivals({}, { type: 'direct' }, { type: 'direct' }))).note).toBe(
      'Falta: di el tipo de 1 competidor.',
    );
    const indirect = { type: 'indirect' } as const;
    expect(competitorsStatus(myRivals(withRivals(indirect, indirect, indirect))).note).toBe(
      'Falta: al menos un competidor directo.',
    );
    const done = withRivals({ type: 'direct' }, { type: 'direct' }, { type: 'substitute' });
    expect(competitorsStatus(myRivals(done))).toMatchObject({
      state: 'done',
      conclusion: 'Compites con 2 directos y 1 sustituto.',
    });
    expect(readyCount(done)).toBe(1);
    expect(nextEssential(done)?.id).toBe('publico');
  });
});

describe('grupos de rivales', () => {
  it('barato y caro, respecto a la mitad de los precios apuntados', () => {
    expect(priceLevel(10, [10])).toBeNull();
    const prices = [10, 20, 30];
    expect([priceLevel(16, prices), priceLevel(17, prices), priceLevel(23, prices)]).toEqual([
      'low',
      'mid',
      'mid',
    ]);
    expect(priceLevel(23.5, prices)).toBe('high');
  });

  it('coloca a quien tiene precio y tamaño y dice dónde se juntan', () => {
    const panel = withRivals(
      { type: 'direct', price: 10, size: 'small' },
      { type: 'direct', price: 11, size: 'small' },
      { type: 'indirect', price: 40, size: 'large' },
      { type: 'substitute' },
    );
    const groups = strategicGroups(myRivals(panel));
    expect(groups.placed).toHaveLength(3);
    expect(groups.missing.map((r) => r.name)).toEqual(['Rival 4']);
    expect(groups.crowded).toEqual({ level: 'mid', size: 'small', count: 2 });
    expect(competitorsStatus(myRivals(panel)).conclusion).toBe(
      'Compites con 2 directos, 1 indirecto y 1 sustituto. Donde más se juntan: precio medio y tamaño pequeño (2).',
    );
  });

  it('un competidor gratis (sin precio) va con los baratos', () => {
    const panel = withRivals({ type: 'substitute', billing: 'free', size: 'large' });
    expect(strategicGroups(myRivals(panel)).placed[0]).toMatchObject({ level: 'low', size: 'large' });
  });

  it('una sola acción, la que más ayuda', () => {
    const act = (p: PanelObject) => competitorsAction(myRivals(p));
    expect(act({}).kind).toBe('add');
    expect(act(withRivals({})).kind).toBe('open');
    expect(act(withRivals({ type: 'direct' })).label).toBe('Añade otro competidor');
    const three = { type: 'indirect' } as const;
    expect(act(withRivals(three, three, three)).label).toBe('Añade un competidor directo');
    expect(act(withRivals({ type: 'direct' }, three, three))).toMatchObject({
      kind: 'reviews',
      name: 'Rival 1',
    });
    expect(act(withRivals({ type: 'direct', bad: 'x' }, three, three)).kind).toBe('open');
    const full = { price: 10, size: 'small' } as const;
    expect(
      act(withRivals({ ...full, type: 'direct', bad: 'x' }, { ...full, ...three }, { ...full, ...three }))
        .kind,
    ).toBe('next');
  });

  it('los enlaces llevan el nombre bien escrito en la dirección', () => {
    expect(lookupLinks('Ñ & Co')[2]?.url).toBe(
      'https://www.google.com/search?q=opiniones%20%C3%91%20%26%20Co',
    );
  });
});

describe('datos con fuente', () => {
  const src = { n: 'Web oficial', u: 'https://a.example', date: 'octubre de 2026' };

  it('se guardan y se vuelven tuyos al cambiarlos', () => {
    const added = withMyRival({}, 'A', 'a', {
      origin: 'niche',
      web: 'https://a.example',
      offer: 'Clases',
      src: { web: src, offer: src },
    });
    expect(myRivals(added)[0]).toMatchObject({ origin: 'niche', src: { web: src, offer: src } });
    const edited = withMyRivalChange(added, 'a', { offer: 'Otra cosa' });
    expect(myRivals(edited)[0]?.src).toEqual({ web: src });
    expect(myRivals(withMyRivalChange(edited, 'a', { name: 'B' }))[0]?.origin).toBeUndefined();
  });

  it('una fuente sin enlace web de verdad no cuenta, y el tamaño se puede quitar', () => {
    const bad = withMyRival({}, 'A', 'a', { src: { web: { ...src, u: 'javascript:alert(1)' } } });
    expect(myRivals(bad)[0]?.src).toBeUndefined();
    const sized = withMyRivalChange(bad, 'a', { size: 'large' });
    expect(myRivals(withMyRivalChange(sized, 'a', { size: '' }))[0]?.size).toBeUndefined();
  });
});

describe('Astro dentro del análisis (hoy, por reglas)', () => {
  const ask = (text: string, panel: PanelObject | null = null) =>
    astro.ask({ section: 'competidores', text, panel });

  it('responde lo que sabe y dice que no lo sabe cuando no', async () => {
    expect((await ask('¿Qué es un competidor indirecto?')).text).toContain('de otra forma');
    expect((await ask('¿Qué es un sustituto?')).text).toContain('si no compra');
    expect((await ask('¿Qué hago ahora?')).go).toBe(true);
    expect((await ask('¿Qué tiempo hará mañana?')).text).toBe(UNKNOWN);
    expect((await ask('¿Qué es esto?')).source).toBe('reglas');
  });
});

describe('nombre automático largo', () => {
  it('tocar el presupuesto no lo recorta ni deja el análisis viejo', () => {
    const base: PanelObject = {
      compite: { brief: { text: 'Quiero dar clases de matemáticas por videollamada en Madrid.' } },
    };
    const ran = withAnalysis(base, readBrief(base), briefKey(base), 5);
    const name = (ran['idea'] as { name: string }).name;
    expect(name.length).toBeGreaterThan(40);
    const same = withAdjust(ran, { budget: '', name });
    expect((same['idea'] as { name: string }).name).toBe(name);
    expect(isStale(same)).toBe(false);
    const renamed = withAdjust(ran, { name: 'Mi academia' });
    expect((renamed['idea'] as { name: string }).name).toBe('Mi academia');
  });
});

describe('la espiral', () => {
  it('los brazos salen del centro hacia fuera', () => {
    const radius = (t: number) => Math.hypot(...armPoint(t, 0));
    expect(radius(0)).toBeCloseTo(30);
    expect(radius(1)).toBeCloseTo(172);
  });

  it('las balizas no tapan el núcleo y caben en el escenario (móvil y ordenador)', () => {
    for (const width of [358, 640])
      for (const b of BEACONS) {
        const dx = (b.x / 100) * width - width / 2;
        expect(Math.hypot(dx, b.y), b.id).toBeGreaterThan(92);
        expect(Math.abs(b.y), b.id).toBeLessThan(150);
        expect(b.x, b.id).toBeGreaterThanOrEqual(10);
        expect(b.x, b.id).toBeLessThanOrEqual(90);
      }
  });

  it('las estrellas aparecen poco a poco solo cuando acaban de salir', () => {
    expect(revealAt(null, 10)).toBe(1);
    expect(revealAt(1000, 1000)).toBe(0);
    expect(revealAt(1000, 1000 + REVEAL_MS / 2)).toBe(0.5);
    expect(revealAt(1000, 1000 + 5 * REVEAL_MS)).toBe(1);
  });
});
