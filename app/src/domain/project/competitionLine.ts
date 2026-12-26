/**
 * Las líneas de la tarjeta «Competencia» de Tu proyecto: el último análisis (`compite.summary`) y
 * cuántos apartados tienes listos.
 */
import type { PanelObject } from '../../classic/panel';
import { recordAt, textAt } from '../../classic/state';
import { strategyData } from '../compite/estrategia';
import { myRivals } from '../compite/myRivals';
import { readyCount, SECTIONS, sectionStatus } from '../compite/sections';

export function summaryLine(panel: PanelObject | null): string {
  const compite = panel ? recordAt(panel, 'compite') : {};
  const summary = recordAt(compite, 'summary');
  const at = summary['at'];
  const viab = summary['viab'];
  const level = textAt(summary, 'level');
  // Solo si es del análisis guardado ahora (no de uno anterior).
  if (typeof at !== 'number' || recordAt(compite, 'ran')['at'] !== at) return '';
  return typeof viab === 'number' && level
    ? `Último análisis: competencia ${level} · viabilidad ${String(viab)}/100`
    : '';
}

/** «1 de 9 apartados listos», con la conclusión de Competidores si la hay. Vacía si no hay nada. */
export function areasLine(panel: PanelObject | null): string {
  const data = panel ?? {};
  const ready = readyCount(data);
  if (!ready && !myRivals(data).length) return '';
  const count = `${String(ready)} de ${String(SECTIONS.length)} apartados listos`;
  const { conclusion } = sectionStatus('competidores', data);
  return conclusion ? `${count}. ${conclusion}` : count;
}

/** La siguiente acción de tu plan, si tienes alguna sin hacer. */
export function nextPlayLine(panel: PanelObject | null): string {
  const next = strategyData(panel).plays.find((p) => !p.done);
  return next ? `Siguiente: ${next.text}` : '';
}
