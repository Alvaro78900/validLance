import { describe, expect, it } from 'vitest';
import {
  readBrief,
  ranBrief,
  ranFlow,
  withAnalysis,
  withBriefText,
  briefKey,
} from '../../src/domain/compite/brief';
import { summaryLine } from '../../src/domain/project/competitionLine';
import { nicheForRan } from '../../src/domain/compite/niches';
import { overview } from '../../src/domain/compite/overview';
import {
  ME,
  advantages,
  hookIdeas,
  lightsOf,
  mainRival,
  phrase,
  withCriterion,
  withLight,
} from '../../src/domain/compite/express';
import { boardGap, boardOf, withAxis, withPoint } from '../../src/domain/compite/board';
import { priceFromCost, whyOf, withWhy } from '../../src/domain/compite/decide';
import { myRivals, withMyRival } from '../../src/domain/compite/myRivals';
import { audienceSheet, missingData, priceSheet, withSummary } from '../../src/domain/compite/space';

const IDEA =
  'Clases particulares de matemáticas online para alumnos de ESO en Madrid. Mi cliente ideal son padres preocupados por las notas. Cobraría 20 € la hora y puedo invertir 600 €.';

function analyzed() {
  const panel = withBriefText({}, IDEA);
  return withAnalysis(panel, readBrief(panel), briefKey(panel), 1000);
}

describe('pantalla del espacio', () => {
  it('pregunta solo lo que falta, empezando por la idea', () => {
    expect(missingData({}, '', readBrief({}))).toEqual(['idea', 'audience', 'price']);
    const panel = withBriefText({}, IDEA);
    expect(missingData(panel, IDEA, readBrief(panel))).toEqual([]);
  });

  it('un rival que marcas como gratis sale como «Gratis», no como sin publicar', () => {
    const panel = withMyRival(analyzed(), 'Vídeos gratis', 'r1', { price: null, billing: 'free' });
    const ran = ranBrief(panel);
    const flow = ranFlow(panel);
    if (!ran || !flow) throw new Error('sin análisis');
    const mine = priceSheet(panel, ran, flow, nicheForRan(ran), {}).competitors.find(
      (c) => c.origin === 'tuyo',
    );
    expect(mine?.price).toBe('Gratis');
  });

  it('la línea de Tu proyecto solo vale para el análisis guardado', () => {
    const panel = withSummary(analyzed(), { at: 1000, level: 'alta', viab: 60 });
    expect(summaryLine(panel)).toBe('Último análisis: competencia alta · viabilidad 60/100');
    expect(summaryLine(withSummary(panel, { at: 5, level: 'alta', viab: 60 }))).toBe('');
    expect(summaryLine(null)).toBe('');
  });

  it('las fichas no inventan precios ni quejas', () => {
    const panel = analyzed();
    const ran = ranBrief(panel);
    const flow = ranFlow(panel);
    if (!ran || !flow) throw new Error('sin análisis');
    const price = priceSheet(panel, ran, flow, nicheForRan(ran), {});
    expect(price.yours).toBeNull();
    expect(price.verdict).toBeNull();
    expect(price.why).not.toBe('');
    for (const c of price.competitors) expect(c.name).not.toBe('');
    const audience = audienceSheet(panel, ran, flow);
    expect(audience.profiles.length).toBeGreaterThan(0);
    expect(audience.weakMine).toEqual([]);
    for (const u of audience.unattended) expect(u.dispute).toBe('bajo');
  });
});

describe('visión general', () => {
  it('cuatro medidas y jugadas con su herramienta', () => {
    const panel = analyzed();
    const ran = ranBrief(panel);
    const flow = ranFlow(panel);
    if (!ran || !flow) throw new Error('sin análisis');
    const o = overview(panel, ran, flow, nicheForRan(ran));
    expect(o.gauges.map((g) => g.title)).toEqual(['Competencia', 'Viabilidad', 'Mercado', 'Rivales']);
    for (const g of o.gauges) expect(g.value).not.toBe('');
    expect(o.moves.map((m) => m.area)).toContain('Precio');
    for (const m of o.moves) expect(m.why).not.toBe('');
  });
});

describe('análisis exprés', () => {
  const rival = (id: string, bad = '', type = '') => ({ id, name: `R${id}`, bad, type, billing: '' });
  const panel = { compite: { sheet: [rival('1', 'Tardan mucho en contestar', 'direct'), rival('2')] } };

  it('el semáforo marca donde ganas solo si algún rival está valorado y ninguno en verde', () => {
    let p = withCriterion(panel, 'Precio');
    p = withLight(p, 'Precio', ME, 'g');
    expect(advantages(lightsOf(p), myRivals(p))).toEqual([]);
    p = withLight(p, 'Precio', '1', 'r');
    expect(advantages(lightsOf(p), myRivals(p))).toEqual(['Precio']);
    p = withLight(p, 'Precio', '2', 'g');
    expect(advantages(lightsOf(p), myRivals(p))).toEqual([]);
    // Pulsar el mismo color lo quita.
    expect(lightsOf(withLight(p, 'Precio', '2', 'g')).marks['Precio']).toEqual({ [ME]: 'g', '1': 'r' });
  });

  it('no pasa de cinco criterios', () => {
    let p = {} as ReturnType<typeof withCriterion>;
    for (const c of ['a', 'b', 'c', 'd', 'e', 'f']) p = withCriterion(p, c);
    expect(lightsOf(p).criteria).toHaveLength(5);
  });

  it('las ideas salen de las quejas y sin quejas no hay ideas', () => {
    expect(hookIdeas(myRivals(panel)).length).toBeGreaterThanOrEqual(2);
    expect(hookIdeas(myRivals({ compite: { sheet: [rival('9')] } }))).toEqual([]);
  });

  it('la frase solo sale cuando está todo, y dice lo que falta', () => {
    const r = mainRival(myRivals(panel), '');
    expect(phrase(r, '', '').text).toBe('');
    expect(phrase(r, '', '').missing).toHaveLength(2);
    expect(phrase(r, 'Rapidez', 'Respuesta el mismo día.').text).toBe(
      'Frente a R1, nuestro hueco está en rapidez, resolviendo «tardan mucho en contestar» mediante respuesta el mismo día.',
    );
  });
});

describe('mapa de dos ejes', () => {
  it('solo hay hueco si nadie más está en tu zona; cambiar un eje vacía las fichas', () => {
    let p = withAxis({}, 'x', 'Rapidez');
    p = withAxis(p, 'y', 'Precio');
    p = withPoint(p, 'me', { x: 130, y: 20 });
    expect(boardOf(p).points['me']).toEqual({ x: 100, y: 20 });
    expect(boardGap(boardOf(p), 'me', ['1'])).toBe('');
    p = withPoint(p, '1', { x: 20, y: 80 });
    expect(boardGap(boardOf(p), 'me', ['1'])).toBe('más rapidez y menos precio');
    expect(boardGap(boardOf(withPoint(p, '1', { x: 90, y: 10 })), 'me', ['1'])).toBe('');
    expect(boardOf(withAxis(p, 'x', 'Calidad')).points).toEqual({});
  });
});

describe('decidir precio y público', () => {
  it('saca un precio del coste y el margen, o nada si faltan datos', () => {
    expect(priceFromCost('10', '50')).toBe(20);
    expect(priceFromCost('7,5', '0')).toBe(7.5);
    expect(priceFromCost('10', '')).toBeNull();
    expect(priceFromCost('', '30')).toBeNull();
    expect(priceFromCost('10', '95')).toBeNull();
  });

  it('guarda el porqué de cada decisión por separado', () => {
    const p = withWhy(withWhy({}, 'price', 'a'), 'audience', 'b');
    expect([whyOf(p, 'price'), whyOf(p, 'audience')]).toEqual(['a', 'b']);
  });
});
