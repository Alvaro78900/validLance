/**
 * El análisis en claro: las 4 respuestas esenciales, una frase que lo resume, qué hacer ahora y la
 * comparación contigo. Solo con lo que has apuntado: si algo falta, lo dice. Funciones puras.
 */
import type { PanelObject } from '../../classic/panel';
import { audienceOf, priceDecision } from './decisions';
import { competitorsAction, isFree, type SectionState } from './competitors';
import { listNames, strategyAction, strategyData } from './estrategia';
import { promiseOf } from './express';
import { edgeOf, myRivals, type MyRival } from './myRivals';
import { money, precioAction, pricePoints, positionText } from './precio';
import { publicoAction } from './publico';
import type { SectionId } from './sectionIds';
import { nextEssential, sectionDef, sectionStatus } from './sections';
import { COMPLAINT_THEMES, hasComplaint, themeCounts, themesOf } from './themes';

export const ESSENTIALS = ['competidores', 'publico', 'precio', 'estrategia'] as const;
export type EssentialId = (typeof ESSENTIALS)[number];

export interface Answer {
  readonly id: EssentialId;
  readonly question: string;
  /** La respuesta, con tus datos. Vacía si aún no hay nada. */
  readonly text: string;
  /** Lo que falta para darla por buena. Vacío si está lista. */
  readonly missing: string;
  readonly state: SectionState;
}

const dot = (text: string): string => (/[.!?…]$/.test(text) ? text : `${text}.`);
const quoted = (text: string): string => `«${text.trim().replace(/\.$/, '')}»`;

/** «de 18 € a 39 €», «20 €» o vacío si no hay precios. */
function priceRange(panel: PanelObject | null): string {
  const values = pricePoints(panel).map((p) => p.price);
  if (!values.length) return '';
  const low = Math.min(...values);
  const high = Math.max(...values);
  const word = (v: number) => (v === 0 ? 'gratis' : money(v));
  return low === high
    ? word(low)
    : low === 0
      ? `desde gratis hasta ${money(high)}`
      : `de ${word(low)} a ${word(high)}`;
}

/** La queja que más se repite, solo si la tienen 2 o más. */
function sharedComplaint(rivals: readonly MyRival[]): string {
  const top = themeCounts(rivals)[0];
  if (!top || top.count < 2) return '';
  return `${quoted(top.label)} es la queja que más se repite (${String(top.count)} de ${String(rivals.filter(hasComplaint).length)}).`;
}

function answerText(id: EssentialId, panel: PanelObject | null): string {
  const rivals = myRivals(panel);
  switch (id) {
    case 'competidores':
      return rivals.length ? dot(listNames(rivals.map((r) => r.name))) : '';
    case 'publico': {
      const who = audienceOf(panel);
      return who ? dot(who.charAt(0).toUpperCase() + who.slice(1)) : '';
    }
    case 'precio': {
      const { v, u } = priceDecision(panel);
      const range = priceRange(panel);
      if (v === null) return range ? `Ellos cobran ${range}.` : '';
      const points = pricePoints(panel);
      const mine = money(v, u || '€');
      return points.length ? `${mine}: ${positionText(v, points)}.` : `${mine}.`;
    }
    case 'estrategia': {
      const next = strategyData(panel).plays.find((p) => !p.done);
      const own = edgeOf(panel).trim() || promiseOf(panel).trim();
      if (own) return dot(own);
      return next ? dot(next.text) : '';
    }
  }
}

export const answers = (panel: PanelObject | null): readonly Answer[] =>
  ESSENTIALS.map((id) => {
    const status = sectionStatus(id, panel);
    return {
      id,
      question: sectionDef(id).question,
      text: answerText(id, panel),
      missing: status.state === 'done' ? '' : status.note.replace(/^Llevas[^.]*\. (?=Falta)/, ''),
      state: status.state,
    };
  });

export const answeredCount = (panel: PanelObject | null): number =>
  ESSENTIALS.filter((id) => sectionStatus(id, panel).state === 'done').length;

/** Todo el análisis en una o dos frases, con tus datos. */
export function headline(panel: PanelObject | null): string {
  const rivals = myRivals(panel);
  if (!rivals.length) return 'Aún no has apuntado contra quién compites.';
  const parts = [`Compites con ${String(rivals.length)}.`];
  const range = priceRange(panel);
  if (range) parts.push(`Cobran ${range}.`);
  const complaint = sharedComplaint(rivals);
  if (complaint) parts.push(complaint);
  return parts.join(' ');
}

/** Lo que dice cada estrella de la entrada: el dato, o para qué sirve. */
export function starHints(panel: PanelObject | null): { readonly audience: string; readonly price: string } {
  const { v, u } = priceDecision(panel);
  const values = pricePoints(panel).map((p) => p.price);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const tight = (text: string) => text.replaceAll(' ', '\u00a0');
  let price = 'Dónde te colocas';
  if (v !== null) price = `Tú: ${tight(money(v, u || '€'))}`;
  else if (values.length)
    price = `Ellos: ${tight(low === high ? money(low) : `${money(low).replace(' €', '')}–${money(high)}`)}`;
  return { audience: audienceOf(panel) || 'A quién le vendes', price };
}

export interface NextStep {
  readonly section: SectionId;
  readonly label: string;
  /** Con los 4 listos, lo que toca es hacer el plan. */
  readonly ready: boolean;
}

/** Una sola cosa: la que falta en el primer apartado esencial sin terminar. */
export function nextStep(panel: PanelObject | null): NextStep {
  const id = nextEssential(panel)?.id;
  const step = (
    section: SectionId,
    action: { readonly label: string; readonly go?: SectionId },
  ): NextStep => ({
    section: action.go ?? section,
    label: action.label,
    ready: false,
  });
  if (id === 'competidores') return step(id, { label: competitorsAction(myRivals(panel)).label });
  if (id === 'publico') return step(id, publicoAction(panel));
  if (id === 'precio') return step(id, precioAction(panel));
  const action = strategyAction(panel);
  return { ...step('estrategia', action), ready: id === undefined };
}

export interface FaceRow {
  readonly id: string;
  readonly name: string;
  readonly me: boolean;
  /** «24 €», «Gratis» o vacío si no lo sabes. */
  readonly price: string;
  readonly good: string;
  readonly bad: string;
}

/** Tú y ellos, del más barato al más caro. Quien no tiene precio va al final. */
export function faceToFace(panel: PanelObject | null): readonly FaceRow[] {
  const rivals = myRivals(panel);
  if (!rivals.length) return [];
  const { v, u } = priceDecision(panel);
  const label = (r: MyRival): string =>
    r.bad.trim() ||
    themesOf(r)
      .map((t) => COMPLAINT_THEMES.find((x) => x.id === t)?.label ?? '')
      .join(', ');
  const rows = [
    ...rivals.map((r) => {
      const value = isFree(r) ? 0 : r.price;
      return {
        value,
        row: {
          id: r.id,
          name: r.name,
          me: false,
          price: value === null ? '' : value === 0 ? 'Gratis' : money(value),
          good: r.good.trim(),
          bad: label(r),
        },
      };
    }),
    {
      value: v,
      row: {
        id: 'me',
        name: 'Tú',
        me: true,
        price: v === null ? '' : v === 0 ? 'Gratis' : money(v, u || '€'),
        good: edgeOf(panel).trim() || promiseOf(panel).trim(),
        bad: '',
      },
    },
  ];
  // Sin tu precio, tú vas primero: es lo que falta por decidir.
  const rank = (x: (typeof rows)[number]): number => x.value ?? (x.row.me ? -1 : Number.POSITIVE_INFINITY);
  return [...rows].sort((a, b) => rank(a) - rank(b) || Number(b.row.me) - Number(a.row.me)).map((x) => x.row);
}
