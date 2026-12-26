import { describe, expect, it } from 'vitest';
import type { PanelObject } from '../../src/classic/panel';
import { astro } from '../../src/domain/astro/brain';
import { audienceOf, priceDecision, withAudience, withPrice } from '../../src/domain/compite/decisions';
import { hookIdeas } from '../../src/domain/compite/express';
import {
  cleanRating,
  myRivals,
  priceFromText,
  withMyRival,
  withMyRivalChange,
  type MyRivalChange,
} from '../../src/domain/compite/myRivals';
import {
  axisMax,
  billingSummary,
  breakEven,
  cleanAmount,
  featureInsights,
  initialsMap,
  lanes,
  marginOf,
  money,
  monthResult,
  positionText,
  precioAction,
  precioData,
  precioStatus,
  priceMap,
  pricePoints,
  salesAnswer,
  stepFor,
  withFeature,
  withHas,
  withMyRating,
  withNumbers,
  withoutFeature,
} from '../../src/domain/compite/precio';
import {
  interviewText,
  publicoAction,
  publicoData,
  publicoStatus,
  segmentViews,
  talkCount,
  withIdeal,
  withoutSegment,
  withSegment,
  withServe,
  withTalk,
} from '../../src/domain/compite/publico';
import { readyCount } from '../../src/domain/compite/sections';
import { cleanThemes, themeCounts, themesInNote } from '../../src/domain/compite/themes';

/** Fichas de rivales «Rival 1», «Rival 2»… con lo que se pida (ids r0, r1…). */
function withRivals(...rivals: readonly MyRivalChange[]): PanelObject {
  let panel: PanelObject = {};
  for (const [i, change] of rivals.entries()) {
    const id = `r${String(i)}`;
    panel = withMyRivalChange(withMyRival(panel, `Rival ${String(i + 1)}`, id), id, change);
  }
  return panel;
}

const segment = (panel: PanelObject, name: string) =>
  segmentViews(panel).find((v) => v.segment.name === name);

describe('quejas por temas', () => {
  it('salen de las palabras de la nota sin confundir «trabaja» o «esperaba»', () => {
    expect(themesInNote('Tardan mucho y nadie contesta')).toEqual(['slow', 'service']);
    expect(themesInNote('No trabajan los sábados')).toEqual([]);
    expect(themesInNote('Esperaba otra cosa')).toEqual([]);
    expect(themesInNote('No dejan darte de baja')).toEqual(['lock']);
    expect(themesInNote('De baja calidad')).toEqual(['quality']);
  });

  it('cuentan lo marcado y lo escrito una sola vez por rival', () => {
    const panel = withRivals(
      { bad: 'Tardan', themes: ['slow'] },
      { themes: ['price', 'slow'] },
      { bad: 'Caro' },
      {},
    );
    expect(themeCounts(myRivals(panel))).toEqual([
      { id: 'slow', label: 'Tarda', count: 2 },
      { id: 'price', label: 'Caro o cobros sorpresa', count: 2 },
    ]);
    expect(cleanThemes(['price', 'nada', 'slow', 'slow'])).toEqual(['slow', 'price']);
    expect(cleanThemes('slow')).toEqual([]);
  });

  it('las ideas de gancho también salen de lo marcado con un toque', () => {
    const panel = withRivals({ themes: ['lock'] });
    expect(hookIdeas(myRivals(panel))).toContain('Sin permanencia: te vas cuando quieras');
  });
});

describe('Público', () => {
  it('grupos sin repetir, como mucho 6, y cada toque: sí, no, sin mirar', () => {
    let panel = withRivals({}, {});
    panel = withSegment(panel, '  Autónomos  ', 's1');
    panel = withSegment(panel, 'autónomos', 's2');
    for (let i = 3; i < 12; i++) panel = withSegment(panel, `Grupo ${String(i)}`, `s${String(i)}`);
    expect(publicoData(panel).segments).toHaveLength(6);
    expect(publicoData(panel).segments[0]?.name).toBe('Autónomos');
    panel = withServe(panel, 's1', 'r0');
    expect(publicoData(panel).segments[0]?.marks).toEqual({ r0: 'y' });
    panel = withServe(panel, 's1', 'r0');
    expect(publicoData(panel).segments[0]?.marks).toEqual({ r0: 'n' });
    panel = withServe(panel, 's1', 'r0');
    expect(publicoData(panel).segments[0]?.marks).toEqual({});
    expect(publicoData(withoutSegment(panel, 's1')).segments.map((s) => s.id)).not.toContain('s1');
  });

  it('el nivel solo se dice con 2 rivales mirados', () => {
    let panel = withSegment(withRivals({}, {}, {}), 'Padres', 'p');
    expect(segment(panel, 'Padres')?.level).toBe('unknown');
    panel = withServe(panel, 'p', 'r0');
    expect(segment(panel, 'Padres')?.level).toBe('unknown');
    panel = withServe(withServe(panel, 'p', 'r1'), 'p', 'r1'); // r1: no
    expect(segment(panel, 'Padres')).toMatchObject({ serving: 1, marked: 2, level: 'some' });
    panel = withServe(withServe(panel, 'p', 'r2'), 'p', 'r2'); // r2: no
    expect(segment(panel, 'Padres')).toMatchObject({ serving: 1, marked: 3, level: 'few' });
    panel = withServe(panel, 'p', 'r0'); // r0: no
    expect(segment(panel, 'Padres')?.level).toBe('gap');
  });

  it('pasa de pendiente a en curso y a listo, con una frase y nada inventado', () => {
    let panel = withRivals({}, {});
    expect(publicoStatus(panel).state).toBe('pending');
    panel = withAudience(panel, 'Padres');
    expect(publicoStatus(panel)).toMatchObject({ state: 'doing', conclusion: '' });
    for (const [id, name] of [
      ['p', 'Padres'],
      ['a', 'Adultos'],
    ] as const) {
      panel = withSegment(panel, name, id);
      panel = withServe(panel, id, 'r0');
      panel = withServe(withServe(panel, id, 'r1'), id, 'r1');
    }
    expect(publicoStatus(panel)).toEqual({
      state: 'done',
      conclusion: 'Vas a por «Padres»: 1 de 2 rivales que has mirado también va a por ellos.',
      note: '',
    });
    expect(readyCount(panel)).toBe(1);
  });

  it('sin grupos, las quejas de 2 rivales también dan la conclusión', () => {
    const panel = withAudience(withRivals({ bad: 'Tardan' }, { bad: 'Muy lento' }), 'Padres');
    expect(publicoStatus(panel).conclusion).toBe(
      'Vas a por «Padres»; la queja que más se repite de tus rivales es «Tarda» (2 de 2).',
    );
    const loose = withAudience(withRivals({ bad: 'Tardan' }, { bad: 'Nada claro' }), 'Padres');
    expect(publicoStatus(loose).conclusion).toBe(
      'Vas a por «Padres»; una queja de tus rivales es «Tarda» (1 de 2).',
    );
  });

  it('avisa si nadie va a por tu público', () => {
    let panel = withAudience(withRivals({}), 'Mayores');
    for (const [id, name] of [
      ['m', 'Mayores'],
      ['n', 'Niños'],
    ] as const) {
      panel = withServe(withServe(withSegment(panel, name, id), id, 'r0'), id, 'r0');
    }
    expect(publicoStatus(panel).conclusion).toContain('ningún rival de los que has mirado');
  });

  it('propone siempre la siguiente cosa que falta', () => {
    expect(publicoAction({}).go).toBe('competidores');
    let panel = withRivals({}, {});
    expect(publicoAction(panel)).toMatchObject({ tab: 'client', focus: 'pu-me' });
    panel = withAudience(panel, 'A');
    expect(publicoAction(panel)).toMatchObject({ tab: 'who', focus: 'pu-new' });
    panel = withSegment(withSegment(panel, 'A', 'a'), 'B', 'b');
    expect(publicoAction(panel).label).toBe('Marca quién va a por cada grupo');
    for (const id of ['a', 'b']) panel = withServe(withServe(panel, id, 'r0'), id, 'r1');
    expect(publicoAction(panel).tab).toBe('bad');
    panel = withMyRivalChange(panel, 'r0', { bad: 'Caro' });
    expect(publicoAction(panel).label).toBe('Habla con 5 personas');
    for (const answer of ['y', 'y', 'n', 'y'] as const) panel = withTalk(panel, answer);
    expect(publicoAction(panel).label).toBe('Habla con 1 persona más');
    panel = withTalk(panel, 'y');
    expect(publicoAction(panel).go).toBe('precio');
  });

  it('las conversaciones se cuentan y se puede quitar la última', () => {
    let panel = withTalk(withTalk({}, 'y'), 'n');
    expect(talkCount(publicoData(panel).talk)).toEqual({ total: 2, yes: 1 });
    panel = withTalk(panel, 'undo');
    expect(publicoData(panel).talk).toBe('y');
    expect(publicoData(withIdeal(panel, { when: 'hay examen' })).ideal.when).toBe('hay examen');
    expect(interviewText()).toContain('1. ¿Cuándo fue la última vez');
    expect(publicoData({ compite: { publico: { talk: 'yxz', segments: [null, {}] } } })).toMatchObject({
      talk: 'y',
      segments: [],
    });
  });
});

describe('Precio', () => {
  it('limpia cantidades y notas', () => {
    expect(cleanAmount('0')).toBe(0);
    expect(cleanAmount('12,505')).toBe(12.51);
    expect(cleanAmount('')).toBeNull();
    expect(cleanAmount('-3')).toBeNull();
    expect(cleanRating('4,35')).toBe(4.4);
    expect(cleanRating('0')).toBeNull();
    expect(cleanRating('6')).toBeNull();
    expect(priceFromText('0 €')).toEqual({ price: null, billing: 'free' });
    expect(priceFromText('15')).toEqual({ price: 15 });
  });

  it('margen, punto de equilibrio y lo que queda al mes', () => {
    expect(marginOf(25, 10)).toEqual({ profit: 15, pct: 60 });
    expect(marginOf(8, 10)).toEqual({ profit: -2, pct: -25 });
    expect(marginOf(25, null)).toBeNull();
    expect(breakEven(25, 10, 600)).toBe(40);
    expect(breakEven(25, 10, 610)).toBe(41);
    expect(breakEven(10, 10, 600)).toBeNull();
    expect(breakEven(25, 10, null)).toBeNull();
    expect(monthResult(25, 10, 600, 50)).toBe(150);
    expect(monthResult(25, 10, 600, null)).toBeNull();
  });

  it('dice dónde quedas frente a los demás', () => {
    const points = pricePoints(withRivals({ price: 20 }, { price: 30 }, { billing: 'free' }));
    expect(points.map((p) => p.price)).toEqual([20, 30, 0]);
    expect(positionText(25, points)).toBe('más que 2 y menos que 1 de 3 rivales');
    expect(positionText(40, points)).toBe('más que los 3 rivales');
    expect(positionText(30, points)).toBe('tan caro como el más caro de los 3 rivales');
    expect(positionText(5, points.slice(0, 1))).toBe('menos que tu rival');
    const refs = pricePoints(withPrice({}, { refs: [10, 12] }));
    expect(positionText(11, refs)).toBe('más que 1 y menos que 1 de 2 precios apuntados');
  });

  it('ejes, filas y letras de los gráficos', () => {
    expect(axisMax([])).toBe(100);
    expect(axisMax([20, 30])).toBe(40);
    expect(axisMax([90])).toBe(150);
    expect(stepFor(25)).toBe(0.5);
    expect(stepFor(150)).toBe(1);
    expect(lanes([0.1, 0.12, 0.5, 0.11], 0.1)).toEqual([0, 2, 0, 1]);
    expect([
      ...initialsMap([
        { id: 'a', name: 'Academia Sol' },
        { id: 'b', name: 'Alumnos Sí' },
        { id: 'c', name: 'profe' },
      ]).values(),
    ]).toEqual(['AS', 'AS2', 'P']);
    expect(money(19.5, '€/mes')).toBe('19,50 €/mes');
  });

  it('lo que incluye cada uno: solo tú y lo que te falta', () => {
    let panel = withRivals({ billing: 'sub' }, { billing: 'sub' });
    panel = withFeature(withFeature(panel, 'Garantía', 'g'), 'Soporte', 's');
    panel = withFeature(panel, 'garantía', 'x');
    expect(precioData(panel).features.map((f) => f.name)).toEqual(['Garantía', 'Soporte']);
    panel = withHas(panel, 'g', 'me');
    for (const id of ['r0', 'r1']) {
      panel = withHas(withHas(panel, 'g', id), 'g', id); // no
      panel = withHas(panel, 's', id); // sí
    }
    panel = withHas(withHas(panel, 's', 'me'), 's', 'me'); // no
    expect(featureInsights(precioData(panel).features, myRivals(panel))).toEqual({
      onlyYou: ['Garantía'],
      youMissing: ['Soporte'],
    });
    expect(billingSummary(myRivals(panel))).toBe('Suscripción: 2');
    expect(precioData(withoutFeature(panel, 'g')).features).toHaveLength(1);
  });

  it('el mapa solo usa notas apuntadas y señala esquinas buenas vacías', () => {
    let panel = withRivals({ price: 10, rating: 3 }, { price: 20, rating: 4.5 }, { price: 30, rating: 4 });
    expect(priceMap(withRivals({ price: 10 })).points).toEqual([]);
    expect(priceMap(panel).empty).toEqual(['Barato y bien valorado']);
    expect(priceMap(panel)).toMatchObject({ midPrice: 20, midRating: 4, low: 3 });
    panel = withMyRating(withPrice(panel, { v: 15 }), '4,8');
    expect(priceMap(panel).points.at(-1)).toMatchObject({ name: 'Tú (objetivo)', price: 15, rating: 4.8 });
  });

  it('pendiente, en curso y listo con una conclusión clara', () => {
    expect(precioStatus(null).state).toBe('pending');
    let panel = withRivals({ price: 20 }, { price: 30 });
    expect(precioStatus(panel)).toMatchObject({
      state: 'doing',
      note: 'Llevas: 2 precios apuntados. Falta: elegir el tuyo.',
    });
    panel = withPrice(panel, { v: 25 });
    expect(precioStatus(panel).conclusion).toBe('Cobras 25 €: más que 1 y menos que 1 de 2 rivales.');
    panel = withNumbers(panel, { cost: 10 });
    expect(precioStatus(panel).conclusion).toBe(
      'Cobras 25 €: más que 1 y menos que 1 de 2 rivales, y ganas 15 € por venta (60 %).',
    );
    expect(precioStatus(withNumbers(panel, { cost: 27 })).conclusion).toBe(
      'Con 25 € pierdes 2 € en cada venta: sube el precio o baja tus costes.',
    );
    expect(precioStatus(withPrice(withRivals({ price: 20 }), { v: 25 }))).toMatchObject({
      state: 'doing',
      note: 'Llevas: tu precio. Falta: el precio de 1 rival más.',
    });
  });

  it('propone la siguiente cosa que falta', () => {
    expect(precioAction({}).go).toBe('competidores');
    expect(precioAction(withRivals({}, {}))).toMatchObject({ tab: 'offer', focus: 'pr-prices' });
    let panel = withRivals({ price: 20 }, { price: 30 });
    expect(precioAction(panel)).toMatchObject({ tab: 'mine', focus: 'pr-try' });
    panel = withPrice(panel, { v: 25 });
    expect(precioAction(panel).focus).toBe('pr-cost');
    expect(precioAction(withNumbers(panel, { cost: 30 })).label).toBe('Revisa tu precio: así no ganas');
    panel = withNumbers(panel, { cost: 10 });
    expect(precioAction(panel).focus).toBe('pr-new');
    expect(precioAction(withFeature(panel, 'Garantía', 'g')).go).toBe('estrategia');
  });

  it('cuántas ventas hacen falta, con tus números', () => {
    expect(salesAnswer({})).toContain('necesito tu precio');
    const panel = withNumbers(withPrice({}, { v: 25 }), { cost: 10, fixed: 600 });
    expect(salesAnswer(panel)).toBe(
      'Ganas 15 € por venta: con 40 ventas al mes pagas 600 € de gastos fijos.',
    );
  });

  it('guarda lo nuevo sin tocar lo que ya había', () => {
    const before: PanelObject = { idea: { audience: 'Padres', text: 'x' }, compite: { rivals: [1], sel: 2 } };
    const after = withNumbers(withSegment(before, 'A', 'a'), { cost: 5 });
    expect(after['compite']).toMatchObject({ rivals: [1], sel: 2 });
    expect(audienceOf(after)).toBe('Padres');
    expect(priceDecision(after).v).toBeNull();
  });
});

describe('Astro en Público y Precio', () => {
  const ask = (section: 'publico' | 'precio', text: string, panel: PanelObject = {}) =>
    astro.ask({ section, text, panel });

  it('responde con reglas a lo de cada apartado', async () => {
    expect((await ask('publico', '¿Cómo elijo mi público?')).text).toContain('sufre el problema');
    expect((await ask('publico', '¿Qué les pregunto?')).text).toContain('por lo que ya han hecho');
    expect((await ask('precio', '¿Cómo pongo el precio?')).text).toContain('cubra lo que cuesta');
    expect((await ask('precio', '¿Cuántas ventas necesito?')).text).toContain('necesito tu precio');
    expect(await ask('precio', '¿Qué hago ahora?')).toMatchObject({
      text: 'Apunta el precio de 2 competidores.',
      go: true,
    });
  });
});
