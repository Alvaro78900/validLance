/**
 * El «flujo» de Compite (`LV.flow` de la clásica): a partir del análisis calcula el tamaño del mercado,
 * las búsquedas y el coste de los anuncios, el mapa de competidores con su hueco, los riesgos con sus
 * estrategias y el plan de 52 semanas. Cada cifra conserva si es publicada (con su fuente) o estimada.
 */
import { MKT } from '../../data/market.generated';
import type {
  AdReference,
  ConversionReference,
  Datum,
  MarketSector,
  PriceDatum,
  SourceRef,
} from '../../data/market.types';
import type { Analysis } from './analyze';
import type { RoadPhase, Milestone } from './roadmap';
import type { Recommendation } from './recommendations';
import { DIMENSIONS, clamp, eur } from './shared';

const SUP = MKT.SUP;

// ---------- Formatos (LV.flowFmt) ----------

/** Número a la española: «1.234,5»; los negativos con «−». */
export function formatNumber(value: number | string, decimals?: number): string {
  const n = Number(value);
  if (!Number.isFinite(n)) return String(value);
  const parts = Math.abs(n)
    .toFixed(decimals ?? 0)
    .split('.');
  parts[0] = (parts[0] ?? '').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (n < 0 ? '−' : '') + parts.join(',');
}

/** Millones de euros: «120 M€», «4,5 M€», «350 mil €». */
export function formatMoney(millions: number): string {
  return millions >= 10
    ? `${formatNumber(Math.round(millions))} M€`
    : millions >= 1
      ? `${formatNumber(millions, 1)} M€`
      : millions >= 0.01
        ? `${formatNumber(Math.round(millions * 1e3))} mil €`
        : '< 10 mil €';
}

export const priceLabel = (x: number): string => (x < 3.5 ? 'económico' : x < 6.5 ? 'medio' : 'alto');
export const specLabel = (y: number): string => (y < 4 ? 'estándar' : y < 7 ? 'medio' : 'a medida');

export const TYPE_LABEL: Readonly<Record<string, string>> = {
  digital: 'App o plataforma',
  servicio: 'Servicio profesional',
  fisico: 'Producto físico',
  marketplace: 'Plataforma que conecta',
  suscripcion: 'Suscripción',
  diy: 'Hacerlo uno mismo',
  free: 'Contenido o ayuda gratuita',
};

export type Strategy = 'lean' | 'dif' | 'base' | 'trust';

const REC_STRATEGY: Readonly<Record<string, Strategy>> = {
  val: 'lean',
  cap: 'lean',
  acq: 'lean',
  price: 'lean',
  t_mp: 'lean',
  t_fi: 'lean',
  t_di: 'lean',
  t_se: 'lean',
  t_su: 'lean',
  niche: 'dif',
  diff: 'dif',
  reg: 'base',
  ops: 'base',
  trust: 'trust',
};

const REC_MILESTONES: Readonly<Record<string, readonly string[]>> = {
  val: ['m4', 'm5', 'm6', 'm11'],
  cap: ['m8', 'm10'],
  niche: ['m1', 'm3'],
  diff: ['m3', 'm13'],
  reg: ['m12'],
  acq: ['m5', 'm10', 'm15'],
  price: ['m6', 'm9'],
  trust: ['m9'],
  ops: ['m8'],
  t_mp: ['m7'],
  t_fi: ['m7'],
  t_di: ['m7'],
  t_se: ['m7'],
  t_su: ['m7', 'm16'],
};

/** Semanas de cada fase de la hoja de ruta. */
const PHASE_WEEKS: Readonly<Record<string, readonly [number, number]>> = {
  f1: [1, 2],
  f2: [3, 4],
  f3: [5, 8],
  f4: [9, 12],
  f5: [13, 26],
  f6: [27, 52],
};

// ---------- Tipos del resultado ----------

export interface MapCompetitor {
  readonly id: string;
  readonly name: string;
  readonly ty: string;
  readonly tyL: string;
  readonly size: string;
  readonly thr: number;
  readonly web: string;
  readonly cuota: {
    readonly v: number;
    readonly t: 'p' | 'e' | 'u';
    readonly m?: string;
    readonly src?: SourceRef;
  };
  readonly precio: PriceDatum;
  readonly x: number;
  readonly y: number;
  readonly share: number;
  readonly debil: readonly string[];
  readonly ataque: readonly string[];
  readonly real?: boolean;
  direct: boolean;
  user?: boolean;
  kind: string;
  thrL: string;
}

/** Un competidor que has añadido tú en el mapa (se guarda en `compite.rivals`). */
export interface UserRival {
  readonly id: string;
  readonly name: string;
  readonly x: number;
  readonly y?: number | null;
  readonly share: number;
}

export interface MarketAdjust {
  /** Alcance geográfico y parte del sector que atiendes, en %, si los has movido tú. */
  readonly geo?: number | null;
  readonly seg?: number | null;
}

export interface FlowRisk {
  readonly kind: string;
  readonly title: string;
  readonly text: string;
  readonly fix: string;
  readonly score: number;
  strat: Strategy;
  id?: string;
  sev?: number;
}

export interface FlowRecommendation extends Recommendation {
  /** Sin estrategia solo en el caso raro de que ninguna estrategia tenga riesgos (igual que la clásica). */
  strat: Strategy | undefined;
  readonly ms: readonly string[];
  when?: FlowMilestone | null;
  msObj?: FlowMilestone[];
}

export interface FlowMilestone extends Milestone {
  readonly w0: number;
  readonly w1: number;
  readonly eur: number;
  ph?: string;
}

export interface FlowPhase extends Omit<RoadPhase, 'ms'> {
  readonly w0: number;
  readonly w1: number;
  readonly weeks: number;
  readonly ms: FlowMilestone[];
}

export interface Flow {
  readonly rep: Analysis;
  readonly D: MarketSector;
  readonly market: {
    readonly tam: Datum;
    readonly tamV: number;
    readonly sam: number;
    readonly som: number;
    readonly geo: number;
    readonly seg: number;
    readonly geoDef: number;
    readonly segDef: number;
    readonly geoM: string;
    readonly segM: string;
    readonly clients: number;
    readonly samShare: number;
    readonly tamShare: number;
    readonly grow: Datum;
    readonly alt: MarketSector['alt'] & object;
    readonly base: MarketSector['base'] & object;
    readonly note: string;
    readonly tamSrc: SourceRef | null;
    readonly isGeoCustom: boolean;
    readonly isSegCustom: boolean;
  };
  readonly kw: readonly {
    readonly q: string;
    readonly lo: number;
    readonly hi: number;
    readonly tier: string;
  }[];
  readonly ads: {
    readonly cpcG: number;
    readonly cpcM: number;
    readonly conv: number;
    readonly cpl: number;
    readonly cacAds: number;
    readonly cacLo: number;
    readonly maxCac: number;
    readonly ref: AdReference;
    readonly cv: ConversionReference;
    readonly leadCust: number;
    readonly verdict: 'ok' | 'warn' | 'risk';
  };
  readonly eco: {
    readonly comps: readonly MapCompetitor[];
    readonly me: { readonly x: number; readonly y: number };
    readonly gap: { readonly x: number; readonly y: number; readonly d: number; pl: string; sl: string };
    readonly sumShare: number;
    readonly rest: number;
    readonly top3: number;
    readonly alts: readonly { readonly name: string; readonly gap: string }[];
    readonly shareOf: string;
    readonly radius: (share: number) => number;
  };
  readonly chain: {
    readonly risks: readonly FlowRisk[];
    readonly strats: readonly {
      readonly id: Strategy;
      readonly t: string;
      readonly d: string;
      readonly risks: readonly string[];
      recs: string[];
    }[];
    readonly recs: FlowRecommendation[];
  };
  readonly plan: {
    readonly phases: readonly FlowPhase[];
    readonly test: {
      readonly goal: number;
      readonly need: number;
      readonly needCost: number;
      readonly adBudget: number;
      readonly canClicks: number;
      readonly canLeads: number;
      readonly canCust: number;
      readonly enough: boolean;
    };
    readonly weeks: number;
    readonly total: number;
    readonly first: number;
    readonly msCount: number;
  };
  readonly prov: { readonly p: number; readonly e: number; readonly sources: readonly ProvSource[] };
  readonly sup: typeof SUP;
  readonly key: string;
}

export interface ProvSource {
  readonly n: string;
  readonly u: string;
  readonly uses: string[];
}

const GENERAL = (() => {
  const sector = MKT.SEC['general'];
  if (!sector) throw new Error('Faltan los datos de mercado «general»');
  return sector;
})();

export const marketFor = (sectorId: string): MarketSector => MKT.SEC[sectorId] ?? GENERAL;

/** El punto del mapa más alejado de todos los competidores: tu hueco. */
function findGap(circles: readonly { x: number; y: number; r: number }[]): {
  x: number;
  y: number;
  d: number;
} {
  let best: { x: number; y: number; d: number } | null = null;
  for (let x = 2; x <= 8; x += 0.5) {
    for (let y = 4.5; y <= 9.5; y += 0.5) {
      let d = Infinity;
      for (const c of circles) d = Math.min(d, Math.hypot(c.x - x, c.y - y) - c.r);
      if (!best || d > best.d + 1e-9) best = { x, y, d };
    }
  }
  return best ?? { x: 5, y: 8, d: 0 };
}

function mapCompetitors(
  rep: Analysis,
  data: MarketSector,
  rivals: readonly (UserRival | null)[],
): MapCompetitor[] {
  const typeId = rep.type.id;
  const list: MapCompetitor[] = data.comp.length
    ? data.comp.map((c) => ({
        id: c.id,
        name: c.n,
        ty: c.ty,
        tyL: TYPE_LABEL[c.ty] ?? '',
        size: c.size,
        thr: c.thr,
        web: c.web,
        cuota: c.cuota,
        precio: c.precio,
        x: clamp(c.precio.x, 0.5, 9.5),
        y: clamp(c.esp, 0.5, 9.5),
        share: c.cuota.v,
        debil: c.debil,
        ataque: c.ataque,
        real: true,
        direct: false,
        kind: '',
        thrL: '',
      }))
    : rep.comps
        .filter((c) => c.ty !== 'diy' && c.ty !== 'free')
        .map((c) => ({
          id: c.id,
          name: c.name,
          ty: c.ty,
          tyL: c.tyL,
          size: c.size,
          thr: c.thr,
          web: '',
          cuota: {
            v: c.share,
            t: 'e' as const,
            m: 'Reparto estimado de la demanda por tipo de alternativa (perfil del sector)',
          },
          precio: {
            txt: c.price.l,
            x: clamp(10 - c.sc.precio, 0.5, 9.5),
            t: 'e' as const,
            m: 'Nota estimada de precio del perfil del sector',
          },
          x: clamp(10 - c.sc.precio, 0.5, 9.5),
          y: clamp(c.sc.personal, 0.5, 9.5),
          share: c.share,
          debil: c.weak.map((d) => `Es débil en ${DIMENSIONS[d].l.toLowerCase()}`),
          ataque: [c.gap],
          real: false,
          direct: false,
          kind: '',
          thrL: '',
        }));
  const sameKind = (c: MapCompetitor): boolean =>
    c.ty === typeId ||
    (typeId === 'suscripcion' && (c.ty === 'digital' || c.ty === 'fisico')) ||
    (typeId === 'digital' && c.ty === 'suscripcion');
  for (const c of list) c.direct = sameKind(c) && c.ty !== 'diy' && c.ty !== 'free';
  const real = list.filter((c) => c.ty !== 'diy' && c.ty !== 'free');
  while (list.filter((c) => c.direct).length < 2) {
    const next = real.filter((c) => !c.direct).sort((a, b) => b.thr - a.thr || b.share - a.share)[0];
    if (!next) break;
    next.direct = true;
  }
  while (list.filter((c) => c.direct).length > 3) {
    const next = list.filter((c) => c.direct).sort((a, b) => a.thr - b.thr || a.share - b.share)[0];
    if (!next) break;
    next.direct = false;
  }
  for (const c of list) {
    c.kind = c.direct ? 'Competidor directo' : 'Competidor indirecto';
    c.thrL = ['', 'Amenaza baja', 'Amenaza media', 'Amenaza alta'][c.thr] ?? '';
  }
  for (const r of rivals) {
    if (!r || typeof r.x !== 'number') continue;
    list.push({
      id: r.id,
      name: r.name,
      ty: 'servicio',
      tyL: 'Añadido por ti',
      size: '',
      thr: 2,
      web: '',
      cuota: { v: r.share, t: 'u', m: 'Dato que has escrito tú' },
      precio: { txt: `Precio ${priceLabel(r.x)}`, x: r.x, t: 'u', m: 'Dato que has escrito tú' },
      x: clamp(r.x, 0.5, 9.5),
      y: clamp(r.y ?? 5, 0.5, 9.5),
      share: r.share,
      debil: [],
      ataque: [],
      direct: true,
      user: true,
      kind: 'Añadido por ti',
      thrL: '',
    });
  }
  return list;
}

const STRATEGIES: Readonly<Record<Strategy, (gap: { pl: string; sl: string }) => { t: string; d: string }>> =
  {
    dif: (gap) => ({
      t: 'Entra por el hueco, no por la puerta grande',
      d: `Posiciónate donde casi no hay rivales (precio ${gap.pl}, personalización ${gap.sl}) y apóyate en tus propuestas de diferenciación.`,
    }),
    lean: () => ({
      t: 'Valida barato antes de gastar',
      d: 'Prueba con una landing, anuncios pequeños y tus primeros clientes antes de construir.',
    }),
    trust: () => ({
      t: 'Gana confianza con pruebas visibles',
      d: 'Testimonios, garantía y una propuesta clara reducen el riesgo que ve el cliente.',
    }),
    base: () => ({
      t: 'Ordena lo legal y lo operativo primero',
      d: 'Cumple la normativa y estandariza el servicio antes de crecer.',
    }),
  };
const STRATEGY_ORDER: readonly Strategy[] = ['dif', 'lean', 'trust', 'base'];

/** El flujo completo de Compite para un análisis (`LV.flow`), con tus ajustes del mercado y tus rivales. */
export function buildFlow(
  rep: Analysis,
  adjust: MarketAdjust = {},
  rivals: readonly (UserRival | null)[] = [],
): Flow {
  const data = marketFor(rep.sector.id);
  const econ = rep.econ;
  const niche = rep.signals.some((s) => s.id === 'nicho');
  const geoDef = rep.scope.id === 'local' ? 0.07 : 1;
  const geoM =
    rep.scope.id === 'local'
      ? 'Población de una gran ciudad entre la de España (≈ 3,4 M entre 49 M): ajusta el deslizador a tu zona'
      : rep.scope.id === 'nacional'
        ? 'Toda España'
        : 'Compite solo analiza España: los mercados fuera de España no están incluidos';
  const segDef = data.seg0 * (niche ? 0.5 : 1);
  const segM =
    `Parte del sector que atiende una propuesta como la tuya (≈ ${formatNumber(data.seg0 * 100, 0)} %` +
    `${niche ? ', a la mitad por tener un público concreto' : ''}). Es una suposición: ajústala`;
  const geo = adjust.geo != null ? clamp(adjust.geo / 100, 0.001, 1) : geoDef;
  const seg = adjust.seg != null ? clamp(adjust.seg / 100, 0.001, 1) : segDef;
  const tamV = data.tam.v;
  const sam = tamV * geo * seg;
  const clients = econ.reach;
  const som = Math.min((clients * econ.v) / 1e6, sam);
  const grow: Datum = data.gr ?? {
    v: rep.market.gr,
    u: '%',
    y: 2026,
    t: 'e',
    m: 'Perfil de sector de ValidLance (estimación orientativa); no hay una cifra publicada específica',
  };
  const market: Flow['market'] = {
    tam: data.tam,
    tamV,
    sam,
    som,
    geo,
    seg,
    geoDef,
    segDef,
    geoM,
    segM,
    clients,
    samShare: sam ? (som / sam) * 100 : 0,
    tamShare: tamV ? (sam / tamV) * 100 : 0,
    grow,
    alt: data.alt ?? [],
    base: data.base ?? [],
    note: data.nota,
    tamSrc: data.tamSrc ?? data.tam.src ?? null,
    isGeoCustom: adjust.geo != null,
    isSegCustom: adjust.seg != null,
  };
  const kw = (data.kw ?? []).map(([q, lo, hi]) => ({
    q,
    lo,
    hi,
    tier: hi >= 4e4 ? 'alto' : hi >= 8e3 ? 'medio' : 'bajo',
  }));

  const cpcG = Math.max(0.1, Math.round(data.cpc.usd * SUP.usdEur.v * SUP.esAdj.v * 20) / 20);
  const cpcM = Math.max(0.1, Math.round(SUP.metaEs.v * data.metaF * 100) / 100);
  const conv = Math.max(0.3, Math.round(data.conv.pct * SUP.newBrand.v * 10) / 10);
  const cpl = cpcG / (conv / 100);
  const cacAds = cpl / (SUP.leadCust.v / 100);
  const maxCac = Math.round(econ.ltv / 3);
  const ads: Flow['ads'] = {
    cpcG,
    cpcM,
    conv,
    cpl,
    cacAds,
    cacLo: cpcG / (data.conv.pct / 100) / (SUP.leadCust.v / 100),
    maxCac,
    ref: data.cpc,
    cv: data.conv,
    leadCust: SUP.leadCust.v,
    verdict: cacAds <= maxCac ? 'ok' : cacAds <= maxCac * 3 ? 'warn' : 'risk',
  };

  const comps = mapCompetitors(rep, data, rivals);
  const radius = (share: number): number => 0.35 + Math.sqrt(Math.max(share, 0.3)) * 0.18;
  const found = findGap(comps.map((c) => ({ x: c.x, y: c.y, r: radius(c.share) })));
  const gap = { ...found, pl: priceLabel(found.x), sl: specLabel(found.y) };
  const sumShare = comps.reduce((sum, c) => sum + (c.user ? 0 : c.share), 0);
  const top3 = comps
    .filter((c) => !c.user)
    .map((c) => c.share)
    .sort((a, b) => b - a)
    .slice(0, 3)
    .reduce((a, b) => a + b, 0);
  const eco: Flow['eco'] = {
    comps,
    me: { x: clamp(10 - rep.me.sc.precio, 0.5, 9.5), y: clamp(rep.me.sc.personal, 0.5, 9.5) },
    gap,
    sumShare,
    rest: Math.max(0, 100 - sumShare),
    top3,
    alts: rep.comps
      .filter((c) => c.ty === 'diy' || c.ty === 'free')
      .map((c) => ({ name: c.name, gap: c.gap })),
    shareOf: data.shareOf,
    radius,
  };

  const chain = buildChain(rep, data, ads, gap, top3);
  const plan = buildPlan(rep, chain.recs, ads);
  const prov = provenance(data, ads, comps, grow);
  return {
    rep,
    D: data,
    market,
    kw,
    ads,
    eco,
    chain,
    plan,
    prov,
    sup: SUP,
    key: `${rep.name}|${rep.sector.id}`,
  };
}

function buildChain(
  rep: Analysis,
  data: MarketSector,
  ads: Flow['ads'],
  gap: { pl: string; sl: string },
  top3: number,
): Flow['chain'] {
  const F = rep.F;
  const P = rep.P;
  const econ = rep.econ;
  const ratioPct = Math.round(econ.ratio * 100);
  const all: FlowRisk[] = [];
  const add = (
    kind: string,
    title: string,
    text: string,
    fix: string,
    score: number,
    strat: Strategy,
  ): void => {
    all.push({ kind, title, text, fix, score: clamp(Math.round(score), 0, 100), strat });
  };
  add(
    'mercado',
    rep.market.sat >= 70 ? 'Mercado muy concurrido' : 'Rivales ya consolidados',
    `Los tres mayores rivales del mapa suman ≈ ${formatNumber(top3, 0)} % ${data.shareOf} y la saturación estimada es del ${String(rep.market.sat)} %. Competir de frente es la apuesta más cara.`,
    `Entra por el hueco del mapa: precio ${gap.pl} y personalización ${gap.sl}.`,
    100 - F.room,
    'dif',
  );
  if (F.dif < 62)
    add(
      'dif',
      'Ser «uno más»',
      `Tu diferenciación es ${String(F.dif)}/100: con lo que cuentas hoy, el cliente no tendría una razón clara para elegirte.`,
      'Aplica al menos dos propuestas de diferenciación.',
      100 - F.dif,
      'dif',
    );
  add(
    'captacion',
    'Captar clientes cuesta caro',
    `Un cliente cuesta ≈ ${eur(econ.cac)} de media y deja ≈ ${eur(econ.ltv)} (relación ${formatNumber(econ.ltvcac, 1)}; lo sano es 3 o más). Solo con anuncios saldría a ≈ ${eur(Math.round(ads.cacAds))}.`,
    'Apóyate en canales baratos (alianzas, comunidad, boca a boca) y sube el valor por cliente.',
    100 - F.acq,
    'lean',
  );
  add(
    'capital',
    'Presupuesto justo',
    `Tu presupuesto (${eur(rep.budget)}) cubre el ${String(ratioPct)} % del mínimo orientativo (${eur(econ.min)}) y aguantaría ≈ ${formatNumber(Math.min(econ.runway, 99), 1)} meses de costes fijos.`,
    'Fija un tope de gasto y valida con pruebas manuales antes de construir.',
    rep.fixed.capital,
    'lean',
  );
  add(
    'normativo',
    'Normativa del sector',
    `${rep.sector.label} tiene una carga normativa de nivel ${String(P.n[9])} sobre 3: un incumplimiento puede costar más que todo tu presupuesto.`,
    'Revisa la ruta de trámites en Lanza y consulta a un profesional antes de vender.',
    rep.fixed.normativo,
    'base',
  );
  if (rep.me.sc.confianza <= 5)
    add(
      'confianza',
      'Marca nueva sin pruebas',
      `Las alternativas inspiran una confianza media de ${formatNumber(rep.market.mkt.confianza, 1)} sobre 10 y tú partes de ${String(rep.me.sc.confianza)}.`,
      'Consigue testimonios reales y una garantía simple.',
      (6 - rep.me.sc.confianza) * 18 + 30,
      'trust',
    );
  add(
    'claridad',
    'Idea poco definida',
    `Falta concretar ${rep.missing[0] ?? 'el público, el problema o el precio'}; sin eso la confianza del análisis es ${rep.confidence.l.toLowerCase()}.`,
    'Reescribe la idea con cliente, problema, precio y canal de llegada.',
    rep.fixed.claridad,
    'trust',
  );
  add(
    'operativa',
    'Operativa exigente',
    P.o,
    'Documenta el proceso y empieza con un piloto reducido.',
    100 - F.ops,
    'base',
  );
  add(
    'sector',
    'Fallo típico del sector',
    P.f,
    'Define una regla clara y contrástala con alguien del sector antes de lanzar.',
    38,
    'lean',
  );
  all.sort((a, b) => b.score - a.score);
  const risks: FlowRisk[] = [];
  const seen = new Set<string>();
  for (const r of all) {
    if (risks.length < 4 && !seen.has(r.kind) && (risks.length < 3 || r.score >= 30)) {
      seen.add(r.kind);
      risks.push(r);
    }
  }
  risks.forEach((r, i) => {
    r.id = `r${String(i + 1)}`;
    r.sev = r.score >= 65 ? 3 : r.score >= 40 ? 2 : 1;
  });
  const recs: FlowRecommendation[] = rep.recs.map((r) => ({
    ...r,
    strat: REC_STRATEGY[r.id] ?? 'lean',
    ms: REC_MILESTONES[r.id] ?? [],
  }));
  const used = new Set<Strategy | undefined>(recs.map((r) => r.strat));
  for (const r of risks) if (!used.has(r.strat)) r.strat = 'lean';
  const strats = STRATEGY_ORDER.filter((s) => used.has(s) && risks.some((r) => r.strat === s)).map((s) => ({
    id: s,
    ...STRATEGIES[s](gap),
    risks: risks.filter((r) => r.strat === s).map((r) => r.id ?? ''),
    recs: recs.filter((r) => r.strat === s).map((r) => r.id),
  }));
  const ids = strats.map((s) => s.id);
  for (const r of recs) if (!r.strat || !ids.includes(r.strat)) r.strat = ids[0];
  for (const s of strats) s.recs = recs.filter((r) => r.strat === s.id).map((r) => r.id);
  return { risks, strats, recs };
}

function buildPlan(rep: Analysis, recs: FlowRecommendation[], ads: Flow['ads']): Flow['plan'] {
  const phases: FlowPhase[] = rep.road.map((phase) => {
    const [w0, w1] = PHASE_WEEKS[phase.id] ?? [1, 1];
    const weeks = w1 - w0 + 1;
    const n = phase.ms.length;
    const ms = phase.ms.map((m, i) => {
      const start = w0 + Math.floor((i * weeks) / n);
      const end = Math.max(start, w0 + Math.ceil(((i + 1) * weeks) / n) - 1);
      return { ...m, w0: start, w1: end, eur: Math.round(phase.eur / n / 10) * 10 };
    });
    return { ...phase, w0, w1, weeks, ms };
  });
  const byId = new Map<string, FlowMilestone>();
  for (const phase of phases) {
    for (const m of phase.ms) {
      m.ph = phase.id;
      byId.set(m.id, m);
    }
  }
  for (const r of recs) {
    const linked = r.ms.map((id) => byId.get(id)).filter((m): m is FlowMilestone => !!m);
    r.when = linked.slice().sort((a, b) => a.w0 - b.w0)[0] ?? null;
    r.msObj = linked;
  }
  const testPhase = phases.find((p) => p.id === 'f2');
  const goal = 30;
  const need = Math.ceil(goal / (ads.conv / 100));
  const adBudget = testPhase?.eur ?? 0;
  const canClicks = adBudget ? Math.floor(adBudget / ads.cpcG) : 0;
  const canLeads = Math.floor((canClicks * ads.conv) / 100);
  return {
    phases,
    test: {
      goal,
      need,
      needCost: Math.round(need * ads.cpcG),
      adBudget,
      canClicks,
      canLeads,
      canCust: Math.round((canLeads * SUP.leadCust.v) / 100),
      enough: canLeads >= goal,
    },
    weeks: 52,
    total: rep.budget,
    first: phases.reduce((sum, p) => sum + (p.w1 <= 12 ? p.eur : 0), 0),
    msCount: phases.reduce((sum, p) => sum + p.ms.length, 0),
  };
}

/** De dónde sale cada cifra: cuántas son publicadas y cuántas estimadas, y la lista de fuentes. */
function provenance(
  data: MarketSector,
  ads: Flow['ads'],
  comps: readonly MapCompetitor[],
  grow: Datum,
): Flow['prov'] {
  const sources = new Map<string, ProvSource>();
  const cite = (src: SourceRef | null | undefined, use: string): void => {
    if (!src?.u) return;
    const entry = sources.get(src.u) ?? { n: src.n, u: src.u, uses: [] };
    sources.set(src.u, entry);
    if (use && !entry.uses.includes(use)) entry.uses.push(use);
  };
  cite(data.tam.src ?? data.tamSrc, 'Tamaño del mercado');
  for (const a of data.alt ?? []) cite(a.d.src, a.l);
  for (const b of data.base ?? []) cite(b.d.src, b.l);
  if (data.gr) cite(data.gr.src, 'Crecimiento');
  cite(ads.ref.s, 'Referencia de coste por clic');
  cite(ads.cv.s, 'Referencia de conversión');
  cite(SUP.metaEs.src, 'Coste por clic en Meta');
  for (const c of comps) {
    if (c.cuota.src) cite(c.cuota.src, `Cuota de ${c.name}`);
    if (c.precio.src) cite(c.precio.src, `Precio de ${c.name}`);
  }
  let published = 0;
  let estimated = 0;
  const count = (t: string): void => {
    if (t === 'p') published++;
    else if (t === 'e') estimated++;
  };
  count(data.tam.t);
  count(grow.t);
  estimated += 5;
  count('p');
  for (const c of comps) {
    if (c.user) continue;
    count(c.cuota.t);
    count(c.precio.t);
  }
  return { p: published, e: estimated, sources: [...sources.values()] };
}
