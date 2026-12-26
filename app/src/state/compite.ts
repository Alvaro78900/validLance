/**
 * Acciones de Compite sobre los datos compartidos con la clásica, con copia previa y «Deshacer».
 * La lógica (qué cambia) está en `domain/compite/brief.ts`; aquí solo se escribe.
 */
import {
  briefKey,
  ranBrief,
  ranFlow,
  readBrief,
  withAdjust,
  withAnalysis,
  withAutoAdjust,
  withBriefText,
  withCancelEdit,
  withMarketAdjust,
  type BriefAdjust,
} from '../domain/compite/brief';
import {
  rivalId,
  withRival,
  withRivalChange,
  withSelected,
  withToggled,
  withoutRival,
  type ChoiceList,
  type NewRival,
  type RivalChange,
} from '../domain/compite/choices';
import { withAudience, withPrice, type PriceChange } from '../domain/compite/decisions';
import {
  withEdge,
  withMyRival,
  withMyRivalChange,
  withoutMyRival,
  type MyRivalChange,
} from '../domain/compite/myRivals';
import { withWhy, type Decision } from '../domain/compite/decide';
import {
  withAllShown,
  withOwn,
  withPlay,
  withPlayToggled,
  withReply,
  withoutItem,
  withoutPlay,
  type Item,
  type Quadrant,
} from '../domain/compite/estrategia';
import {
  withSegment,
  withServe,
  withIdeal,
  withTalk,
  withoutSegment,
  type Ideal,
  type Serve,
} from '../domain/compite/publico';
import {
  withFeature,
  withHas,
  withMyPromo,
  withMyRating,
  withNumbers,
  withoutFeature,
  type NumbersChange,
} from '../domain/compite/precio';
import { withAxis, withMove, withPoint, type Point } from '../domain/compite/board';
import { withCriterion, withLight, withPhrase, withPromise, type Light } from '../domain/compite/express';
import type { MarketAdjust } from '../domain/compite/market';
import { analyzeCompetition } from '../domain/compite/competition';
import { nicheForRan } from '../domain/compite/niches';
import { withSummary } from '../domain/compite/space';
import type { PanelObject } from '../classic/panel';
import { fromPanel, writeClassic } from './classic';

/** Guarda lo que escribes en la ficha (cambio pequeño: sin aviso y sin una copia nueva cada vez). */
export function saveBriefText(text: string): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => withBriefText(panel, text)),
    { done: '', where: 'guardar tu idea en Compite', small: true },
  );
}

export function saveAdjust(change: BriefAdjust): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => withAdjust(panel, change)),
    { done: '', where: 'guardar un ajuste de Compite', small: true },
  );
}

export function resetAdjust(): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => withAutoAdjust(panel)),
    { done: 'Todo vuelve a ser automático.', where: 'volver a todo automático' },
  );
}

/** «Descartar cambios»: vuelve a la idea y los ajustes del último análisis. */
export function discardEdit(): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => withCancelEdit(panel)),
    { done: '', where: 'descartar los cambios de la idea', small: true },
  );
}

/**
 * Guarda el análisis. La lectura y la huella se calculan con tus datos de JUSTO antes de escribir,
 * para que el informe guardado corresponda a lo que hay.
 */
export function saveAnalysis(viability: number, now: Date = new Date(), quiet = false): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => {
      const next = withAnalysis(panel, readBrief(panel), briefKey(panel), now.getTime());
      // Resumen para la tarjeta «Competencia» de Tu proyecto (la clásica lo conserva y no lo usa).
      const ran = ranBrief(next);
      const flow = ranFlow(next);
      if (!ran || !flow) return next;
      const { level } = analyzeCompetition(flow, nicheForRan(ran));
      return withSummary(next, { at: now.getTime(), level, viab: flow.rep.viab });
    }),
    {
      // El mismo aviso que la clásica (sin aviso cuando se actualiza solo mientras escribes).
      done: quiet ? '' : `Análisis listo: viabilidad ${String(viability)} sobre 100`,
      where: 'guardar el análisis de Compite',
      ...(quiet ? { small: true } : {}),
    },
  );
}

/** Un deslizador del mercado (cambio pequeño, sin aviso). */
export function saveMarket(change: MarketAdjust): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => withMarketAdjust(panel, change)),
    { done: '', where: 'guardar el ajuste del mercado', small: true },
  );
}

/** «Volver a los valores calculados» (el mismo aviso que la clásica, con «Deshacer»). */
export function resetMarket(): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => withMarketAdjust(panel, { geo: null, seg: null })),
    { done: 'Valores calculados restaurados', where: 'volver a los valores calculados del mercado' },
  );
}

const CHOICE_WHERE: Readonly<Record<ChoiceList, string>> = {
  road: 'marcar un hito del plan',
  star: 'marcar una prioridad',
  adopt: 'aplicar una propuesta',
};

/** Marca o desmarca un hito, una prioridad o una propuesta (cambio pequeño; el aviso lo pone quien llama). */
export function toggleChoice(list: ChoiceList, id: string, done = ''): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => withToggled(panel, list, id)),
    { done, where: CHOICE_WHERE[list], small: !done },
  );
}

/** Pulsar un círculo del mapa. */
export function selectRival(id: string): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => withSelected(panel, id)),
    { done: '', where: 'elegir un competidor del mapa', small: true },
  );
}

/** Añadir tu competidor al mapa (el mismo aviso que la clásica). */
export function addRival(rival: NewRival): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => withRival(panel, rival, rivalId())),
    { done: 'Añadido al mapa', where: 'añadir un competidor al mapa' },
  );
}

export function removeRival(id: string, name: string): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => withoutRival(panel, id)),
    { done: `«${name}» quitado del mapa`, where: 'quitar un competidor del mapa' },
  );
}

/** Recolocar uno de tus competidores (cambio pequeño, sin aviso). */
export function moveRival(id: string, change: RivalChange): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => withRivalChange(panel, id, change)),
    { done: '', where: 'recolocar un competidor del mapa', small: true },
  );
}

/** Tu precio, su unidad o los precios de tu competencia que apuntas (cambio pequeño, sin aviso). */
export function savePrice(change: PriceChange): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => withPrice(panel, change)),
    { done: '', where: 'guardar tu precio', small: true },
  );
}

/** Tu público objetivo (`idea.audience`). `done`: el aviso, si lo eliges de la lista. */
export function saveAudience(text: string, done = ''): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => withAudience(panel, text)),
    { done, where: 'guardar tu público', small: !done },
  );
}

/** Tus fichas de competidores (`compite.sheet`). `extra`: lo que ya se sabe, con su fuente. */
export function addMyRival(name: string, extra: MyRivalChange = {}, id = rivalId()): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => withMyRival(panel, name, id, extra)),
    { done: 'Competidor añadido', where: 'añadir un competidor' },
  );
}

export function changeMyRival(id: string, change: MyRivalChange): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => withMyRivalChange(panel, id, change)),
    { done: '', where: 'guardar la ficha de un competidor', small: true },
  );
}

export function removeMyRival(id: string, name: string): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => withoutMyRival(panel, id)),
    { done: `«${name}» quitado`, where: 'quitar un competidor' },
  );
}

export function saveEdge(value: string): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => withEdge(panel, value)),
    { done: '', where: 'guardar tu diferencia', small: true },
  );
}

export function toggleCriterion(name: string): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => withCriterion(panel, name)),
    { done: '', where: 'elegir un criterio del semáforo', small: true },
  );
}

export function setLight(criterion: string, who: string, light: Light): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => withLight(panel, criterion, who, light)),
    { done: '', where: 'marcar el semáforo', small: true },
  );
}

export function savePromise(value: string): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => withPromise(panel, value)),
    { done: '', where: 'guardar tu propuesta', small: true },
  );
}

export function savePhrase(value: string): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => withPhrase(panel, value)),
    { done: 'Frase guardada en tu proyecto', where: 'guardar tu frase' },
  );
}

export function setAxis(axis: 'x' | 'y', name: string): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => withAxis(panel, axis, name)),
    { done: '', where: 'elegir un eje del mapa', small: true },
  );
}

export function placeOnBoard(id: string, point: Point): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => withPoint(panel, id, point)),
    { done: '', where: 'colocar una ficha en el mapa', small: true },
  );
}

export function nudgeOnBoard(id: string, dx: number, dy: number): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => withMove(panel, id, dx, dy)),
    { done: '', where: 'mover una ficha en el mapa', small: true },
  );
}

export function saveWhy(decision: Decision, text: string): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => withWhy(panel, decision, text)),
    { done: '', where: 'guardar por qué lo decides', small: true },
  );
}

/** Un cambio pequeño de Público o de Precio: se guarda sin aviso. */
const quiet = (change: (panel: PanelObject) => PanelObject, where: string): Promise<boolean> =>
  writeClassic(fromPanel(change), { done: '', where, small: true });

export const addSegment = (name: string, id = rivalId()): Promise<boolean> =>
  quiet((panel) => withSegment(panel, name, id), 'añadir un grupo de clientes');

export const removeSegment = (id: string, name: string): Promise<boolean> =>
  writeClassic(
    fromPanel((panel) => withoutSegment(panel, id)),
    { done: `«${name}» quitado`, where: 'quitar un grupo de clientes' },
  );

export const cycleServe = (segmentId: string, rival: string): Promise<boolean> =>
  quiet((panel) => withServe(panel, segmentId, rival), 'marcar quién va a por un grupo');

export const saveIdeal = (change: Partial<Ideal>): Promise<boolean> =>
  quiet((panel) => withIdeal(panel, change), 'guardar tu cliente ideal');

export const addTalk = (answer: Serve | 'undo'): Promise<boolean> =>
  quiet((panel) => withTalk(panel, answer), 'apuntar una conversación');

export const saveNumbers = (change: NumbersChange): Promise<boolean> =>
  quiet((panel) => withNumbers(panel, change), 'guardar tus números');

export const addFeature = (name: string, id = rivalId()): Promise<boolean> =>
  quiet((panel) => withFeature(panel, name, id), 'añadir algo que se incluye');

export const removeFeature = (id: string, name: string): Promise<boolean> =>
  writeClassic(
    fromPanel((panel) => withoutFeature(panel, id)),
    { done: `«${name}» quitado`, where: 'quitar algo que se incluye' },
  );

export const cycleHas = (featureId: string, who: string): Promise<boolean> =>
  quiet((panel) => withHas(panel, featureId, who), 'marcar qué incluye cada uno');

export const saveMyRating = (value: string): Promise<boolean> =>
  quiet((panel) => withMyRating(panel, value), 'guardar la nota que quieres');

export const saveMyPromo = (value: string): Promise<boolean> =>
  quiet((panel) => withMyPromo(panel, value), 'guardar tu promoción');

export function addOwnPoint(q: Quadrant, text: string): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => withOwn(panel, q, text, rivalId())),
    { done: '', where: 'añadir un punto a tu diagnóstico', small: true },
  );
}

export function removePoint(item: Pick<Item, 'id' | 'own'>): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => withoutItem(panel, item)),
    { done: 'Punto quitado', where: 'quitar un punto del diagnóstico' },
  );
}

export function showHiddenPoints(): Promise<boolean> {
  return writeClassic(fromPanel(withAllShown), { done: '', where: 'recuperar puntos', small: true });
}

export function addPlay(play: { text: string; key?: string; q?: Quadrant }): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => withPlay(panel, play, rivalId())),
    { done: '', where: 'guardar tu plan', small: true },
  );
}

export function removePlay(id: string): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => withoutPlay(panel, id)),
    { done: 'Acción quitada', where: 'quitar una acción' },
  );
}

export function togglePlay(id: string): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => withPlayToggled(panel, id)),
    { done: '', where: 'marcar una acción', small: true },
  );
}

export function saveReply(id: string, text: string): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => withReply(panel, id, text)),
    { done: '', where: 'guardar tu respuesta', small: true },
  );
}

/** Los dos ejes del mapa. Cambiar uno borra las posiciones de antes. */
export function setAxes(x: string, y: string): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => withAxis(withAxis(panel, 'x', x), 'y', y)),
    { done: '', where: 'guardar tu mapa', small: true },
  );
}
