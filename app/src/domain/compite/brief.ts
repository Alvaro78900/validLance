/**
 * La ficha de Compite sobre tus datos compartidos con la clásica (`lv_panel_v1.compite`):
 * tus ajustes, la lectura de la idea, si el informe guardado se ha quedado viejo y qué se guarda al analizar.
 * Todo son funciones puras: reciben el panel y devuelven el panel nuevo, con el formato exacto de la clásica.
 */
import { isRecord, type PanelObject } from '../../classic/panel';
import { effectivePanel, listAt, recordAt, textAt } from '../../classic/state';
import { MODELS } from '../../data/classic.generated';
import { profileBudget } from '../project/reading';
import { activeModel } from '../project/model';
import { analyze, type Analysis } from './analyze';
import {
  parseBrief,
  STEMS,
  savedReading,
  type BriefOptions,
  type BriefReading,
  type StemKey,
} from './intake';
import { buildFlow, formatMoney, type Flow, type MarketAdjust, type UserRival } from './market';

type Section = Readonly<Record<string, unknown>>;

const section = (value: unknown, key: string): Section => recordAt(value, key);
const adjOf = (panel: PanelObject): Section => section(section(section(panel, 'compite'), 'brief'), 'adj');

/** Motor del modelo de negocio activo (`LV.model.engine()`): «» si no hay modelo o es «otro» sin base. */
export function modelEngine(panel: PanelObject): string {
  const model = activeModel(panel);
  if (!model.key) return '';
  if (model.key === 'otro') return model.base && model.base !== 'auto' ? model.base : '';
  return MODELS[model.key]?.engine ?? '';
}

/** Sector que sugiere el modelo activo (`LV.model.sectorPrior()`). */
export function modelSectorPrior(panel: PanelObject): string {
  return MODELS[activeModel(panel).key]?.sector ?? '';
}

/** Nombre que has puesto tú (no el que se puso solo al analizar). */
function ownName(panel: PanelObject): string {
  const name = textAt(section(panel, 'idea'), 'name').trim();
  return name && name !== textAt(section(panel, 'compite'), 'autoName') ? name : '';
}

/** Tus ajustes tal como los usa la lectura (`I()` de la clásica). Lee el panel con los valores por defecto. */
export function briefOptions(rawPanel: PanelObject | null): Required<Omit<BriefOptions, 'profileBudget'>> {
  const panel = effectivePanel(rawPanel);
  const brief = section(section(panel, 'compite'), 'brief');
  const adj = adjOf(panel);
  const budget = adj['budget'];
  return {
    sector: textAt(section(panel, 'idea'), 'sector') || 'auto',
    model: modelEngine(panel) || textAt(adj, 'model') || 'auto',
    st: textAt(adj, 'st') || 'auto',
    secPrior: modelSectorPrior(panel),
    scope: textAt(brief, 'scope') || 'auto',
    budget: budget === '' || budget === null || budget === undefined ? '' : (budget as number | string),
    name: ownName(panel),
  };
}

export function briefText(rawPanel: PanelObject | null): string {
  return textAt(section(section(effectivePanel(rawPanel), 'compite'), 'brief'), 'text');
}

/** Huella de la idea y tus ajustes: si cambia, el informe guardado es de una versión anterior (`q()`). */
export function briefKey(rawPanel: PanelObject | null): string {
  return JSON.stringify([briefText(rawPanel).trim(), briefOptions(rawPanel)]);
}

/** Lo que se entiende de tu idea ahora mismo, con tus ajustes y el presupuesto de tu perfil. */
export function readBrief(rawPanel: PanelObject | null): BriefReading {
  return parseBrief(briefText(rawPanel), {
    ...briefOptions(rawPanel),
    profileBudget: profileBudget(effectivePanel(rawPanel)),
  });
}

/** El informe guardado (`compite.ran`): la idea que se analizó y lo que se entendió. */
export interface RanBrief {
  readonly name: string;
  readonly text: string;
  readonly sector: string;
  readonly budget: number;
  readonly scope: string;
  readonly type: string;
  readonly key: string;
  readonly det?: Record<string, unknown>;
  readonly at?: number;
  readonly niche?: string;
}

export function ranBrief(rawPanel: PanelObject | null): RanBrief | null {
  const ran = section(rawPanel ? section(rawPanel, 'compite') : {}, 'ran');
  if (!Object.keys(ran).length) return null;
  const det = ran['det'];
  return {
    name: textAt(ran, 'name') || 'Tu idea',
    text: textAt(ran, 'text'),
    sector: textAt(ran, 'sector') || 'auto',
    budget: Number(ran['budget']) || 0,
    scope: textAt(ran, 'scope') || 'auto',
    type: textAt(ran, 'type'),
    key: textAt(ran, 'key'),
    ...(isRecord(det) ? { det } : {}),
    ...(typeof ran['at'] === 'number' ? { at: ran['at'] } : {}),
    ...(typeof ran['niche'] === 'string' ? { niche: ran['niche'] } : {}),
  };
}

/** ¿Has cambiado la idea o los ajustes desde el último análisis? (`w()`). */
export function isStale(rawPanel: PanelObject | null): boolean {
  const ran = ranBrief(rawPanel);
  return ran ? ran.key !== briefKey(rawPanel) : false;
}

/** El análisis del informe guardado (`LV.report(compite.ran)`). */
export function ranAnalysis(ran: RanBrief): Analysis {
  return analyze({
    name: ran.name,
    text: ran.text,
    sector: ran.sector,
    budget: ran.budget,
    scope: ran.scope,
    type: ran.type,
  });
}

/** Tus ajustes del mercado (`compite.mkt`) y tus rivales (`compite.rivals`). */
export function marketAdjust(rawPanel: PanelObject | null): MarketAdjust {
  const mkt = section(rawPanel ? section(rawPanel, 'compite') : {}, 'mkt');
  const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
  return { geo: num(mkt['geo']), seg: num(mkt['seg']) };
}

export function userRivals(rawPanel: PanelObject | null): UserRival[] {
  return listAt(rawPanel ? section(rawPanel, 'compite') : {}, 'rivals').filter(
    (r): r is UserRival => isRecord(r) && typeof r['x'] === 'number',
  );
}

/** El flujo completo del informe guardado (`LV.flow(ran, mkt, rivals)`). */
export function ranFlow(rawPanel: PanelObject | null): Flow | null {
  const ran = ranBrief(rawPanel);
  return ran ? buildFlow(ranAnalysis(ran), marketAdjust(rawPanel), userRivals(rawPanel)) : null;
}

export interface IdeaPrice {
  readonly v: number;
  /** «hora», «mes»…, si lo dijiste. */
  readonly per?: string;
}

/** El precio que escribiste en tu idea, si había. */
export function ideaPriceOf(ran: RanBrief): IdeaPrice | null {
  const price = ((ran.det ?? {}) as { price?: { v?: unknown; per?: string } | null }).price;
  return price && typeof price.v === 'number'
    ? { v: price.v, ...(price.per ? { per: price.per } : {}) }
    : null;
}

/** Primera frase, recortada a `max` letras por una palabra entera (`j()` de la clásica). */
export function pitchOf(text: string, max = 140): string {
  const first = (/^[^.!?\n]+[.!?]?/.exec(text)?.[0] ?? text).trim();
  return first.length > max ? `${first.slice(0, max - 3).replace(/\s+\S*$/, '')}…` : first;
}

const patch = (panel: PanelObject, key: string, value: Section): PanelObject => ({
  ...panel,
  [key]: { ...section(panel, key), ...value },
});

/**
 * Mueves el alcance geográfico o la parte del sector (los dos deslizadores del mercado), en %, como
 * la clásica (`compite.mkt.geo` y `compite.mkt.seg`). `null` vuelve al valor calculado.
 */
export function withMarketAdjust(panel: PanelObject, change: MarketAdjust): PanelObject {
  const compite = section(panel, 'compite');
  return patch(panel, 'compite', { mkt: { ...section(compite, 'mkt'), ...change } });
}

function withBrief(panel: PanelObject, change: Section): PanelObject {
  const compite = section(panel, 'compite');
  return patch(panel, 'compite', { brief: { ...section(compite, 'brief'), ...change } });
}

/** Guarda lo que escribes en la ficha. */
export function withBriefText(panel: PanelObject, text: string): PanelObject {
  return withBrief(panel, { text });
}

/** Añade al final del texto el principio de la frase que falta (botones «Para afinar, añade»). */
export function appendStem(text: string, key: StemKey): string {
  const base = text.replace(/\s+$/, '');
  return base + (base ? (/[.!?:]$/.test(base) ? ' ' : '. ') : '') + STEMS[key];
}

export interface BriefAdjust {
  readonly sector?: string;
  readonly model?: string;
  readonly st?: string;
  readonly scope?: string;
  /** Solo cifras (como la clásica, que quita lo demás y corta a 8). */
  readonly budget?: string;
  readonly name?: string;
}

/** Cambia tus ajustes de la ficha («Ajustar lo detectado»). */
export function withAdjust(panel: PanelObject, change: BriefAdjust): PanelObject {
  let next = panel;
  if (change.sector !== undefined) next = patch(next, 'idea', { sector: change.sector });
  // Solo si cambia de verdad: el nombre automático puede pasar de 40 letras y recortarlo lo convertiría
  // en «tuyo», y saldría el aviso de que tu idea ha cambiado sin que la hayas tocado.
  if (change.name !== undefined && change.name !== textAt(section(next, 'idea'), 'name'))
    next = patch(next, 'idea', { name: change.name.slice(0, 40) });
  if (change.scope !== undefined) next = withBrief(next, { scope: change.scope });
  const adj: Record<string, unknown> = {};
  if (change.model !== undefined) adj['model'] = change.model;
  if (change.st !== undefined) adj['st'] = change.st;
  if (change.budget !== undefined) adj['budget'] = change.budget.replace(/\D/g, '').slice(0, 8);
  if (Object.keys(adj).length) {
    const brief = section(section(next, 'compite'), 'brief');
    next = withBrief(next, {
      adj: { model: 'auto', budget: '', st: 'auto', ...section(brief, 'adj'), ...adj },
    });
  }
  return next;
}

/** «Volver a todo automático». */
export function withAutoAdjust(panel: PanelObject): PanelObject {
  const compite = section(panel, 'compite');
  const ran = ranBrief(panel);
  const autoName = textAt(compite, 'autoName');
  let next = withBrief(panel, { scope: 'auto', adj: { model: 'auto', budget: '', st: 'auto' } });
  next = patch(next, 'idea', { sector: 'auto' });
  const name = textAt(section(panel, 'idea'), 'name');
  if (name === autoName || !ran) next = patch(next, 'idea', { name: ran ? autoName : '' });
  return next;
}

/** «Descartar cambios»: vuelve a la idea y los ajustes del último análisis. */
export function withCancelEdit(panel: PanelObject): PanelObject {
  const ran = ranBrief(panel);
  if (!ran) return panel;
  try {
    const parsed: unknown = JSON.parse(ran.key);
    if (!Array.isArray(parsed)) throw new Error('clave rara');
    const [text, opts] = parsed as [unknown, unknown];
    const o = isRecord(opts) ? opts : {};
    const str = (v: unknown, fallback: string): string => (typeof v === 'string' && v ? v : fallback);
    let next = withBrief(panel, {
      text: typeof text === 'string' ? text : ran.text,
      adj: {
        model: str(o['model'], 'auto'),
        budget: o['budget'] === null || o['budget'] === undefined ? '' : o['budget'],
        st: str(o['st'], 'auto'),
      },
      scope: str(o['scope'], 'auto'),
    });
    next = patch(next, 'idea', { sector: str(o['sector'], 'auto') });
    if (typeof o['name'] === 'string' && o['name']) next = patch(next, 'idea', { name: o['name'] });
    return next;
  } catch {
    return withBriefText(panel, ran.text);
  }
}

/** Lo que guarda la clásica al terminar un análisis (`z()`): el informe, el nombre y la frase de la idea. */
export function withAnalysis(
  rawPanel: PanelObject,
  reading: BriefReading,
  key: string,
  now: number,
): PanelObject {
  const compite = section(rawPanel, 'compite');
  const idea = section(effectivePanel(rawPanel), 'idea');
  const ideaPatch: Record<string, unknown> = {};
  let autoName = textAt(compite, 'autoName');
  if (reading.name.auto) {
    const current = textAt(idea, 'name');
    if (!current.trim() || current === autoName) ideaPatch['name'] = reading.name.v;
    autoName = reading.name.v;
  }
  if (!textAt(idea, 'pitch').trim()) ideaPatch['pitch'] = pitchOf(reading.text);
  if (reading.audience && !textAt(idea, 'audience').trim()) ideaPatch['audience'] = reading.audience;
  const next = patch(rawPanel, 'compite', {
    ...(reading.name.auto ? { autoName } : {}),
    ran: {
      ...reading.inp,
      key,
      det: savedReading(reading),
      at: now,
      niche: reading.niche ? reading.niche.id : '',
    },
    adopt: {},
    sel: null,
  });
  return Object.keys(ideaPatch).length ? patch(next, 'idea', ideaPatch) : next;
}

/** Los pasos que se van enseñando mientras se analiza, con lo que ha salido en cada uno. */
export function runSteps(flow: Flow, reading: BriefReading): readonly (readonly [string, string])[] {
  const money = formatMoney;
  return [
    ['Leyendo tu idea y detectando el modelo de negocio', `${reading.sector.label} · ${reading.model.label}`],
    [
      'Cargando los datos de mercado de España',
      `Mercado: ${money(flow.market.tamV)}${flow.market.tam.t === 'p' ? ' (publicado)' : ' (estimado)'}`,
    ],
    ['Calculando TAM, SAM y SOM', `SAM ≈ ${money(flow.market.sam)} · SOM ≈ ${money(flow.market.som)}`],
    [
      'Mapeando competidores, cuotas y precios',
      `${String(flow.eco.comps.length)} competidores · hueco en precio ${flow.eco.gap.pl}`,
    ],
    ['Adaptando precio y público a tu modelo', `Modelo ${reading.model.label}`],
    [
      'Cruzando riesgos con estrategias',
      `${String(flow.chain.risks.length)} riesgos → ${String(flow.chain.strats.length)} estrategias`,
    ],
    ['Montando el plan de acción', `${String(flow.plan.weeks)} semanas · ${String(flow.plan.msCount)} hitos`],
  ];
}
