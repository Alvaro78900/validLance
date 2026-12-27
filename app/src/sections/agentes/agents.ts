/**
 * Los agentes de ValidLance (mismos nombres y especialidades que en la versión clásica).
 * En la pantalla solo salen Astro y los que ya están diseñados; los demás aparecerán al cambiar su estado.
 */
export type AgentState = 'active' | 'early' | 'forming';

export interface Agent {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly description: string;
  readonly state: AgentState;
}

export const AGENTS: readonly Agent[] = [
  {
    id: 'astro',
    name: 'Astro',
    role: 'Mentor general',
    description: 'Mentor de tu proyecto, de principio a fin.',
    state: 'active',
  },
  {
    id: 'trade',
    name: 'Orión',
    role: 'Trading e inversión',
    description:
      'Profesor de inversión y trading: aprende con ejemplos y simulaciones. Educa, nunca aconseja.',
    state: 'early',
  },
  {
    id: 'saas',
    name: 'Lyra',
    role: 'Software y apps (SaaS)',
    description: 'Software por suscripción.',
    state: 'forming',
  },
  {
    id: 'shop',
    name: 'Vega',
    role: 'E-commerce y producto',
    description: 'Tienda y producto físico.',
    state: 'forming',
  },
  {
    id: 'serv',
    name: 'Sirio',
    role: 'Servicios y freelance',
    description: 'Consultoría, agencia y marca personal.',
    state: 'forming',
  },
  {
    id: 'info',
    name: 'Andrómeda',
    role: 'Formación e infoproductos',
    description: 'Cursos, comunidades y contenido.',
    state: 'forming',
  },
];

/** Los que se pueden tocar hoy. */
export const READY: readonly Agent[] = AGENTS.filter((agent) => agent.state !== 'forming');
