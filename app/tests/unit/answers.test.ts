import { describe, expect, it } from 'vitest';
import type { PanelObject } from '../../src/classic/panel';
import {
  answeredCount,
  answers,
  faceToFace,
  headline,
  nextStep,
  starHints,
} from '../../src/domain/compite/answers';
import { dafo } from '../../src/domain/compite/estrategia';

const rival = (id: string, name: string, more: Record<string, unknown> = {}) => ({ id, name, ...more });
const withSheet = (
  sheet: readonly unknown[],
  more: PanelObject = {},
  compite: PanelObject = {},
): PanelObject => ({
  ...more,
  compite: { ...compite, sheet },
});
const text = (panel: PanelObject | null, id: string) => answers(panel).find((a) => a.id === id);

const THREE = [
  rival('a', 'Uno', { type: 'direct', price: 24, good: 'Rápidos', bad: 'Tarda mucho' }),
  rival('b', 'Dos', { type: 'direct', price: 39, bad: 'Tardan en contestar' }),
  rival('c', 'Tres', { type: 'substitute', billing: 'free' }),
];

describe('el análisis en claro', () => {
  it('sin datos no inventa nada: 4 preguntas pendientes y un primer paso', () => {
    for (const a of answers(null)) {
      expect(a.text, a.id).toBe('');
      expect(a.missing, a.id).not.toBe('');
      expect(a.state, a.id).toBe('pending');
    }
    expect(headline(null)).toBe('Aún no has apuntado contra quién compites.');
    expect(faceToFace(null)).toEqual([]);
    expect(nextStep(null)).toEqual({
      section: 'competidores',
      label: 'Añade tu primer competidor',
      ready: false,
    });
    expect(starHints(null)).toEqual({ audience: 'A quién le vendes', price: 'Dónde te colocas' });
  });

  it('resume cuántos son, lo que cobran y la queja que se repite', () => {
    expect(headline(withSheet(THREE))).toBe(
      'Compites con 3. Cobran desde gratis hasta 39 €. «Tarda» es la queja que más se repite (2 de 2).',
    );
    // Una queja suelta no «se repite».
    expect(headline(withSheet([rival('a', 'Uno', { price: 20, bad: 'Tarda' })]))).toBe(
      'Compites con 1. Cobran 20 €.',
    );
  });

  it('cada respuesta lleva el dato y lo que falta', () => {
    const panel = withSheet(THREE, { idea: { audience: 'padres de ESO.' } });
    expect(text(panel, 'competidores')).toMatchObject({
      text: 'Uno, Dos y Tres.',
      missing: '',
      state: 'done',
    });
    expect(text(panel, 'publico')).toMatchObject({ text: 'Padres de ESO.', state: 'done' });
    expect(text(panel, 'precio')).toMatchObject({
      text: 'Ellos cobran desde gratis hasta 39 €.',
      missing: 'Falta: elegir el tuyo.',
    });
    expect(answeredCount(panel)).toBe(2);
    expect(nextStep(panel)).toMatchObject({ section: 'precio', label: 'Prueba un precio y quédate con uno' });
    const priced = withSheet(THREE, {}, { price: { v: 30, u: '€' } });
    expect(text(priced, 'precio')?.text).toBe('30 €: más que 2 y menos que 1 de 3 rivales.');
    expect(starHints(priced).price).toBe('Tú: 30\u00a0€');
  });

  it('si lo que falta está en otro apartado, manda directamente a ese', () => {
    const typed = ['a', 'b', 'c'].map((id) => rival(id, id, { type: 'direct', bad: 'Tarda' }));
    const step = nextStep(withSheet(typed, { idea: { audience: 'Padres' } }));
    expect(step).toMatchObject({ section: 'precio', label: 'Apunta cuánto cobran tus rivales' });
  });

  it('tú y ellos: del más barato al más caro, y sin precio al final', () => {
    const sheet = [...THREE, rival('d', 'Sin nada')];
    expect(faceToFace(withSheet(sheet)).map((r) => [r.name, r.price])).toEqual([
      ['Tú', ''],
      ['Tres', 'Gratis'],
      ['Uno', '24 €'],
      ['Dos', '39 €'],
      ['Sin nada', ''],
    ]);
    const mine = faceToFace(withSheet(sheet, {}, { price: { v: 30, u: '€' }, edge: 'Clases el mismo día' }));
    expect(mine.map((r) => r.name)).toEqual(['Tres', 'Uno', 'Tú', 'Dos', 'Sin nada']);
    expect(mine.find((r) => r.me)?.good).toBe('Clases el mismo día');
    expect(mine.find((r) => r.id === 'a')).toMatchObject({ good: 'Rápidos', bad: 'Tarda mucho' });
  });

  it('las quejas marcadas con un toque también cuentan', () => {
    const row = faceToFace(withSheet([rival('a', 'Uno', { themes: ['slow', 'price'] })])).find((r) => !r.me);
    expect(row?.bad).toBe('Tarda, Caro o cobros sorpresa');
  });

  it('si ninguna queja se repite, propone igualmente con lo que hay', () => {
    const panel = withSheet([
      rival('a', 'Uno', { bad: 'Tarda' }),
      rival('b', 'Dos', { bad: 'Es caro' }),
      rival('c', 'Tres', { bad: 'Nada especial' }),
    ]);
    const found = dafo(panel).filter((i) => i.q === 'o');
    expect(found.map((i) => i.short)).toEqual(['Quejas: tarda', 'Quejas: caro o cobros sorpresa']);
    expect(found[0]?.text).toBe('1 de 3 rivales con quejas apuntadas: «Tarda».');
  });
});
