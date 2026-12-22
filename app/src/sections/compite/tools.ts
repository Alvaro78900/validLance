/** Las herramientas de competencia: nombre corto para la barra e icono (los paneles se cargan aparte). */
import type { IconName } from '../../ui/Icon';
import type { CardId } from './detailState';

export interface ToolDef {
  readonly id: CardId;
  readonly label: string;
  readonly icon: IconName;
}

export const TOOLS: readonly ToolDef[] = [
  { id: 'comp', label: 'Nivel de competencia', icon: 'compare' },
  { id: 'real', label: 'Competidores reales', icon: 'people' },
  { id: 'eco', label: 'Tu mapa', icon: 'eye' },
  { id: 'alt', label: 'Alternativas del sector', icon: 'project' },
  { id: 'est', label: 'Tu precio', icon: 'euro' },
  { id: 'aud', label: 'Tu público', icon: 'target' },
  { id: 'dif', label: 'Diferénciate', icon: 'star' },
  { id: 'chain', label: 'Riesgos y estrategia', icon: 'alert' },
  { id: 'plan', label: 'Plan de acción', icon: 'route' },
  { id: 'mkt', label: 'Mercado y captación', icon: 'trend' },
  { id: 'viab', label: 'Viabilidad', icon: 'valida' },
  { id: 'src', label: 'Fuentes', icon: 'external' },
];

export const toolLabel = (id: CardId): string => TOOLS.find((t) => t.id === id)?.label ?? id;
