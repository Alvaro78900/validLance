import { describe, expect, it } from 'vitest';
import type { PanelObject } from '../../src/classic/panel';
import {
  battlecard,
  dafo,
  listNames,
  mapBoard,
  matrix,
  nextAxes,
  strategyAction,
  strategyData,
  strategyStatus,
  withAllShown,
  withOwn,
  withPlay,
  withPlayToggled,
  withReply,
  withoutItem,
  withoutPlay,
} from '../../src/domain/compite/estrategia';

const rival = (id: string, name: string, extra: object = {}) => ({
  id,
  name,
  price: null,
  good: '',
  bad: '',
  web: '',
  type: 'direct',
  billing: '',
  ...extra,
});

const base: PanelObject = {
  compite: {
    price: { v: 25, u: '€/h', refs: [] },
    precio: {
      cost: 5,
      features: [
        { id: 'f1', name: 'Clase de prueba', has: { me: 'y', a: 'n', b: 'n' } },
        { id: 'f2', name: 'Material', has: { me: 'n', a: 'y', b: 'y' } },
      ],
    },
    sheet: [
      rival('a', 'Academia Sol', { price: 30, bad: 'Tardan en contestar', rating: 4.6, size: 'large' }),
      rival('b', 'Profe Online', { price: 12, billing: 'sub', themes: ['slow'], promo: 'Primer mes gratis' }),
    ],
  },
};

const ids = (panel: PanelObject) => dafo(panel).map((i) => i.id.split(':')[0]);

describe('diagnóstico (DAFO)', () => {
  it('sale de tus datos, cada punto en su caja', () => {
    const items = dafo(base);
    const in_ = (q: string) => items.filter((i) => i.q === q).map((i) => i.key);
    expect(in_('f')).toEqual(['f-feat', 'f-margin']);
    expect(in_('d')).toEqual(['d-feat']);
    expect(in_('o')).toEqual(['o-theme:slow']);
    expect(in_('a')).toEqual(['a-cheap', 'a-big', 'a-rating', 'a-promo']);
    const gaps = items.find((i) => i.key === 'o-theme:slow');
    expect(gaps?.text).toContain('2 de 2 rivales');
  });

  it('no inventa nada si no hay datos', () => {
    expect(dafo({})).toEqual([]);
    expect(dafo({ compite: { sheet: [rival('a', 'A')] } })).toEqual([]);
  });

  it('quitas un punto y puedes recuperarlo; los tuyos se añaden y se borran', () => {
    const [first] = dafo(base);
    if (!first) throw new Error('sin puntos');
    const hidden = withoutItem(base, first);
    expect(ids(hidden)).not.toContain(first.id.split(':')[0]);
    expect(ids(withAllShown(hidden))).toContain(first.id.split(':')[0]);
    const mine = withOwn(base, 'o', '  Hay colegios cerca ', 'x1');
    const own = dafo(mine).find((i) => i.own);
    expect(own).toMatchObject({ q: 'o', text: 'Hay colegios cerca', origin: 'Lo has escrito tú' });
    expect(dafo(withoutItem(mine, { id: own?.id ?? '', own: true })).some((i) => i.own)).toBe(false);
    expect(withOwn(mine, 'o', 'hay colegios cerca', 'x2')).toBe(mine);
  });

  it('nombres en una frase', () => {
    expect(listNames(['A'])).toBe('A');
    expect(listNames(['A', 'Irene'])).toBe('A e Irene');
    expect(listNames(['A', 'B', 'C'])).toBe('A, B y C');
    expect(listNames(['A', 'B', 'C', 'D'])).toBe('A, B y 2 más');
  });
});

describe('tu plan', () => {
  const plan = ['uno', 'dos', 'tres'].reduce<PanelObject>(
    (p, text, i) => withPlay(p, { text }, `p${String(i)}`),
    base,
  );

  it('como mucho 3 acciones, sin repetir', () => {
    expect(strategyData(plan).plays.map((p) => p.text)).toEqual(['uno', 'dos', 'tres']);
    expect(withPlay(plan, { text: 'cuatro' }, 'p4')).toBe(plan);
    expect(strategyData(withoutPlay(plan, 'p1')).plays).toHaveLength(2);
    const keyed = withPlay(base, { text: 'x', key: 'a-big' }, 'k');
    expect(withPlay(keyed, { text: 'y', key: 'a-big' }, 'k2')).toBe(keyed);
  });

  it('queda listo con 3 acciones y un rival, y dice el siguiente paso', () => {
    expect(strategyStatus(base).state).toBe('pending');
    expect(strategyStatus(withPlay(base, { text: 'uno' }, 'p0'))).toMatchObject({
      state: 'doing',
      note: 'Llevas 1 de 3 acciones.',
    });
    expect(strategyStatus(plan).conclusion).toBe('Tu siguiente paso: uno.');
    const one = withPlayToggled(plan, 'p0');
    expect(strategyStatus(one).conclusion).toBe('Tu siguiente paso: dos.');
    const noRivals = withPlay({}, { text: 'uno' }, 'p0');
    expect(strategyStatus(noRivals).state).toBe('doing');
  });

  it('la acción de abajo sigue el orden', () => {
    expect(strategyAction({}).go).toBe('competidores');
    expect(strategyAction({ compite: { sheet: [rival('a', 'A')] } }).go).toBe('publico');
    expect(strategyAction(base).label).toBe('Elige tu acción 1 de 3');
    expect(strategyAction(plan).label).toBe('Ir a mi siguiente paso');
  });
});

describe('comparativa y argumentos', () => {
  it('tú primero y marca quién queda mejor', () => {
    const table = matrix(base);
    expect(table.columns.map((c) => c.sign)).toEqual(['Tú', 'AS', 'PO']);
    const price = table.rows.find((r) => r.id === 'price')?.cells;
    expect(price?.map((c) => [c.text, c.best])).toEqual([
      ['25 €/h', false],
      ['30 €', false],
      ['12 €', true],
    ]);
    const complaints = table.rows.find((r) => r.id === 'complaints')?.cells;
    expect(complaints?.map((c) => c.text)).toEqual(['', 'Tarda +1', 'Tarda']);
    expect(complaints?.some((c) => c.best)).toBe(false);
    expect(matrix({}).rows).toEqual([]);
  });

  it('frases solo con tus datos y en qué te gana', () => {
    const card = battlecard(base, 'a');
    expect(card.say).toEqual([
      'Te damos un plazo claro y lo cumplimos.',
      'Te contesta una persona, y pronto.',
      'Con nosotros tienes Clase de prueba.',
    ]);
    expect(card.watch).toEqual([
      'Le puntúan con un 4,6.',
      'Incluye Material y tú no.',
      'Es una empresa grande.',
    ]);
    expect(battlecard(base, 'zz')).toEqual({ say: [], watch: [] });
    expect(strategyData(withReply(base, 'a', ' Hola ')).replies).toEqual({ a: 'Hola' });
    expect(strategyData(withReply(withReply(base, 'a', 'x'), 'a', '')).replies).toEqual({});
  });
});

describe('mapa', () => {
  it('toca 2 criterios: horizontal y vertical; repetir quita', () => {
    const empty = { x: '', y: '', points: {} };
    expect(nextAxes(empty, 'Precio')).toEqual({ x: 'Precio', y: '' });
    expect(nextAxes({ ...empty, x: 'Precio' }, 'Rapidez')).toEqual({ x: 'Precio', y: 'Rapidez' });
    expect(nextAxes({ ...empty, x: 'Precio', y: 'Rapidez' }, 'Precio')).toEqual({ x: '', y: 'Rapidez' });
  });

  it('en el eje «Precio» la posición sale del precio apuntado', () => {
    const panel: PanelObject = {
      compite: {
        ...(base['compite'] as object),
        board: { x: 'Precio', y: 'Rapidez', points: { me: { x: 0, y: 80 }, a: { x: 0, y: 20 } } },
      },
    };
    const { points } = mapBoard(panel);
    expect(points['me']?.y).toBe(80);
    expect(points['a']?.x).toBeGreaterThan(points['me']?.x ?? 100);
    // El centro es el precio del medio de tus rivales (21 €): tú cobras 25 € (más) y uno 30 € (más aún).
    expect(points['me']?.x).toBeGreaterThan(50);
  });
});
