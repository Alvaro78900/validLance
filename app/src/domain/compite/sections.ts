/**
 * Los 9 apartados del análisis: qué pregunta responde cada uno, cuáles son esenciales y en qué estado
 * están. Los que aún no tienen su gráfico y su conclusión nunca salen como «Listo». Funciones puras.
 */
import type { PanelObject } from '../../classic/panel';
import { recordAt } from '../../classic/state';
import { boardOf } from './board';
import { competitorsStatus, type SectionStatus } from './competitors';
import { audienceOf, priceDecision } from './decisions';
import { lightsOf, phraseOf } from './express';
import { edgeOf, myRivals } from './myRivals';
import { SECTION_IDS, type SectionId } from './sectionIds';

export interface SectionDef {
  readonly id: SectionId;
  readonly name: string;
  readonly question: string;
  readonly essential: boolean;
  /** «¿Qué es esto?», en dos frases. */
  readonly what: string;
  /** Todavía sin gráfico ni conclusión: enseña las herramientas que ya había. */
  readonly building: boolean;
}

const BY_ID: Readonly<Record<SectionId, Omit<SectionDef, 'id'>>> = {
  competidores: {
    name: 'Competidores',
    question: '¿Contra quién compites?',
    essential: true,
    building: false,
    what: 'Son quienes ya resuelven el problema de tu cliente: los que venden lo mismo, los que lo resuelven de otra forma y lo que hace si no compra a nadie. Saber quiénes son te dice con qué te van a comparar.',
  },
  mercado: {
    name: 'Mercado',
    question: '¿Es un buen sitio para entrar?',
    essential: false,
    building: true,
    what: 'Mide cuánto dinero se mueve y qué fuerzas te aprietan: rivales, clientes, proveedores, sustitutos y los que puedan llegar. Sirve para saber si merece la pena entrar.',
  },
  publico: {
    name: 'Público',
    question: '¿A quién venden y qué queda sin atender?',
    essential: true,
    building: true,
    what: 'Junta a los clientes por lo que necesitan y elige a cuál vas a servir primero. Las quejas sobre los demás te dicen qué está sin resolver.',
  },
  precio: {
    name: 'Precio',
    question: '¿Cuánto cobran y dónde te colocas?',
    essential: true,
    building: true,
    what: 'Compara lo que cobran los demás y lo que incluyen con lo que tú puedes ofrecer. Tu precio tiene que cubrir tus costes y tener sentido al lado de los suyos.',
  },
  producto: {
    name: 'Producto',
    question: '¿En qué eres distinto?',
    essential: false,
    building: true,
    what: 'Compara punto por punto lo que le importa a tu cliente. Donde tú ganas y a él le importa, ahí está tu diferencia.',
  },
  marketing: {
    name: 'Marketing y anuncios',
    question: '¿Cómo consiguen clientes?',
    essential: false,
    building: true,
    what: 'Mira por dónde llegan los clientes de tus rivales: anuncios, redes o recomendaciones. Así eliges dónde dar a conocer lo tuyo.',
  },
  web: {
    name: 'Web y buscadores',
    question: '¿Cómo los encuentran?',
    essential: false,
    building: true,
    what: 'Mira qué escribe tu cliente en Google y quién sale primero. Si tú no sales, para él no existes.',
  },
  opiniones: {
    name: 'Opiniones',
    question: '¿Qué dicen sus clientes?',
    essential: false,
    building: true,
    what: 'Lee lo que más se repite en las reseñas de tus rivales, a favor y en contra. Cada queja repetida es una oportunidad.',
  },
  estrategia: {
    name: 'Estrategia',
    question: '¿Cómo les ganas?',
    essential: true,
    building: true,
    what: 'Junta lo de los otros apartados: tus puntos fuertes y flojos, las oportunidades y los peligros. Y lo convierte en 3 acciones.',
  },
};

export const SECTIONS: readonly SectionDef[] = SECTION_IDS.map((id) => ({ id, ...BY_ID[id] }));
export const sectionDef = (id: SectionId): SectionDef => ({ id, ...BY_ID[id] });
export const sectionNumber = (id: SectionId): number => SECTION_IDS.indexOf(id) + 1;

const doing = (note: string): SectionStatus => ({ state: 'doing', conclusion: '', note });
const pending = (note: string): SectionStatus => ({ state: 'pending', conclusion: '', note });

/** Lo que ya has puesto de un apartado en construcción (nunca «Listo» todavía). */
function partial(id: Exclude<SectionId, 'competidores'>, panel: PanelObject): SectionStatus {
  const compite = recordAt(panel, 'compite');
  const rivals = myRivals(panel);
  const count = (n: number) => `${String(n)} ${n === 1 ? 'rival' : 'rivales'}`;
  switch (id) {
    case 'publico': {
      if (audienceOf(panel)) return doing('Llevas: tu público elegido.');
      return pending('Falta: elegir tu público.');
    }
    case 'precio': {
      const price = priceDecision(panel);
      if (price.v !== null) return doing('Llevas: tu precio.');
      const priced = rivals.filter((r) => r.price !== null).length + price.refs.length;
      if (priced) return doing(`Llevas: ${String(priced)} precios apuntados.`);
      return pending('Falta: tu precio y los de tus rivales.');
    }
    case 'producto': {
      const marks = lightsOf(panel).criteria.length;
      const adopted = Object.values(recordAt(compite, 'adopt')).filter(Boolean).length;
      if (marks || adopted || edgeOf(panel)) return doing('Llevas: parte de tu diferencia.');
      return pending('Falta: decir en qué eres distinto.');
    }
    case 'opiniones': {
      const noted = rivals.filter((r) => r.bad.trim() || r.good.trim()).length;
      if (noted) return doing(`Llevas: opiniones de ${count(noted)}.`);
      return pending('Falta: apuntar lo que dicen sus reseñas.');
    }
    case 'estrategia': {
      const starred = Object.values(recordAt(compite, 'star')).filter(Boolean).length;
      const road = Object.values(recordAt(compite, 'road')).filter(Boolean).length;
      if (phraseOf(panel) || starred || road || Object.keys(boardOf(panel).points).length)
        return doing('Llevas: parte de tu estrategia.');
      return pending('Falta: tu frase y 3 acciones.');
    }
    case 'mercado': {
      const mkt = recordAt(compite, 'mkt');
      if (typeof mkt['geo'] === 'number' || typeof mkt['seg'] === 'number')
        return doing('Llevas: tu tamaño de mercado ajustado.');
      return pending('Falta: las 5 fuerzas del mercado.');
    }
    case 'marketing':
      return pending('Falta: por dónde consiguen clientes.');
    case 'web':
      return pending('Falta: cómo los encuentran en Google.');
  }
}

export function sectionStatus(id: SectionId, panel: PanelObject | null): SectionStatus {
  const data = panel ?? {};
  return id === 'competidores' ? competitorsStatus(myRivals(data)) : partial(id, data);
}

export const readyCount = (panel: PanelObject | null): number =>
  SECTION_IDS.filter((id) => sectionStatus(id, panel).state === 'done').length;

/** El siguiente apartado esencial sin terminar (la «Ruta esencial»: 1, 3, 4 y 9), o `null`. */
export function nextEssential(panel: PanelObject | null): SectionDef | null {
  return SECTIONS.find((s) => s.essential && sectionStatus(s.id, panel).state !== 'done') ?? null;
}
