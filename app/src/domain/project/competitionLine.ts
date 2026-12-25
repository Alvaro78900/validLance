/** La línea del último análisis en la tarjeta «Competencia» de Tu proyecto (`compite.summary`). */
import type { PanelObject } from '../../classic/panel';
import { recordAt, textAt } from '../../classic/state';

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
