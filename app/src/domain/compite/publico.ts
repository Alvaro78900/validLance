/**
 * Público: a qué grupos de clientes van tus rivales y a cuál no atiende nadie, tu cliente ideal y lo que
 * te dicen las personas con las que hablas. Nada viene puesto: todo sale de lo que marcas y escribes. Se
 * guarda en `compite.publico` (clave nueva que la clásica conserva y no usa) y tu público en
 * `idea.audience`. Funciones puras.
 */
import { isRecord, type PanelObject } from '../../classic/panel';
import { listAt, recordAt, textAt } from '../../classic/state';
import type { SectionStatus } from './competitors';
import { audienceOf } from './decisions';
import { myRivals, type MyRival } from './myRivals';
import type { SectionId } from './sectionIds';
import { hasComplaint, themeCounts } from './themes';

export const MAX_SEGMENTS = 6;
/** Con cuántas personas conviene hablar antes de decidir. */
export const TALK_GOAL = 5;
const TALK_MAX = 30;
const NAME_MAX = 40;
const IDEAL_MAX = 120;

export type Serve = 'y' | 'n';

export interface Segment {
  readonly id: string;
  readonly name: string;
  /** Por rival: 'y' va a por este grupo, 'n' no. Sin marca, aún no lo has mirado. */
  readonly marks: Readonly<Record<string, Serve>>;
}

export interface Ideal {
  /** «Cuando…, quiero…, para…»: la situación, lo que busca y para qué. */
  readonly when: string;
  readonly want: string;
  readonly goal: string;
  /** Qué le frena a comprar. */
  readonly brake: string;
  /** Dónde se le encuentra. */
  readonly where: string;
}

export interface PublicoData {
  readonly segments: readonly Segment[];
  readonly ideal: Ideal;
  /** Una letra por persona con la que hablas: 'y' tiene el problema, 'n' no. */
  readonly talk: string;
}

const compiteOf = (panel: PanelObject) => recordAt(panel, 'compite');
const rawOf = (panel: PanelObject) => recordAt(compiteOf(panel), 'publico');
const withPublico = (panel: PanelObject, change: Record<string, unknown>): PanelObject => ({
  ...panel,
  compite: { ...compiteOf(panel), publico: { ...rawOf(panel), ...change } },
});

const cleanName = (value: unknown): string =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX) : '';

function segmentOf(raw: unknown): Segment | null {
  if (!isRecord(raw)) return null;
  const id = textAt(raw, 'id').slice(0, 40);
  const name = cleanName(raw['name']);
  if (!id || !name) return null;
  const marks = Object.entries(recordAt(raw, 'marks')).filter(
    (e): e is [string, Serve] => e[1] === 'y' || e[1] === 'n',
  );
  return { id, name, marks: Object.fromEntries(marks) };
}

export function publicoData(panel: PanelObject | null): PublicoData {
  const raw = panel ? rawOf(panel) : {};
  const ideal = recordAt(raw, 'ideal');
  const at = (key: keyof Ideal): string => textAt(ideal, key).slice(0, IDEAL_MAX);
  return {
    segments: listAt(raw, 'segments')
      .map(segmentOf)
      .filter((s) => s !== null)
      .slice(0, MAX_SEGMENTS),
    ideal: { when: at('when'), want: at('want'), goal: at('goal'), brake: at('brake'), where: at('where') },
    talk: textAt(raw, 'talk').replace(/[^yn]/g, '').slice(0, TALK_MAX),
  };
}

export function withSegment(panel: PanelObject, name: string, id: string): PanelObject {
  const clean = cleanName(name);
  const { segments } = publicoData(panel);
  const same = segments.some((s) => s.name.toLowerCase() === clean.toLowerCase());
  if (!clean || same || segments.length >= MAX_SEGMENTS) return panel;
  return withPublico(panel, { segments: [...segments, { id, name: clean, marks: {} }] });
}

export const withoutSegment = (panel: PanelObject, id: string): PanelObject =>
  withPublico(panel, { segments: publicoData(panel).segments.filter((s) => s.id !== id) });

/** Al tocar: sin mirar → sí → no → sin mirar. */
export const nextServe = (now: Serve | undefined): Serve | undefined =>
  now === undefined ? 'y' : now === 'y' ? 'n' : undefined;

export function withServe(panel: PanelObject, segmentId: string, rivalId: string): PanelObject {
  const segments = publicoData(panel).segments.map((s) => {
    if (s.id !== segmentId) return s;
    const next = nextServe(s.marks[rivalId]);
    const rest = Object.fromEntries(Object.entries(s.marks).filter(([id]) => id !== rivalId));
    return { ...s, marks: next ? { ...rest, [rivalId]: next } : rest };
  });
  return withPublico(panel, { segments });
}

export const withIdeal = (panel: PanelObject, change: Partial<Ideal>): PanelObject =>
  withPublico(panel, { ideal: { ...publicoData(panel).ideal, ...change } });

/** Apunta una conversación ('y' tiene el problema, 'n' no) o quita la última. */
export function withTalk(panel: PanelObject, answer: Serve | 'undo'): PanelObject {
  const { talk } = publicoData(panel);
  return withPublico(panel, {
    talk: answer === 'undo' ? talk.slice(0, -1) : `${talk}${answer}`.slice(0, TALK_MAX),
  });
}

export const talkCount = (talk: string): { readonly total: number; readonly yes: number } => ({
  total: talk.length,
  yes: talk.split('y').length - 1,
});

export const INTERVIEW_QUESTIONS = [
  '¿Cuándo fue la última vez que te pasó?',
  '¿Qué hiciste para solucionarlo?',
  '¿Qué fue lo peor de hacerlo así?',
  '¿Has pagado algo para solucionarlo? ¿Cuánto?',
  '¿Conoces a alguien más a quien le pase?',
] as const;

/** Las preguntas, listas para copiar en un mensaje o en una nota. */
export const interviewText = (): string =>
  [
    'Preguntas para saber si tienen el problema (pregunta por lo que ya han hecho, no por tu idea):',
    ...INTERVIEW_QUESTIONS.map((q, i) => `${String(i + 1)}. ${q}`),
  ].join('\n');

/** 'unknown': aún no has mirado lo suficiente para decir nada. */
export type Level = 'unknown' | 'gap' | 'few' | 'some' | 'busy';

export const LEVEL_LABEL: Readonly<Record<Level, string>> = {
  unknown: 'Sin dato',
  gap: 'Hueco posible',
  few: 'Poco atendido',
  some: 'Algo atendido',
  busy: 'Muy disputado',
};

export interface SegmentView {
  readonly segment: Segment;
  /** Rivales que has mirado, cuántos van a por el grupo y cuántos rivales hay. */
  readonly marked: number;
  readonly serving: number;
  readonly total: number;
  readonly level: Level;
  /** Es el público que has elegido. */
  readonly mine: boolean;
}

export function viewOf(segment: Segment, rivals: readonly MyRival[], audience: string): SegmentView {
  const marks = rivals.map((r) => segment.marks[r.id]);
  const marked = marks.filter((m) => m !== undefined).length;
  const serving = marks.filter((m) => m === 'y').length;
  const total = rivals.length;
  // Con 2 rivales mirados (o con todos, si solo hay 1) ya se puede decir algo.
  const checked = total > 0 && marked >= Math.min(2, total);
  const share = marked ? serving / marked : 0;
  const level: Level = !checked
    ? 'unknown'
    : serving === 0
      ? 'gap'
      : share <= 1 / 3
        ? 'few'
        : share >= 2 / 3
          ? 'busy'
          : 'some';
  const mine = audience.toLowerCase() === segment.name.toLowerCase();
  return { segment, marked, serving, total, level, mine };
}

export function segmentViews(panel: PanelObject | null): readonly SegmentView[] {
  const rivals = myRivals(panel);
  const audience = audienceOf(panel);
  return publicoData(panel).segments.map((s) => viewOf(s, rivals, audience));
}

/** La conclusión, en una frase, con lo más útil que se sabe. */
function conclude(audience: string, checked: readonly SegmentView[], rivals: readonly MyRival[]): string {
  const who = `Vas a por «${audience}»`;
  const mine = checked.find((v) => v.mine);
  if (mine) {
    const { serving, marked } = mine;
    if (serving === 0)
      return `${who}: ningún rival de los que has mirado va a por ellos. Comprueba que quieran pagar.`;
    if (serving === marked)
      return marked === 1
        ? `${who}: el rival que has mirado también va a por ellos.`
        : `${who}: los ${String(marked)} rivales que has mirado también van a por ellos.`;
    return `${who}: ${String(serving)} de ${String(marked)} rivales que has mirado también ${serving === 1 ? 'va' : 'van'} a por ellos.`;
  }
  const top = themeCounts(rivals)[0];
  if (top) {
    const complaining = rivals.filter(hasComplaint).length;
    // Una queja suelta no «se repite».
    const what =
      top.count > 1 ? 'la queja que más se repite de tus rivales es' : 'una queja de tus rivales es';
    return `${who}; ${what} «${top.label}» (${String(top.count)} de ${String(complaining)}).`;
  }
  const gap = checked.find((v) => v.level === 'gap');
  if (gap) return `${who}; ningún rival que hayas mirado va a por «${gap.segment.name}»: posible hueco.`;
  return `${who}: añádelo en «Quién atiende» para ver cuántos compiten por él.`;
}

export function publicoStatus(panel: PanelObject | null): SectionStatus {
  const rivals = myRivals(panel);
  const audience = audienceOf(panel);
  const views = segmentViews(panel);
  const checked = views.filter((v) => v.level !== 'unknown');
  const complaining = rivals.filter(hasComplaint);
  const evidence = checked.length >= 2 || complaining.length >= 2;
  if (audience && evidence)
    return { state: 'done', conclusion: conclude(audience, checked, rivals), note: '' };
  const data = publicoData(panel);
  const started =
    audience !== '' ||
    views.length > 0 ||
    complaining.length > 0 ||
    data.talk !== '' ||
    Object.values(data.ideal).some(Boolean);
  if (!started)
    return { state: 'pending', conclusion: '', note: 'Falta: elegir tu público y mirar quién va a por él.' };
  const missing = [
    audience ? '' : 'elegir tu público',
    evidence ? '' : 'marcar quién va a por 2 grupos (o las quejas de 2 rivales)',
  ].filter(Boolean);
  return { state: 'doing', conclusion: '', note: `Falta: ${missing.join(' y ')}.` };
}

export type PublicoTab = 'who' | 'client' | 'bad' | 'sector';

/** La siguiente cosa que hacer: ir a otro apartado o a una pestaña y un campo de este. */
export interface Step<T extends string> {
  readonly label: string;
  readonly go?: SectionId;
  readonly tab?: T;
  readonly focus?: string;
}

export function publicoAction(panel: PanelObject | null): Step<PublicoTab> {
  const rivals = myRivals(panel);
  if (!rivals.length) return { label: 'Apunta a tus competidores', go: 'competidores' };
  const views = segmentViews(panel);
  if (views.length < 2) return { label: 'Añade 2 grupos de clientes', tab: 'who', focus: 'pu-new' };
  const checked = views.filter((v) => v.level !== 'unknown').length;
  const complaining = rivals.filter(hasComplaint).length;
  if (checked < 2 && complaining < 2)
    return { label: 'Marca quién va a por cada grupo', tab: 'who', focus: 'pu-segments' };
  if (!audienceOf(panel))
    return { label: 'Elige a quién le vendes primero', tab: 'who', focus: 'pu-segments' };
  if (!complaining) return { label: 'Apunta de qué se quejan sus clientes', tab: 'bad', focus: 'pu-bad' };
  const left = TALK_GOAL - publicoData(panel).talk.length;
  if (left > 0) {
    const label = left === 1 ? 'Habla con 1 persona más' : `Habla con ${String(left)} personas`;
    return { label, tab: 'client', focus: 'pu-talk' };
  }
  return { label: 'Sigue con el apartado Precio', go: 'precio' };
}
