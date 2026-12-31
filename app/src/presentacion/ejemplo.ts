import { briefKey, readBrief, withAnalysis } from '../domain/compite/brief';

/** Proyecto inventado para la presentación y la muestra: su nombre lo dice, y nunca se mezcla con el tuyo. */
const rival = (id: string, name: string, price: number, good: string, bad: string) => ({
  id,
  name,
  price,
  good,
  bad,
  type: 'direct',
  billing: 'sub',
});

const panel = {
  ver: 5,
  view: 'hub',
  mdl: { id: 'saas' },
  idea: {
    name: 'Ejemplo: Café en bici',
    pitch: 'Café de especialidad repartido en bici a oficinas del centro',
    audience: 'Oficinas del centro',
    sector: 'hosteleria',
  },
  me: {
    v: 1,
    name: 'Ejemplo',
    occ: 'est',
    res: ['nov', 'red'],
    goal: 'validar',
    hours: 6,
    when: ['tar'],
    cap: 'c1',
    done: 1,
  },
  route: { done: { talk: 1, compete: 1 } },
  compite: {
    ran: { at: 1 },
    sheet: [
      rival('r1', 'Tostador Uno (ejemplo)', 24, 'Café muy bueno', 'Tarda en llegar'),
      rival('r2', 'Máquinas Dos (ejemplo)', 39, 'Todo incluido', 'Café flojo'),
      rival('r3', 'Cafetería Tres (ejemplo)', 18, '', 'No reparte'),
      rival('r4', 'Cápsulas Cuatro (ejemplo)', 30, 'Fácil', ''),
    ],
  },
  valida: { seen: { 1: 1, 2: 1 }, res: { V: 120, R: 18, E: 9 } },
  lanza: { biz: 'autonomo', status: {} },
};

/** Con el análisis hecho de verdad por la app, como si lo acabaras de lanzar. */
const analyzed = withAnalysis(panel, readBrief(panel), briefKey(panel), Date.now());

export const EXAMPLE: Record<string, string> = { lv_panel_v1: JSON.stringify(analyzed) };
