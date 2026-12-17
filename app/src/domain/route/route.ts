/**
 * La hoja de ruta de Astro: copia fiel de `LV.route` de la clásica (funciones puras).
 * Con tu perfil (tiempo, dinero, situación y objetivo) y cómo va tu proyecto, prepara los pasos,
 * los reparte en semanas según tus horas y dice qué toca esta semana.
 */
import { PROFILE_OPTIONS } from '../../data/classic.generated';

export type ProfileQuestion = 'occ' | 'res' | 'goal' | 'hours' | 'when' | 'cap';

/** Tu perfil tal como lo guarda la clásica en `me`. */
export interface Profile {
  readonly name: string;
  readonly occ: string;
  readonly res: readonly string[];
  readonly goal: string;
  readonly goalTxt: string;
  readonly hours: number;
  readonly when: readonly string[];
  readonly cap: string;
  readonly done: boolean;
  readonly skip: boolean;
}

/** Lo que la ruta necesita saber de tu proyecto (`LV.rt.ctx()` de la clásica). */
export interface RouteContext {
  /** Familia del modelo: saas, shop, serv, info, trade, crea… («» si no hay). */
  readonly fam: string;
  readonly idea: boolean;
  /** Ya generaste el análisis de mercado. */
  readonly ran: boolean;
  /** Ya probaste tu precio en Estrategia. */
  readonly est: boolean;
  readonly landPub: boolean;
  readonly landVisited: boolean;
  readonly progress: { readonly valida: number; readonly lanza: number };
}

export type RouteModule = '' | 'compite' | 'valida' | 'genera' | 'lanza' | 'panel';

export interface RouteStep {
  readonly id: string;
  /** Fase 1 a 4. */
  readonly ph: number;
  readonly t: string;
  /** Horas. */
  readonly h: number;
  readonly mod: RouteModule;
  readonly why: string;
  /** Semanas mínimas (hay que esperar respuestas, clientes…). */
  readonly min: number;
  /** Semana en la que empieza y en la que acaba. */
  readonly w: number;
  readonly we: number;
}

export interface RouteWeek {
  readonly n: number;
  readonly h: number;
  readonly ids: readonly string[];
  /** Semana de espera (sin trabajo nuevo). */
  readonly wait?: true;
}

export interface RoutePhase {
  readonly id: number;
  readonly t: string;
  readonly goal: string;
  readonly steps: readonly RouteStep[];
  readonly w0: number;
  readonly w1: number;
  readonly h: number;
}

export interface Route {
  readonly v: 1;
  readonly fam: string;
  readonly hours: number;
  /** Horas útiles por semana (el 80 % de las que tienes, al menos 1,5). */
  readonly usable: number;
  readonly total: number;
  readonly weeks: readonly RouteWeek[];
  readonly nWeeks: number;
  readonly phases: readonly RoutePhase[];
  readonly steps: readonly RouteStep[];
  readonly notes: readonly string[];
  /** Minutos de cada bloque de trabajo y cuántos bloques a la semana. */
  readonly block: number;
  readonly nBlocks: number;
}

/** Pasos hechos a mano (`route.done`: id → cuándo) o marcados solos (`auto`). */
export type DoneMap = Readonly<Record<string, unknown>>;

export const ROUTE_OPTIONS = PROFILE_OPTIONS;

/** Texto de una opción del perfil («Estudio», «Hasta 3 h»…). */
export function optionLabel(question: ProfileQuestion, id: string | number): string {
  return ROUTE_OPTIONS[question].find((option) => String(option.id) === String(id))?.l ?? '';
}

const CAP_EUR: Readonly<Record<string, number>> = { c0: 0, c1: 300, c2: 1500, c3: 5000 };

/** Dinero aproximado según tu respuesta de presupuesto (`null` si no contestaste). */
export function capEur(profile: Pick<Profile, 'cap'>): number | null {
  return CAP_EUR[profile.cap] ?? null;
}

/** Horas a la semana (5 si no contestaste). */
export function weeklyHours(profile: Pick<Profile, 'hours'>): number {
  return profile.hours > 0 ? profile.hours : 5;
}

/** Minutos de cada bloque de trabajo según tus horas. */
export function blockMinutes(hours: number): number {
  return hours <= 3 ? 60 : hours <= 8 ? 90 : 120;
}

const has = (profile: Profile, id: string): boolean => profile.res.includes(id);
const round50 = (value: number): number => Math.max(0, Math.round(value / 50) * 50);

/** Producto mínimo de cada familia: [tarea, horas, por qué]. */
const MVP: Readonly<Record<string, readonly [string, number, string]>> = {
  saas: [
    'Haz una maqueta o un prototipo sin código y pruébalo con 5 personas de tu público',
    6,
    'Software: se valida con una maqueta antes de programar.',
  ],
  shop: [
    'Pide muestras o un lote mínimo y haz buenas fotos del producto',
    5,
    'Producto físico: no compres stock hasta que alguien pague.',
  ],
  serv: [
    'Define un paquete cerrado de servicio, con precio y plazo',
    2,
    'Servicios: un paquete claro se vende mejor que «hago de todo».',
  ],
  info: [
    'Esquematiza tu curso o guía y haz una sesión piloto gratis con 5 personas',
    5,
    'Formación: el piloto te dice qué se entiende y qué falta.',
  ],
  trade: [
    'Documenta tu método y pruébalo en simulación; no operes con dinero real hasta tener resultados',
    6,
    'Finanzas: sin promesas de rentabilidad y con prudencia.',
  ],
  crea: [
    'Publica 10 piezas en una sola plataforma, con un tema claro',
    8,
    'Contenido: la constancia en un nicho pesa más que la variedad.',
  ],
};
const MVP_DEFAULT: readonly [string, number, string] = [
  'Haz la versión mínima de tu oferta y pruébala con 5 personas',
  4,
  'Lo mínimo que se puede vender hoy.',
];

/** Primeros clientes de cada familia. */
const FIRST: Readonly<Record<string, string>> = {
  saas: 'Consigue 3 personas que paguen, o prometan pagar por adelantado',
  shop: 'Vende tus primeras 10 unidades a tu círculo y a comunidades de tu público',
  serv: 'Cierra tus 3 primeros clientes a precio de lanzamiento',
  info: 'Abre la preventa con lista de espera y cobra a las primeras personas',
  trade: 'Publica contenido educativo (sin prometer rentabilidades) y mide cuánta gente se apunta',
  crea: 'Consigue tus primeros 100 seguidores fieles y tu primer ingreso (afiliación o colaboración)',
};

const PHASES = [
  { id: 1, t: 'Idea y mercado', goal: 'Saber si hay un problema real y sitio para ti' },
  { id: 2, t: 'Prueba de demanda', goal: 'Comprobar con datos que alguien lo quiere' },
  { id: 3, t: 'Decisión', goal: 'Seguir, ajustar o parar con criterio' },
  { id: 4, t: 'Lanzamiento', goal: 'Primeros clientes y trámites mínimos' },
] as const;

type Draft = Omit<RouteStep, 'w' | 'we'> & { w: number; we: number };

/** El paso de visitas según tu presupuesto: [tarea, horas]. */
function trafficStep(cap: string, money: number | null): readonly [string, number] {
  if (cap === 'c0' || money === 0) {
    return [
      'Consigue tus primeras 100 visitas sin gastar: tu círculo, 3 comunidades donde esté tu público y 20 mensajes directos',
      3,
    ];
  }
  if (cap === 'c1') {
    return [
      'Consigue tus primeras 100 visitas con tu círculo y comunidades; si quieres, prueba un anuncio de hasta 50 €',
      3,
    ];
  }
  if (money) {
    const ad = Math.min(300, Math.max(100, round50(money * 0.1)));
    return [
      `Consigue tus primeras 100 visitas con tu círculo y un anuncio de prueba de hasta ${String(ad)} € (nunca más del 10 % de tu capital antes de ver demanda)`,
      3.5,
    ];
  }
  return [
    'Consigue tus primeras 100 visitas: tu círculo, comunidades de tu público y mensajes directos; gasta solo si ya hay señal',
    3,
  ];
}

/** Prepara la ruta completa (`build` de la clásica). */
export function buildRoute(profile: Profile, ctx: Partial<RouteContext> = {}): Route {
  const fam = ctx.fam && ctx.fam !== 'gen' ? ctx.fam : '';
  const hours = weeklyHours(profile);
  const cap = profile.cap;
  const money = capEur(profile);
  const employed = profile.occ === 'emp';
  const student = profile.occ === 'est';
  const firstTime = has(profile, 'nov') || !has(profile, 'exp');
  const experienced = has(profile, 'exp');
  const partner = has(profile, 'soc');
  const goal = profile.goal;
  const littleTime = hours <= 3;
  const steps: Draft[] = [];
  const add = (id: string, ph: number, t: string, h: number, mod: RouteModule, why: string, min = 0) =>
    steps.push({ id, ph, t, h: Math.max(0.5, Math.round(h * 2) / 2), mod, why, min, w: 0, we: 0 });

  if (firstTime && !experienced) {
    add(
      'learn',
      1,
      'Lee la guía de Astro y entiende los 5 números que mandan: precio, coste por cliente, margen, clientes necesarios y plazo',
      1.5,
      '',
      'Con estos números sabrás si tu idea sale a cuenta.',
    );
  }
  if (!ctx.idea) {
    add(
      'idea',
      1,
      'Escribe tu idea en una frase: qué vendes, a quién y cuánto cobrarías',
      0.5,
      'compite',
      'Sin una idea concreta no hay nada que validar.',
    );
  }
  add(
    'compete',
    1,
    'Genera el análisis en Compite y lee el resumen: mercado, rivales y hueco',
    1,
    'compite',
    'Te dice si el mercado es grande y si hay sitio para ti.',
  );
  if (goal === 'vivir') {
    add(
      'income',
      1,
      'Calcula cuántos clientes necesitas para llegar a tus ingresos objetivo',
      1,
      'compite',
      'Tu objetivo mensual se traduce en un número de clientes.',
    );
  }
  add(
    'price',
    1,
    'Prueba tu precio y tu público en Estrategia',
    1.5,
    'compite',
    'El precio decide el margen y cuántos clientes necesitas.',
  );
  add(
    'talk',
    1,
    'Habla con 10 personas de tu público: pregunta cómo lo resuelven hoy, no vendas',
    4,
    'valida',
    'Es la señal más barata y más fiable de que el problema existe.',
    1,
  );
  add(
    'land',
    2,
    'Crea tu landing en Genera con un titular claro y un solo botón',
    2,
    'genera',
    'Es tu escaparate de pruebas: mide interés antes de construir.',
  );
  add(
    'survey',
    2,
    'Prepara la encuesta de Valida (10 preguntas cortas)',
    1,
    'valida',
    'Convierte opiniones en números.',
  );
  const [trafficText, trafficHours] = trafficStep(cap, money);
  add('traffic', 2, trafficText, trafficHours, 'valida', 'Con menos de 100 visitas las cifras engañan.', 2);
  add(
    'measure',
    2,
    'Anota visitas, registros y respuestas en Valida y mira el veredicto',
    1,
    'valida',
    'Decides con datos, no con intuición.',
  );
  if (!littleTime || cap !== 'c0') {
    add(
      'presell',
      2,
      'Pide un pago simbólico o una preventa a quien dijo que sí',
      2,
      'valida',
      'Pagar es la prueba de demanda más fuerte.',
      1,
    );
  }
  add(
    'decide',
    3,
    'Revisa el Go / No-Go del Panel y decide: seguir, ajustar o parar',
    1,
    'panel',
    'Parar a tiempo también es un buen resultado.',
  );
  const mvp = (fam && MVP[fam]) || MVP_DEFAULT;
  add('mvp', 4, mvp[0], mvp[1], '', mvp[2], 1);
  if (partner) {
    add(
      'roles',
      4,
      'Reparte quién habla con clientes, quién construye y quién cuida el dinero',
      1,
      '',
      'Con socios, lo no hablado se convierte en conflicto.',
    );
  }
  add(
    'legal',
    4,
    employed
      ? 'Mira los trámites en Lanza y comprueba antes si tu contrato permite tener un negocio propio'
      : 'Mira los trámites y costes de tu modelo en Lanza',
    1.5,
    'lanza',
    employed
      ? 'Compaginar empleo y negocio exige revisar tu contrato; consúltalo con una gestoría o con tu empresa.'
      : 'Lo mínimo para empezar en orden; confírmalo con una gestoría.',
  );
  add(
    'first',
    4,
    FIRST[fam] ?? 'Consigue tus 3 primeros clientes de pago',
    6,
    '',
    'Tres clientes que pagan valen más que mil visitas.',
    3,
  );
  if (student && goal === 'clase') {
    add(
      'present',
      4,
      'Prepara la entrega: tus números, lo que aprendiste y la decisión Go / No-Go',
      3,
      'panel',
      'Es lo que valora tu profesorado.',
    );
  }
  add(
    'review',
    4,
    'Haz una revisión semanal de 20 minutos: qué probé, qué aprendí, qué cambio',
    0.5,
    '',
    'Un hábito pequeño mantiene el ritmo.',
  );

  // Reparto en semanas: se llena cada semana con las horas útiles; los pasos con espera mínima
  // ocupan semanas aunque no haya trabajo.
  const usable = Math.max(1.5, Math.round(hours * 0.8 * 2) / 2);
  let week = 1;
  let used = 0;
  const weeks: { n: number; h: number; ids: string[]; wait?: true }[] = [{ n: 1, h: 0, ids: [] }];
  for (const step of steps) {
    let left = step.h;
    let first = true;
    while (left > 0) {
      if (used >= usable - 0.01) {
        week++;
        used = 0;
        weeks.push({ n: week, h: 0, ids: [] });
      }
      const chunk = Math.min(left, usable - used);
      used += chunk;
      left -= chunk;
      const current = weeks[weeks.length - 1];
      if (current) {
        current.h += chunk;
        if (!current.ids.includes(step.id)) current.ids.push(step.id);
      }
      if (first) {
        step.w = week;
        first = false;
      }
      step.we = week;
    }
    if (step.min && step.we < step.w + step.min - 1) {
      step.we = step.w + step.min - 1;
      while (weeks.length < step.we) weeks.push({ n: weeks.length + 1, h: 0, ids: [step.id], wait: true });
      week = step.we;
      used = usable;
    }
  }

  const total = steps.reduce((sum, step) => sum + step.h, 0);
  const nWeeks = weeks.length;
  const phases: RoutePhase[] = PHASES.map((phase) => {
    const mine = steps.filter((step) => step.ph === phase.id);
    return {
      steps: mine,
      w0: mine[0]?.w ?? 0,
      w1: mine[mine.length - 1]?.we ?? 0,
      h: mine.reduce((sum, step) => sum + step.h, 0),
      ...phase,
    };
  });

  const notes: string[] = [];
  if (littleTime)
    notes.push('Con hasta 3 h a la semana, haz **una sola cosa por semana** y no abras frentes nuevos.');
  if (nWeeks > 18) {
    notes.push(
      `A este ritmo tardarías ≈ ${String(nWeeks)} semanas. Propuesta: quédate con la **prueba mínima** (landing + 30 respuestas) y decide con eso.`,
    );
  }
  if (employed) {
    notes.push(
      'Tienes empleo: **no lo dejes** hasta tener clientes de pago estables y gastos de unos meses ahorrados.',
    );
  }
  if (student) {
    notes.push(
      'Estudias: en semanas de exámenes baja a **1 bloque** y retoma después; la ruta se desplaza, no se pierde.',
    );
  }
  if (cap === 'c0')
    notes.push('Sin presupuesto: usa solo canales gratuitos hasta que haya demanda demostrada.');
  else if (money)
    notes.push('Capital: **no gastes más del 20 %** antes de tener una señal clara de demanda.');
  if (partner) notes.push('Con socio/a: acordad por escrito el reparto de tareas y de beneficios.');

  const block = blockMinutes(hours);
  return {
    v: 1,
    fam,
    hours,
    usable,
    total,
    weeks,
    nWeeks,
    phases,
    steps,
    notes,
    block,
    nBlocks: Math.max(1, Math.round(hours / (block / 60))),
  };
}

/** Huella del perfil y del proyecto: si cambia, la ruta se vuelve a preparar (`sig` de la clásica). */
export function routeSignature(profile: Profile, ctx: Partial<RouteContext> = {}): string {
  return [
    profile.occ,
    [...profile.res].sort().join('+'),
    profile.goal,
    profile.hours,
    profile.cap,
    ctx.fam ?? '',
    ctx.idea ? 1 : 0,
  ].join('|');
}

/** Pasos que se marcan solos por lo que ya hiciste en la app (`auto` de la clásica). */
export function autoDone(ctx: Partial<RouteContext>): Record<string, 1> {
  const marks: Record<string, number> = {};
  const progress = ctx.progress ?? { valida: 0, lanza: 0 };
  if (ctx.idea) marks['idea'] = 1;
  if (ctx.ran) {
    marks['compete'] = 1;
    marks['income'] = ctx.est ? 1 : 0;
  }
  if (ctx.est) marks['price'] = 1;
  if (ctx.landPub || ctx.landVisited) marks['land'] = ctx.landPub ? 1 : 0;
  if (progress.valida >= 100) {
    marks['survey'] = 1;
    marks['traffic'] = 1;
    marks['measure'] = 1;
  } else if (progress.valida >= 40) {
    marks['survey'] = 1;
  }
  if (progress.lanza >= 40) marks['legal'] = 1;
  const result: Record<string, 1> = {};
  for (const [id, value] of Object.entries(marks)) if (value) result[id] = 1;
  return result;
}

export function isStepDone(id: string, done: DoneMap, auto: DoneMap = {}): boolean {
  return Boolean(done[id]) || Boolean(auto[id]);
}

export interface RouteProgress {
  readonly n: number;
  readonly total: number;
  /** Porcentaje según las horas hechas. */
  readonly pct: number;
  readonly h: number;
  readonly hTotal: number;
}

export function routeProgress(route: Route, done: DoneMap, auto: DoneMap = {}): RouteProgress {
  let n = 0;
  let h = 0;
  for (const step of route.steps) {
    if (isStepDone(step.id, done, auto)) {
      n++;
      h += step.h;
    }
  }
  return {
    n,
    total: route.steps.length,
    pct: Math.round((100 * h) / Math.max(1, route.total)),
    h,
    hTotal: route.total,
  };
}

/** Los siguientes pasos sin hacer. */
export function nextSteps(route: Route, done: DoneMap, auto: DoneMap = {}, count = 3): readonly RouteStep[] {
  return route.steps.filter((step) => !isStepDone(step.id, done, auto)).slice(0, count || 3);
}

export interface RouteThisWeek {
  /** Número de semana (0 si ya está todo). */
  readonly n: number;
  readonly steps: readonly RouteStep[];
  readonly h: number;
}

/** Lo que toca esta semana: la semana del primer paso pendiente. */
export function thisWeek(route: Route, done: DoneMap, auto: DoneMap = {}): RouteThisWeek {
  const pending = route.steps.filter((step) => !isStepDone(step.id, done, auto));
  const first = pending[0];
  if (!first) return { n: 0, steps: [], h: 0 };
  const n = first.w;
  const steps = pending.filter((step) => step.w <= n && step.we >= n);
  return {
    n,
    steps,
    h: Math.min(
      route.usable,
      steps.reduce((sum, step) => sum + step.h, 0),
    ),
  };
}

const SLOTS: Readonly<Record<string, readonly (readonly [string, string])[]>> = {
  man: [
    ['Lun', 'por la mañana'],
    ['Mié', 'por la mañana'],
    ['Vie', 'por la mañana'],
  ],
  tar: [
    ['Mar', 'por la tarde'],
    ['Jue', 'por la tarde'],
    ['Lun', 'por la tarde'],
  ],
  noc: [
    ['Lun', 'por la noche'],
    ['Mié', 'por la noche'],
    ['Jue', 'por la noche'],
  ],
  fin: [
    ['Sáb', 'por la mañana'],
    ['Dom', 'por la tarde'],
  ],
};

/** Huecos de la semana para reservar tus bloques («Lun por la noche»…). */
export function weekSlots(
  profile: Pick<Profile, 'when' | 'occ'>,
  route?: Pick<Route, 'nBlocks'>,
): readonly string[] {
  const preferred = profile.when.length
    ? profile.when
    : profile.occ === 'emp'
      ? ['noc', 'fin']
      : profile.occ === 'est'
        ? ['tar', 'fin']
        : ['man', 'tar'];
  const moments = preferred.filter((id) => SLOTS[id]);
  const wanted = route ? route.nBlocks : 2;
  const slots: string[] = [];
  const seen = new Set<string>();
  for (let i = 0; slots.length < wanted && i < 8 && moments.length; i++) {
    const options = SLOTS[moments[i % moments.length] ?? ''] ?? [];
    const slot = options[Math.floor(i / moments.length) % options.length];
    if (!slot) continue;
    const key = slot.join(' ');
    if (!seen.has(key)) {
      seen.add(key);
      slots.push(`${slot[0]} ${slot[1]}`);
    }
  }
  return slots;
}
