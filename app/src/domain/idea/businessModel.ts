/**
 * Tipo de negocio que sugiere la idea, igual que la clásica:
 * - `scoreModels` es `modelOf` de `LV.intake` (puntos por palabras, más un empujón según el sector);
 * - `guessEntryModel` es lo que hace la pantalla de entrada (`LV.v3hello.defs.guessModel` y, si no está
 *   segura, unas pocas palabras claras de `LV.v3entrada`).
 */
import { MODEL_RULES, SECTOR_MODEL_PRIOR } from '../../data/classic.generated';
import { fold } from './text';

export interface ModelScore {
  readonly id: string;
  readonly pct: number;
  /** Poca señal: menos de 1,5 puntos. */
  readonly weak: boolean;
  readonly hits: readonly string[];
  readonly alts: readonly { readonly id: string; readonly pct: number }[];
}

const RULES = Object.entries(MODEL_RULES).map(
  ([id, rules]) => [id, rules.map(([w, src]) => [w, new RegExp(`(?:${src})`, 'g')] as const)] as const,
);
const MENTORING = /mentor\w*|sesion(es)?|\b1 ?a ?1\b|coaching|clases|individual/g;

/** `text` ya en minúsculas y sin tildes (`fold`). */
export function scoreModels(text: string, sectorId: string): ModelScore {
  const scored = RULES.map(([id, rules]) => {
    let score = 0;
    const hits: string[] = [];
    if (id === 'trade' && sectorId === 'inversion') {
      const seen = new Set<string>();
      for (const m of text.match(MENTORING) ?? []) {
        if (seen.has(m)) continue;
        seen.add(m);
        score += 2.2;
        hits.push(m);
      }
    }
    for (const [weight, re] of rules) {
      const seen = new Set<string>();
      for (const m of text.match(re) ?? []) {
        if (seen.has(m)) continue;
        seen.add(m);
        score += weight;
        hits.push(m.trim());
      }
    }
    score += SECTOR_MODEL_PRIOR[sectorId]?.[id] ?? 0;
    return { id, s: Math.round(score * 10) / 10, hits };
  })
    .filter((m) => m.s > 0)
    .sort((a, b) => b.s - a.s);
  const top = scored[0];
  if (!top) return { id: 'serv', pct: 0, weak: true, hits: [], alts: [] };
  const total = scored.reduce((sum, m) => sum + m.s, 0);
  return {
    id: top.id,
    pct: Math.round((top.s / total) * 100),
    weak: top.s < 1.5,
    hits: top.hits.slice(0, 3),
    alts: scored.slice(1, 3).map((m) => ({ id: m.id, pct: Math.round((m.s / total) * 100) })),
  };
}

/** Los modelos que se pueden elegir en la tarjeta de modelos de la clásica. */
export const PICKABLE_MODELS = ['saas', 'trade', 'serv', 'shop', 'info', 'otro'] as const;
export type PickableModel = (typeof PICKABLE_MODELS)[number];

const TO_PICKABLE: Readonly<Record<string, PickableModel>> = {
  saas: 'saas',
  trade: 'trade',
  serv: 'serv',
  shop: 'shop',
  info: 'info',
  crea: 'info',
};

const ENTRY_KEYWORDS: readonly (readonly [PickableModel, RegExp])[] = [
  [
    'trade',
    /\b(trading|bolsa|criptomonedas?|cripto|senales de inversion|inversiones?|invertir|broker|forex)\b/,
  ],
  ['info', /\b(cursos?|clases|formacion|mentoria|academia|ebooks?|talleres?|ensenar|tutoriales?|bootcamp)\b/],
  [
    'shop',
    /\b(tienda|vender (ropa|productos?|joyas|velas|camisetas)|ecommerce|e-commerce|productos? (fisicos?|artesanales?|ecologicos?)|ropa|cosmetica|joyeria|marca de)\b/,
  ],
  [
    'saas',
    /\b(app|aplicacion|software|saas|plataforma|herramienta (web|digital|online)|extension|api|crm)\b/,
  ],
  [
    'serv',
    /\b(servicios?|consultoria|agencia|asesoria|freelance|reparaciones?|limpieza|disenos? para|gestion de redes|fotografia|reformas)\b/,
  ],
];

/** Lo que hace la pantalla de entrada de la clásica cuando la lectura de la idea no está segura. */
export function keywordModel(idea: string): PickableModel | '' {
  const text = fold(idea);
  for (const [id, re] of ENTRY_KEYWORDS) if (re.test(text)) return id;
  return '';
}

/** El modelo deducido de una lectura de la idea («» si no hay señal clara). */
export function pickableFrom(
  model: { readonly id: string; readonly weak: boolean } | null,
): PickableModel | '' {
  if (!model || model.weak) return '';
  return TO_PICKABLE[model.id] ?? '';
}
