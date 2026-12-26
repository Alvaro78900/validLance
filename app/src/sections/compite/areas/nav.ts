/** Moverse entre los apartados de Compite, y abrir en su apartado una herramienta de las de siempre. */
import { navigate } from '../../../app/navigation';
import type { SubId } from '../../../app/router';
import type { SectionId } from '../../../domain/compite/sectionIds';
import type { CardId } from '../detailState';

/** Dónde vive cada herramienta. «Fuentes» se abre donde estés. */
export const TOOL_SECTION: Readonly<Record<CardId, SectionId | null>> = {
  mine: 'competidores',
  real: 'competidores',
  alt: 'competidores',
  eco: 'competidores',
  comp: 'mercado',
  mkt: 'mercado',
  aud: 'publico',
  est: 'precio',
  dif: 'producto',
  chain: 'estrategia',
  plan: 'estrategia',
  viab: 'estrategia',
  src: null,
};

export function goTo(sub: SubId): void {
  navigate({ kind: 'tab', tab: 'ruta', sub });
}

let wantedTool: CardId | null = null;
let wantedAdjust = false;
let lastSection: SectionId | null = null;

export function openTool(id: CardId): void {
  wantedTool = id === 'mine' ? null : id;
  goTo(TOOL_SECTION[id] ?? 'analisis');
}
/** La herramienta que pidieron abrir al llegar (solo una vez). */
export function takeTool(): CardId | null {
  const id = wantedTool;
  wantedTool = null;
  return id;
}

/** «Ajústalo»: abre el análisis completo con los ajustes de la idea. */
export function askAdjust(): void {
  wantedAdjust = true;
  goTo('analisis');
}
export function takeAdjust(): boolean {
  const wanted = wantedAdjust;
  wantedAdjust = false;
  return wanted;
}

/** «Ahora»: abre el apartado y, al llegar, hace lo que falta (abre la pestaña y pone el foco). */
let wantedStart = false;
export function startAt(sub: SectionId): void {
  wantedStart = true;
  goTo(sub);
}
export function takeStart(): boolean {
  const wanted = wantedStart;
  wantedStart = false;
  return wanted;
}

/** Abre Competidores con una ficha concreta desplegada. */
let wantedRival: string | null = null;
export function openRival(id: string): void {
  wantedRival = id;
  goTo('competidores');
}
export function takeRival(): string | null {
  const id = wantedRival;
  wantedRival = null;
  return id;
}

/** El último apartado que visitaste (para volver a su tarjeta). */
export const rememberSection = (id: SectionId): void => {
  lastSection = id;
};
export function takeLastSection(): SectionId | null {
  const id = lastSection;
  lastSection = null;
  return id;
}
