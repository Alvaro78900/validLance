/**
 * Los agentes de ValidLance (mismos nombres y especialidades que en la versión clásica).
 * Astro está en el centro; los demás giran a su alrededor, uno por modelo de negocio.
 */
export type AgentState = 'active' | 'early' | 'forming';

export interface Agent {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly description: string;
  readonly state: AgentState;
  /** Sección de la versión clásica donde se abre hoy. */
  readonly classicSection: string;
}

export const ASTRO: Agent = {
  id: 'astro',
  name: 'Astro',
  role: 'Mentor general · Gratis',
  description:
    'Te acompaña en toda la ruta: concreta tu idea, analiza la competencia, crea tu landing, mide la demanda y te ayuda a decidir si seguir.',
  state: 'active',
  classicSection: 'agentes',
};

export const ORBIT: readonly Agent[] = [
  {
    id: 'trade',
    name: 'Orión',
    role: 'Trading e inversión · Acceso anticipado',
    description:
      'Profesor de inversión y trading: aprende con ejemplos y simulaciones. Educa, nunca aconseja.',
    state: 'early',
    classicSection: 'agentes',
  },
  {
    id: 'saas',
    name: 'Lyra',
    role: 'Software y apps (SaaS)',
    description: 'Software por suscripción.',
    state: 'forming',
    classicSection: 'agentes',
  },
  {
    id: 'shop',
    name: 'Vega',
    role: 'E-commerce y producto',
    description: 'Tienda y producto físico.',
    state: 'forming',
    classicSection: 'agentes',
  },
  {
    id: 'serv',
    name: 'Sirio',
    role: 'Servicios y freelance',
    description: 'Consultoría, agencia y marca personal.',
    state: 'forming',
    classicSection: 'agentes',
  },
  {
    id: 'info',
    name: 'Andrómeda',
    role: 'Formación e infoproductos',
    description: 'Cursos, comunidades y contenido.',
    state: 'forming',
    classicSection: 'agentes',
  },
];

export const STATE_LABEL: Readonly<Record<AgentState, string>> = {
  active: 'Activo',
  early: 'Acceso anticipado',
  forming: 'Se está formando',
};

/** Posición en la órbita (grados), repartidos por igual empezando arriba. */
export function orbitAngle(index: number, total: number): number {
  return Math.round((360 / total) * index - 90);
}
