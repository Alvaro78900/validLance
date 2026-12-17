/** Recomendaciones del informe de Compite (las 6 de más peso), igual que en la clásica. */
import type { AnalysisBase } from './analyze';
import { comma, eur } from './shared';

export interface Recommendation {
  readonly id: string;
  /** Apartado donde se hace (valida, genera, lanza, bo = Océano Azul…) o null. */
  readonly mod: string | null;
  readonly tag: string;
  readonly w: number;
  readonly t: string;
  readonly why: string;
  readonly how: readonly string[];
  readonly eff: string;
  readonly imp: number;
  pri: { readonly l: string; readonly cls: string; readonly k: number };
  n: number;
}

type Draft = Omit<Recommendation, 'pri' | 'n'>;

export function buildRecommendations(r: AnalysisBase): Recommendation[] {
  const { F: a, econ: c, type, market: V, me: N, budget: U, clarity } = r;
  const kind = type.id;
  const on = new Set(r.signals.map((s) => s.id));
  const legal = r.P.n[9];
  const drafts: Draft[] = [
    {
      id: 'val',
      mod: 'valida',
      tag: 'Todos los proyectos',
      w: 0.85 + (a.dem < 70 ? 0.2 : 0) + (clarity < 50 ? 0.1 : 0),
      t: 'Valida la demanda antes de construir',
      why: `Es el paso que más riesgo elimina por menos dinero. Hoy tu puntuación de demanda es ${String(a.dem)}/100 y se basa en una estimación, no en clientes reales.`,
      how: [
        'Publica una landing con una oferta clara y una encuesta corta (Genera y Valida).',
        'Reúne al menos 100 visitas cualificadas y 30 respuestas.',
        'Avanza solo si la intención alta supera el 40 % y alguien dice que pagaría.',
      ],
      eff: '2 semanas',
      imp: 3,
    },
    {
      id: 'cap',
      mod: null,
      tag: 'Capital',
      w: c.ratio < 1.15 ? 0.7 + (1.15 - c.ratio) : 0,
      t: 'Lanza una versión mínima y protege tu presupuesto',
      why: `Tu presupuesto equivale al ${String(Math.round(c.ratio * 100))} % del mínimo orientativo (${eur(c.min)}). Sin colchón, un mal mes te deja sin margen.`,
      how: [
        'Fija un tope de gasto del 30 % hasta tener tus primeros clientes de pago.',
        'Sustituye todo lo que puedas por pruebas manuales o herramientas sin código.',
        'Aplaza cualquier gasto fijo hasta el primer ingreso.',
      ],
      eff: 'Continuo',
      imp: 3,
    },
    {
      id: 'niche',
      mod: 'genera',
      tag: 'Posicionamiento',
      w: V.sat >= 60 && !on.has('nicho') ? 0.6 + (V.sat - 60) / 100 : 0,
      t: 'Elige un nicho concreto para no competir con todos',
      why: `Con ${String(V.sat)} % de saturación, hablar a todo el mundo diluye tu mensaje y encarece la captación.`,
      how: [
        'Escoge un subgrupo claro (una profesión, un barrio, una necesidad).',
        'Reescribe titular, precio y ejemplos solo para ese grupo.',
        'Valida con 10 personas del nicho antes de ampliar.',
      ],
      eff: '1 semana',
      imp: 3,
    },
    {
      id: 'diff',
      mod: 'bo',
      tag: 'Diferenciación',
      w: a.dif < 72 ? 0.55 + (72 - a.dif) / 100 : 0.1,
      t: 'Aplica al menos dos propuestas de Océano Azul',
      why: `Tu diferenciación es ${String(a.dif)}/100. Las propuestas del informe suben tu viabilidad sin competir por precio.`,
      how: [
        'Elige las dos con mayor impacto y menor coste.',
        'Reflejalas en el titular, la oferta y la encuesta.',
        'Mide si cambian la conversión de la landing.',
      ],
      eff: '2 a 3 semanas',
      imp: 3,
    },
    {
      id: 'reg',
      mod: 'lanza',
      tag: 'Normativa',
      w: legal >= 1 ? 0.35 + legal * 0.15 : 0,
      t: 'Revisa la normativa antes de vender',
      why: `El sector tiene una carga normativa de nivel ${String(legal)} sobre 3. Un incumplimiento puede costar más que todo tu presupuesto.`,
      how: [
        'Consulta la ruta de trámites de tu tipo de negocio en Lanza.',
        'Pide a un profesional que revise permisos, seguros y textos legales.',
        'Evita promesas que no puedas respaldar en la web.',
      ],
      eff: '1 a 2 semanas',
      imp: legal >= 3 ? 3 : 2,
    },
    {
      id: 'acq',
      mod: null,
      tag: 'Captación',
      w: a.acq < 68 ? 0.5 + (68 - a.acq) / 100 : 0.15,
      t: 'Prueba tres canales de captación con poco dinero',
      why: `El coste estimado por cliente es ≈ ${eur(c.cac)} y con tu presupuesto alcanzarías unos ${String(c.reach)} clientes. Conviene saber cuál es tu canal más barato.`,
      how: [
        `Reparte unos ${eur(Math.max(50, Math.round((U * 0.1) / 10) * 10))} entre tres canales distintos.`,
        'Mide el coste por registro y por cliente de pago.',
        `Duplica solo el canal que quede por debajo de ${eur(Math.round(c.ltv / 3))} por cliente.`,
      ],
      eff: '3 semanas',
      imp: 2,
    },
    {
      id: 'price',
      mod: 'valida',
      tag: 'Ingresos',
      w: r.has.money ? (c.ltvcac < 3 ? 0.5 + (3 - c.ltvcac) / 10 : 0.1) : 0.65,
      t: 'Fija el precio desde el principio',
      why: r.has.money
        ? `La relación entre valor del cliente y coste de captarlo es ${comma(c.ltvcac)}; lo sano es 3 o más.`
        : 'Tu descripción no menciona cómo ganas dinero, y es lo que más cambia el resto del informe.',
      how: [
        'Añade a la encuesta una pregunta de precio con rangos.',
        'Prueba dos precios en dos versiones de la landing.',
        'Comprueba que cada cliente deja al menos 3 veces lo que cuesta captarlo.',
      ],
      eff: '1 semana',
      imp: 2,
    },
    {
      id: 'trust',
      mod: 'genera',
      tag: 'Confianza',
      w: N.sc.confianza <= 5 && V.mkt.confianza >= 6 ? 0.5 + (6 - N.sc.confianza) / 20 : 0,
      t: 'Construye confianza desde el primer día',
      why: `Partes de ${String(N.sc.confianza)} sobre 10 en confianza frente a una media de ${comma(V.mkt.confianza)} en las alternativas.`,
      how: [
        'Consigue tres testimonios de personas reales, aunque sean del piloto.',
        'Enseña quién está detrás del proyecto, con nombre y cara.',
        'Ofrece una garantía simple: prueba gratuita o devolución.',
      ],
      eff: '2 semanas',
      imp: 2,
    },
    {
      id: 'ops',
      mod: null,
      tag: 'Operativa',
      w: a.ops < 62 ? 0.45 + (62 - a.ops) / 100 : 0,
      t: 'Estandariza lo repetitivo antes de crecer',
      why: `Tu puntuación operativa es ${String(a.ops)}/100: cada cliente nuevo puede obligarte a improvisar.`,
      how: [
        'Anota los pasos del servicio desde la solicitud hasta el cobro.',
        'Crea plantillas para presupuestos, mensajes y entregas.',
        'Automatiza lo que repitas más de diez veces.',
      ],
      eff: '2 semanas',
      imp: 2,
    },
    {
      id: 't_mp',
      mod: null,
      tag: 'Plataformas',
      w: kind === 'marketplace' ? 0.9 : 0,
      t: 'Resuelve primero un lado del mercado, en una zona',
      why: 'El arranque en frío mata a la mayoría de plataformas: sin oferta verificada no llega la demanda.',
      how: [
        'Capta primero a quien ofrece el servicio en un solo barrio o ciudad.',
        'Cierra tú mismo las 20 primeras operaciones, a mano.',
        'Abre el otro lado solo cuando haya oferta verificada.',
      ],
      eff: '4 a 6 semanas',
      imp: 3,
    },
    {
      id: 't_fi',
      mod: 'genera',
      tag: 'Producto físico',
      w: kind === 'fisico' ? 0.9 : 0,
      t: 'Valida con preventa antes de comprar stock',
      why: 'El stock es lo que más capital inmoviliza. Una preventa demuestra demanda sin inventario.',
      how: [
        'Abre una preventa con fecha de entrega y cantidad limitada.',
        'Fabrica o compra solo las unidades vendidas.',
        'Mide devoluciones y ajusta tallas, formatos o acabados.',
      ],
      eff: '3 semanas',
      imp: 3,
    },
    {
      id: 't_di',
      mod: 'genera',
      tag: 'Producto digital',
      w: kind === 'digital' ? 0.8 : 0,
      t: 'Construye un prototipo sin código en dos semanas',
      why: 'Programar antes de validar es el error más caro en un proyecto digital.',
      how: [
        'Dibuja el flujo principal en tres pantallas.',
        'Móntalo con herramientas sin código y datos de ejemplo.',
        'Pruébalo con cinco personas del público y anota dónde se atascan.',
      ],
      eff: '2 semanas',
      imp: 3,
    },
    {
      id: 't_se',
      mod: 'genera',
      tag: 'Servicio',
      w: kind === 'servicio' ? 0.8 : 0,
      t: 'Empaqueta tu servicio en una oferta cerrada',
      why: 'Los servicios a medida cansan a quien los presta y confunden a quien los compra.',
      how: [
        'Define un paquete con alcance, plazo y precio fijo.',
        'Ofrécelo primero a cinco clientes con descuento de lanzamiento.',
        'Anota lo que tarda cada tarea para calcular tu coste real.',
      ],
      eff: '2 semanas',
      imp: 3,
    },
    {
      id: 't_su',
      mod: 'valida',
      tag: 'Suscripción',
      w: kind === 'suscripcion' ? 0.9 : 0,
      t: 'Mide la retención antes de captar más',
      why: 'En una suscripción, captar sin retener es llenar un cubo con agujeros.',
      how: [
        'Lanza con 10 suscriptores y sigue su uso semana a semana.',
        'Objetivo mínimo: que al menos 6 de cada 10 continúen el segundo mes.',
        'Mejora el primer uso antes de gastar en publicidad.',
      ],
      eff: '8 semanas',
      imp: 3,
    },
  ];
  return drafts
    .filter((d) => d.w > 0)
    .sort((x, y) => y.w - x.w)
    .slice(0, 6)
    .map((d, i) => ({
      ...d,
      pri:
        i < 2
          ? { l: 'Prioridad alta', cls: 'risk', k: 1 }
          : i < 4
            ? { l: 'Prioridad media', cls: 'warn', k: 2 }
            : { l: 'Prioridad baja', cls: '', k: 3 },
      n: i + 1,
    }));
}
