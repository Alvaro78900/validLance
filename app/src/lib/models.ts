/** Modelos de negocio de la versión clásica (mismos identificadores, para que tus datos encajen). */
export const BUSINESS_MODELS: Readonly<Record<string, string>> = {
  serv: 'Servicios y freelance',
  trade: 'Trading e inversión',
  info: 'Infoproductos y formación',
  shop: 'E-commerce y producto',
  crea: 'Creador de contenido',
  colab: 'Economía colaborativa',
  saas: 'Software y apps (SaaS)',
  local: 'Negocio local o empresa',
  pers: 'Proyecto personal',
  cust: 'Otro (personalizado)',
};

export function modelLabel(id: string | null): string | null {
  if (id === null) return null;
  return BUSINESS_MODELS[id] ?? null;
}
