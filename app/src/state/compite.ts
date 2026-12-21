/**
 * Acciones de Compite sobre los datos compartidos con la clásica, con copia previa y «Deshacer».
 * La lógica (qué cambia) está en `domain/compite/brief.ts`; aquí solo se escribe.
 */
import {
  briefKey,
  readBrief,
  withAdjust,
  withAnalysis,
  withAutoAdjust,
  withBriefText,
  withCancelEdit,
  withMarketAdjust,
  type BriefAdjust,
} from '../domain/compite/brief';
import type { MarketAdjust } from '../domain/compite/market';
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
export function saveAnalysis(viability: number, now: Date = new Date()): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => withAnalysis(panel, readBrief(panel), briefKey(panel), now.getTime())),
    {
      // El mismo aviso que la clásica.
      done: `Análisis listo: viabilidad ${String(viability)} sobre 100`,
      where: 'guardar el análisis de Compite',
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
