/** Las herramientas de competencia: nombre corto para la barra e icono (los paneles se cargan aparte). */
import type { IconName } from '../../ui/Icon';
import type { CardId } from './detailState';

export interface ToolDef {
  readonly id: CardId;
  readonly label: string;
  readonly icon: IconName;
}

export const TOOLS: readonly ToolDef[] = [
  { id: 'mine', label: 'Mis competidores', icon: 'people' },
  { id: 'est', label: 'Mi precio', icon: 'euro' },
  { id: 'aud', label: 'Mi público', icon: 'target' },
  { id: 'comp', label: 'Nivel de competencia', icon: 'compare' },
  { id: 'real', label: 'Competidores reales', icon: 'people' },
  { id: 'eco', label: 'Mapa', icon: 'eye' },
  { id: 'alt', label: 'Alternativas del sector', icon: 'project' },
  { id: 'dif', label: 'Diferénciate', icon: 'star' },
  { id: 'chain', label: 'Riesgos y estrategia', icon: 'alert' },
  { id: 'plan', label: 'Plan de acción', icon: 'route' },
  { id: 'mkt', label: 'Mercado y captación', icon: 'trend' },
  { id: 'viab', label: 'Viabilidad', icon: 'valida' },
  { id: 'src', label: 'Fuentes', icon: 'external' },
];

/** Las tres que se ven siempre; el resto, en «Más análisis». */
export const MAIN_TOOLS: ReadonlySet<CardId> = new Set<CardId>(['mine', 'est', 'aud']);

export const toolLabel = (id: CardId): string => TOOLS.find((t) => t.id === id)?.label ?? id;
