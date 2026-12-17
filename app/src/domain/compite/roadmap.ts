/** Hoja de ruta de 12 meses del informe de Compite, igual que en la clásica. */
import type { AnalysisBase } from './analyze';
import { eur } from './shared';

export interface Milestone {
  readonly id: string;
  readonly t: string;
  readonly goal: string;
  readonly mod: string | null;
}

export interface RoadPhase {
  readonly id: string;
  readonly t: string;
  readonly when: string;
  readonly h: 'corto' | 'medio';
  readonly pct: number;
  readonly eur: number;
  readonly ms: readonly Milestone[];
}

const PHASES = [
  { id: 'f1', t: 'Entender al cliente', when: 'Semanas 1 y 2', h: 'corto', pct: 5 },
  { id: 'f2', t: 'Probar la demanda', when: 'Semanas 3 y 4', h: 'corto', pct: 15 },
  { id: 'f3', t: 'Construir lo mínimo', when: 'Mes 2', h: 'corto', pct: 30 },
  { id: 'f4', t: 'Primeros ingresos', when: 'Mes 3', h: 'corto', pct: 20 },
  { id: 'f5', t: 'Ajustar y formalizar', when: 'Meses 4 a 6', h: 'medio', pct: 15 },
  { id: 'f6', t: 'Crecer con cabeza', when: 'Meses 7 a 12', h: 'medio', pct: 15 },
] as const;

export function buildRoadmap(r: AnalysisBase): RoadPhase[] {
  const { econ: a, budget: E } = r;
  const build: readonly [string, string] = (
    {
      digital: [
        'Construir un prototipo sin código',
        'Un flujo completo que resuelve el problema, probado por 5 personas.',
      ],
      servicio: [
        'Lanzar un piloto con 5 a 10 clientes',
        'Prestas el servicio a mano, anotas el proceso y recoges la opinión de cada cliente.',
      ],
      fisico: [
        'Fabricar un lote piloto bajo pedido',
        `Solo las unidades preventadas (máximo ${eur(Math.round((E * 0.3) / 10) * 10)}) y devoluciones por debajo del 10 %.`,
      ],
      marketplace: [
        'Conseguir oferta verificada en una zona',
        '10 proveedores verificados antes de abrir la demanda; tú cierras las 20 primeras operaciones.',
      ],
      suscripcion: [
        'Lanzar el primer ciclo con 10 suscriptores',
        'Entregas el primer mes completo y mides cuántos continúan.',
      ],
    } as const
  )[r.type.id];
  const pending = r.props.filter((p) => !p.have).length;
  const rows: readonly (readonly [string, string, string, string, string | null])[] = [
    [
      'm1',
      'f1',
      'Hablar con 10 personas de tu público',
      'Al menos 7 confirman que el problema existe y que hoy lo resuelven de otra forma.',
      null,
    ],
    [
      'm2',
      'f1',
      'Fichar a tus 5 competidores reales',
      'Rellena su ficha en Compite y marca 3 puntos prioritarios del FODA.',
      'compite',
    ],
    [
      'm3',
      'f1',
      'Escribir tu propuesta de valor en una frase',
      'Cualquiera la entiende en 10 segundos e incluye al menos una propuesta de Océano Azul.',
      'bo',
    ],
    [
      'm4',
      'f2',
      'Publicar la landing con una oferta clara',
      'Landing en línea con titular, beneficio y botón de registro.',
      'genera',
    ],
    [
      'm5',
      'f2',
      'Conseguir 100 visitas cualificadas',
      `Con tres canales distintos y sin gastar más de ${eur(Math.round((E * 0.15) / 10) * 10)}.`,
      'valida',
    ],
    [
      'm6',
      'f2',
      'Reunir 30 respuestas de la encuesta',
      'Conversión del 10 % o más e intención alta del 40 % o más (criterios de Valida).',
      'valida',
    ],
    ['m7', 'f3', build[0], build[1], null],
    [
      'm8',
      'f3',
      'Documentar proceso y costes reales',
      `Anota tiempo y coste por cliente y compáralos con tu estimación de ${eur(a.fix)} de costes fijos al mes.`,
      null,
    ],
    [
      'm9',
      'f4',
      'Cobrar a tus 3 primeros clientes',
      'Un ingreso real, aunque sea con precio de lanzamiento, demuestra que pagan.',
      null,
    ],
    [
      'm10',
      'f4',
      'Medir tu coste real de captación',
      `Estimado ≈ ${eur(a.cac)} por cliente. Para que el negocio sea sano debería quedar por debajo de ${eur(Math.round(a.ltv / 3))}.`,
      null,
    ],
    [
      'm11',
      'f4',
      'Decidir: seguir, ajustar o parar',
      'Aplica los criterios Go / No-Go de Valida con datos reales.',
      'valida',
    ],
    [
      'm12',
      'f5',
      'Dar de alta la actividad y revisar la normativa',
      'Sigue la ruta de trámites de Lanza antes de facturar con regularidad.',
      'lanza',
    ],
    [
      'm13',
      'f5',
      'Incorporar tus propuestas de Océano Azul',
      `Aplica ${pending >= 2 ? 'al menos dos' : 'la propuesta'} al producto y al mensaje, y comprueba si sube la conversión.`,
      'bo',
    ],
    [
      'm14',
      'f5',
      `Llegar a ${String(a.be)} clientes activos`,
      `Con ≈ ${String(a.be)} clientes activos cubres los costes fijos estimados (${eur(a.fix)} al mes).`,
      null,
    ],
    [
      'm15',
      'f6',
      'Probar un segundo canal de captación',
      'Repite el experimento en otro canal y compara el coste por cliente.',
      null,
    ],
    [
      'm16',
      'f6',
      'Mejorar la retención',
      'Objetivo: que al menos el 60 % de tus clientes siga a los 3 meses.',
      null,
    ],
    [
      'm17',
      'f6',
      'Revisar competidores y precios',
      'Actualiza las fichas y el FODA cada trimestre.',
      'compite',
    ],
  ];
  return PHASES.map((phase) => ({
    ...phase,
    eur: Math.round((E * phase.pct) / 100 / 10) * 10,
    ms: rows.filter((m) => m[1] === phase.id).map((m) => ({ id: m[0], t: m[2], goal: m[3], mod: m[4] })),
  }));
}
