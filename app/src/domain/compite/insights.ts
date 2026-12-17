/** Puntos fuertes y riesgos del informe de Compite, igual que en la clásica. */
import type { AnalysisBase } from './analyze';
import { DIMENSIONS, comma, eur, round1 } from './shared';

export interface Strength {
  readonly t: string;
  readonly d: string;
  readonly k: 'ventaja' | 'oportunidad';
  readonly w: number;
}

export interface Issue {
  readonly t: string;
  readonly d: string;
  readonly sev: number;
  readonly fix: string;
}

export interface Diffs {
  ops: Issue[];
  barrier: Issue[];
  hidden: Issue[];
  fail: Issue[];
}

export function buildStrengths(r: AnalysisBase): Strength[] {
  const { comps, market, econ: v, F, P, type } = r;
  const list: Strength[] = [];
  const on = new Set(r.signals.map((s) => s.id));
  const count = (dim: keyof typeof r.me.sc, test: (value: number) => boolean): number =>
    comps.filter((c) => test(c.sc[dim])).length;
  const add = (t: string, d: string, k: Strength['k'], w: number): void => {
    list.push({ t, d, k, w });
  };
  const n = String(comps.length);

  if (on.has('personal'))
    add(
      'Personalización',
      `Solo ${String(count('personal', (x) => x >= 7))} de ${n} alternativas se adaptan bien a cada persona; ahí tienes ventaja.`,
      'ventaja',
      9,
    );
  if (on.has('verif'))
    add(
      'Confianza demostrable',
      `${String(count('confianza', (x) => x <= 6))} de ${n} alternativas inspiran una confianza media o baja: una garantía visible te distingue.`,
      'ventaja',
      9,
    );
  if (on.has('exp'))
    add(
      'Credenciales del equipo',
      'La experiencia o titulación compensa el principal handicap de una marca nueva: la confianza.',
      'ventaja',
      8,
    );
  if (on.has('nicho'))
    add(
      'Público concreto',
      `Hablar a un grupo definido reduce el coste de captación (≈ ${String(v.cac)} € por cliente) y la saturación efectiva.`,
      'ventaja',
      10,
    );
  if (on.has('ia'))
    add(
      'Automatización',
      'Automatizar tareas repetitivas permite atender más clientes con el mismo equipo.',
      'ventaja',
      6,
    );
  if (on.has('eco'))
    add(
      'Sostenibilidad',
      'Un argumento cada vez más valorado que permite justificar un precio algo mayor.',
      'oportunidad',
      6,
    );
  if (on.has('premium'))
    add(
      'Calidad percibida',
      'Competir por calidad evita la guerra de precios con las alternativas gratuitas.',
      'ventaja',
      6,
    );
  if (on.has('rapidez'))
    add(
      'Rapidez de respuesta',
      `El tiempo hasta el primer resultado pesa mucho en la decisión; la media del sector es ${comma(market.mkt.rapidez)} sobre 10.`,
      'ventaja',
      6,
    );
  if (on.has('comunidad'))
    add(
      'Efecto comunidad',
      'Una comunidad activa baja el coste de captar y sube la retención.',
      'oportunidad',
      7,
    );
  if (on.has('local'))
    add(
      'Cercanía',
      'La proximidad es difícil de copiar para los grandes y reduce el coste de captación local.',
      'ventaja',
      5,
    );
  if (on.has('precio'))
    add(
      'Precio competitivo',
      `Ayuda a entrar, pero cuida el margen: ${String(Math.round(((v.unit * 12) / Math.max(v.v, 1)) * 100))} % de cada euro vuelve como margen.`,
      'ventaja',
      3,
    );
  for (const prop of r.allProps.filter((p) => p.have)) {
    add(
      `Ya lo incluyes: ${prop.title.toLowerCase()}`,
      `Es una propuesta de Océano Azul: «${prop.unique}». Resáltala en tu mensaje.`,
      'ventaja',
      8,
    );
  }
  const gap = market.gaps[0];
  if (gap)
    add(
      `Hueco en ${DIMENSIONS[gap.d].l.toLowerCase()}`,
      `Ninguna alternativa supera un 8 de 10 y la media es ${comma(gap.mkt)}: nadie lo resuelve bien todavía.`,
      'oportunidad',
      7,
    );
  if (market.trend.cls === 'ok')
    add(
      'Mercado en crecimiento',
      `El sector crece alrededor de un ${String(market.gr)} % anual (estimación orientativa), lo que facilita captar clientes nuevos.`,
      'oportunidad',
      6,
    );
  if (v.ratio >= 1.3)
    add(
      'Presupuesto suficiente para validar',
      `Tu presupuesto cubre ${comma(round1(v.ratio))} veces el mínimo orientativo de arranque (${eur(v.min)}).`,
      'ventaja',
      6,
    );
  if (v.mg >= 0.6)
    add(
      'Margen alto',
      `Cada cliente deja alrededor de un ${String(Math.round(v.mg * 100))} % de margen bruto estimado.`,
      'ventaja',
      5,
    );
  if (v.life >= 14)
    add(
      'Relación duradera',
      `Un cliente suele quedarse ≈ ${String(v.life)} meses: puedes invertir más en captarlo.`,
      'oportunidad',
      5,
    );
  if (type.id === 'digital' || type.id === 'suscripcion')
    add(
      'Escala con poco coste',
      'Atender al cliente número 1.000 cuesta mucho menos que al número 10.',
      'oportunidad',
      4,
    );
  if (F.ops >= 70)
    add(
      'Operativa sencilla',
      'Pocos requisitos legales y de logística: puedes arrancar con un piloto en semanas.',
      'ventaja',
      4,
    );
  if (list.length < 3 && F.dem >= 55)
    add(
      'Demanda ya existente',
      `La gente ya busca soluciones a este problema: la puntuación de demanda estimada es ${String(F.dem)} sobre 100.`,
      'oportunidad',
      3,
    );
  if (list.length < 3)
    add(
      'Agilidad de un proyecto pequeño',
      'Puedes probar una propuesta y cambiarla en días; a las empresas grandes les cuesta meses.',
      'ventaja',
      2,
    );
  if (list.length < 3)
    add(
      'Problema real y frecuente',
      `Hay un problema que hoy se resuelve con parches: ${(P.c[4]?.[6] ?? '').replace(/\.$/, '').toLowerCase()}.`,
      'oportunidad',
      1,
    );
  list.sort((a, b) => b.w - a.w);
  const out: Strength[] = [];
  const seen = new Set<string>();
  for (const s of list) {
    if (out.length < 5 && !seen.has(s.t)) {
      seen.add(s.t);
      out.push(s);
    }
  }
  return out;
}

const HIDDEN_BY_TYPE = {
  digital: [
    'Herramientas y pasarela de pago',
    'Suscripciones de software, dominio y comisión de la pasarela de pago por cada cobro.',
  ],
  servicio: [
    'Desplazamientos y tiempo no facturable',
    'Visitas, presupuestos y gestiones que no se cobran pero consumen jornadas.',
  ],
  fisico: [
    'Embalaje, mermas y devoluciones',
    'Cada devolución o producto dañado resta margen y se suma al envío.',
  ],
  marketplace: [
    'Fraude, contracargos y atención a ambos lados',
    'Hay que resolver disputas entre quien ofrece y quien compra.',
  ],
  suscripcion: [
    'Bajas y cobros fallidos',
    'Una parte de las suscripciones se pierde cada mes por tarjetas caducadas o bajas.',
  ],
} as const;

export function buildDiffs(r: AnalysisBase): Diffs {
  const { econ: a, F, P, type, scope, market, me } = r;
  const kind = type.id;
  const out: Diffs = { ops: [], barrier: [], hidden: [], fail: [] };
  const add = (group: keyof Diffs, t: string, d: string, sev: number, fix: string): void => {
    out[group].push({ t, d, sev, fix });
  };
  const ratioPct = Math.round(a.ratio * 100);
  const runway = Math.round(a.runway * 10) / 10;

  add(
    'ops',
    'Riesgo propio del sector',
    P.o,
    P.n[8] >= 4 ? 3 : 2,
    'Documenta el proceso y empieza con un piloto reducido antes de abrir a todo el mundo.',
  );
  if (kind === 'digital')
    add(
      'ops',
      'Soporte y mantenimiento continuos',
      'Un producto digital nunca está terminado: cada incidencia resta tiempo de desarrollo.',
      2,
      'Empieza con un prototipo sin código y automatiza las respuestas frecuentes.',
    );
  if (kind === 'servicio')
    add(
      'ops',
      'Tu tiempo es el cuello de botella',
      'Cada cliente nuevo consume horas tuyas y el servicio no escala solo.',
      2,
      'Empaqueta el servicio en un proceso repetible y delega las tareas rutinarias.',
    );
  if (kind === 'fisico')
    add(
      'ops',
      'Stock, envíos y devoluciones',
      'La logística de un producto físico complica todo desde el primer pedido.',
      3,
      'Valida con preventa y trabaja con proveedores que sirvan bajo pedido.',
    );
  if (kind === 'marketplace')
    add(
      'ops',
      'Arranque en frío',
      'Sin oferta no hay demanda y sin demanda no hay oferta: es el fallo más habitual de las plataformas.',
      3,
      'Empieza por un lado del mercado, en una sola zona, y cierra tú las primeras operaciones.',
    );
  if (kind === 'suscripcion')
    add(
      'ops',
      'La retención sostiene el negocio',
      'Si la gente se da de baja al segundo mes, captar nuevos clientes nunca compensa.',
      2,
      'Mide la continuidad del segundo mes y mejora el primer uso antes de captar más.',
    );
  if (scope.id !== 'local')
    add(
      'ops',
      'Alcance demasiado amplio para empezar',
      `Operar en ${scope.l.toLowerCase()} multiplica los costes fijos (≈ ${eur(a.fix)} al mes).`,
      2,
      'Empieza en una ciudad o región y amplía cuando funcione.',
    );
  add(
    'barrier',
    'Barrera principal del sector',
    P.b,
    market.sat >= 70 ? 3 : 2,
    'Elige un nicho concreto y compite donde los grandes no llegan.',
  );
  if (market.sat >= 75)
    add(
      'barrier',
      'Mercado muy poblado',
      `Con ${String(market.sat)} % de saturación, captar atención cuesta más que en la media.`,
      3,
      'Diferénciate por un factor que nadie cubra (ver Océano Azul), no por precio.',
    );
  if (P.n[9] >= 2)
    add(
      'barrier',
      'Cumplimiento normativo exigente',
      `El sector tiene requisitos legales relevantes (nivel ${String(P.n[9])} de 3).`,
      P.n[9] >= 3 ? 3 : 2,
      'Consulta a un profesional antes de vender y revisa la ruta de trámites en Lanza.',
    );
  if (a.ratio < 1)
    add(
      'barrier',
      'Presupuesto por debajo del mínimo',
      `Tu presupuesto es el ${String(ratioPct)} % del mínimo orientativo para este tipo de proyecto (${eur(a.min)}).`,
      3,
      'Reduce el alcance (una ciudad, un público) o busca socios y preventa.',
    );
  if (me.sc.confianza <= 4)
    add(
      'barrier',
      'Marca nueva sin credenciales',
      `Las alternativas inspiran una confianza media de ${comma(market.mkt.confianza)} sobre 10 y tú partes de ${String(me.sc.confianza)}.`,
      2,
      'Consigue testimonios reales, muestra quién está detrás y ofrece una garantía simple.',
    );
  P.h.forEach((text, i) => {
    add(
      'hidden',
      i ? 'Coste recurrente' : 'Coste de arranque',
      text,
      2,
      'Inclúyelo en el precio desde el primer día.',
    );
  });
  const hidden = HIDDEN_BY_TYPE[kind];
  add('hidden', hidden[0], hidden[1], 2, 'Réstalos de tu margen antes de fijar el precio.');
  add(
    'fail',
    'Fallo típico del sector',
    P.f,
    3,
    'Define una regla clara y revísala con alguien del sector antes de lanzar.',
  );
  if (a.ratio < 1.1)
    add(
      'fail',
      'Quedarte sin caja antes del primer ingreso',
      `Con ≈ ${eur(a.fix)} de costes fijos al mes, tu presupuesto aguanta unos ${comma(runway)} meses sin ingresos.`,
      3,
      'Limita el gasto a un 30 % hasta tener los primeros clientes de pago.',
    );
  if (F.dif < 50)
    add(
      'fail',
      'Ser «uno más»',
      'Sin una diferencia clara terminarás compitiendo por precio con alternativas más grandes.',
      3,
      'Aplica al menos dos propuestas de Océano Azul antes de lanzar.',
    );
  if (a.ltvcac < 3)
    add(
      'fail',
      'Captar cuesta demasiado frente a lo que deja',
      `Relación entre valor del cliente y coste de captarlo: ${comma(a.ltvcac)} (lo sano es 3 o más).`,
      a.ltvcac < 1.5 ? 3 : 2,
      'Sube el precio, alarga la relación con el cliente o baja el coste de captación con alianzas.',
    );
  if (r.clarity < 50)
    add(
      'fail',
      'Idea poco definida',
      `Falta concretar ${(r.missing[0] ?? 'el público, el problema o el precio').toLowerCase()}.`,
      2,
      'Reescribe la idea con cliente, problema, precio y canal de llegada.',
    );
  add(
    'fail',
    'Construir antes de validar',
    'El error más caro: invertir semanas sin saber si alguien pagará.',
    2,
    'Lanza una landing y una encuesta antes de crear nada (módulos Valida y Genera).',
  );
  for (const group of Object.keys(out) as (keyof Diffs)[]) {
    out[group] = out[group].sort((x, y) => y.sev - x.sev).slice(0, 3);
  }
  return out;
}
