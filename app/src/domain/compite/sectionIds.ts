/** Los 9 apartados del análisis de competencia, en orden (aparte y pequeño: lo usa la navegación). */
export const SECTION_IDS = [
  'competidores',
  'mercado',
  'publico',
  'precio',
  'producto',
  'marketing',
  'web',
  'opiniones',
  'estrategia',
] as const;

export type SectionId = (typeof SECTION_IDS)[number];

export const isSectionId = (value: string): value is SectionId =>
  (SECTION_IDS as readonly string[]).includes(value);
