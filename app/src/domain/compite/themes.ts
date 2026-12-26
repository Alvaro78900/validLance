/**
 * De qué se quejan: temas que se marcan con un toque o salen de las palabras de tu nota. Contar cuántos
 * rivales tienen cada uno es una estimación hecha con lo que escribes. Funciones puras.
 */

export const COMPLAINT_THEMES = [
  {
    id: 'slow',
    label: 'Tarda',
    words: /tard|lent|demor|retras|plazo|\besper(a|an|as|ando|ar)\b/,
    ideas: ['Plazo claro por escrito y, si no se cumple, no lo cobras', 'Respuesta o entrega el mismo día'],
  },
  {
    id: 'price',
    label: 'Caro o cobros sorpresa',
    words: /caro|precio|cobr|oculto|comisi|sorpresa/,
    ideas: ['Precio cerrado desde el principio, sin extras', 'Primera prueba pequeña antes de pagar más'],
  },
  {
    id: 'service',
    label: 'Mala atención',
    words: /atenci|contest|respond|soporte|nadie|trato/,
    ideas: [
      'Una persona concreta que contesta en menos de 24 horas',
      'Seguimiento cada semana sin que lo pidan',
    ],
  },
  {
    id: 'hard',
    label: 'Complicado',
    words: /complic|dif[ií]cil|confus|\bl[ií]os?\b|no (se )?entiend/,
    ideas: ['Empezar en 3 pasos, sin instrucciones', 'Te lo dejan montado el primer día'],
  },
  {
    id: 'quality',
    label: 'Falla o mala calidad',
    words: /calidad|fall|error|mal hech|romp|defect/,
    ideas: ['Revisión incluida hasta que quede bien', 'Ejemplos reales antes de contratar'],
  },
  {
    id: 'lock',
    label: 'Permanencia o baja',
    words: /cancel|permanencia|d[aá]r(me|te|se|le)? de baja|atad[oa]|contrato/,
    ideas: ['Sin permanencia: te vas cuando quieras', 'Darse de baja en un clic'],
  },
  {
    id: 'generic',
    label: 'Igual para todos',
    words: /gen[eé]ric|igual para todos|personaliz|no se adapta/,
    ideas: ['Adaptado a tu caso desde la primera sesión', 'Solo para un tipo de cliente, y muy bien'],
  },
] as const;

export type ThemeId = (typeof COMPLAINT_THEMES)[number]['id'];

/** Solo temas conocidos, sin repetir y en el orden de la lista. */
export const cleanThemes = (value: unknown): readonly ThemeId[] =>
  Array.isArray(value) ? COMPLAINT_THEMES.map((t) => t.id).filter((id) => value.includes(id)) : [];

interface Complaining {
  readonly bad: string;
  readonly themes?: readonly ThemeId[];
}

/** Los temas que salen de las palabras de la nota. */
export function themesInNote(note: string): readonly ThemeId[] {
  const text = note.toLowerCase();
  return text.trim() ? COMPLAINT_THEMES.filter((t) => t.words.test(text)).map((t) => t.id) : [];
}

/** Los temas de un rival: los que has marcado y los que salen de su nota. */
export function themesOf(rival: Complaining): readonly ThemeId[] {
  const found = new Set<ThemeId>([...(rival.themes ?? []), ...themesInNote(rival.bad)]);
  return COMPLAINT_THEMES.map((t) => t.id).filter((id) => found.has(id));
}

export const hasComplaint = (rival: Complaining): boolean =>
  rival.bad.trim() !== '' || themesOf(rival).length > 0;

export interface ThemeCount {
  readonly id: ThemeId;
  readonly label: string;
  /** Cuántos rivales tienen este tema. */
  readonly count: number;
}

/** Los temas que aparecen, de más a menos repetido (a igualdad, en el orden de la lista). */
export function themeCounts(rivals: readonly Complaining[]): readonly ThemeCount[] {
  const each = rivals.map(themesOf);
  return COMPLAINT_THEMES.map((t) => ({
    id: t.id,
    label: t.label,
    count: each.filter((list) => list.includes(t.id)).length,
  }))
    .filter((t) => t.count > 0)
    .sort((a, b) => b.count - a.count);
}
