/**
 * Los 22 nichos con competidores reales (`LV.niches` de la clásica): reconoce si tu idea cae en uno, da sus
 * competidores consultados a mano y prepara enlaces de búsqueda para que mires tú quién más lo hace.
 */
import { NICHE_DATA } from '../../data/market.generated';
import type { NicheEntry } from '../../data/market.types';

export const NICHES: readonly NicheEntry[] = NICHE_DATA.list;
export const NICHE_SOURCES = NICHE_DATA.src;
export const NICHE_STAMP = NICHE_DATA.stamp;

const PATTERNS = NICHES.map((n) => new RegExp(`(?:^|[^a-z])(?:${n.k})`, 'g'));

/** Minúsculas, sin tildes y con los espacios seguidos juntados en uno. */
const fold = (value: string): string =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');

export interface NicheMatch {
  readonly niche: NicheEntry;
  readonly score: number;
  readonly hits: readonly string[];
}

/** El nicho con más palabras clave distintas en el texto (en empate, el primero de la lista). */
export function detectNiche(text: string): NicheMatch | null {
  const folded = ` ${fold(text)} `;
  let best: (NicheMatch & { readonly i: number }) | null = null;
  for (const [i, niche] of NICHES.entries()) {
    const pattern = PATTERNS[i];
    if (!pattern) continue;
    const hits = new Set<string>();
    for (const m of folded.match(pattern) ?? []) hits.add(m.replace(/^[^a-z]/, ''));
    const score = hits.size;
    if (score && (!best || score > best.score || (score === best.score && i < best.i)))
      best = { niche, score, hits: [...hits], i };
  }
  if (!best) return null;
  const { niche, score, hits } = best;
  return { niche, score, hits };
}

export const nicheById = (id: string): NicheEntry | null => NICHES.find((n) => n.id === id) ?? null;

/** La idea analizada en Compite (`compite.ran`): el nicho elegido a mano o, si no, el que se reconoce. */
export interface RanIdea {
  readonly name?: string;
  readonly text?: string;
  /** `''` significa «ninguno» elegido a mano. */
  readonly niche?: string;
}

export function nicheForRan(ran: RanIdea | null | undefined): NicheEntry | null {
  if (!ran || ran.niche === '') return null;
  if (ran.niche) return nicheById(ran.niche);
  return detectNiche(`${ran.name ?? ''} ${ran.text ?? ''}`)?.niche ?? null;
}

const STOP_WORDS =
  /^(un|una|unos|unas|el|la|los|las|de|del|y|o|a|al|en|con|por|para|que|se|su|sus|mi|mis|tu|tus|es|ser|como|mas|muy|sin|sobre|entre|hasta|desde|cada|todo|toda|todos|quiero|crear|montar|hacer|lanzar|app|aplicacion|plataforma|web|online|idea|negocio|empresa|servicio|ayuda|ayudar|permite|personas|gente|cobraria|cobrar|euros|mes|ano|empezaria|conseguiria|usuarios|clientes|espana|madrid|barcelona|grupo|grupos)$/;

/** Hasta cuatro palabras con contenido de la idea, para buscar. */
export function searchKeywords(text: string): string {
  return fold(text)
    .replace(/[^a-z0-9ñ ]/g, ' ')
    .split(' ')
    .filter((w) => w.length > 3 && !STOP_WORDS.test(w) && !/^\d/.test(w))
    .filter((w, i, all) => all.indexOf(w) === i)
    .slice(0, 4)
    .join(' ');
}

export interface SearchLink {
  readonly l: string;
  readonly s: string;
  readonly u: string;
}

/** Enlaces para buscar competidores por tu cuenta (usa la búsqueda del nicho si lo hay). */
export function searchLinks(text: string, niche?: NicheEntry | null): SearchLink[] {
  const q = niche?.q || searchKeywords(text) || 'idea de negocio';
  const e = encodeURIComponent;
  return [
    { l: 'Google', s: 'Empresas y webs en España', u: `https://www.google.com/search?q=${e(`${q} España`)}` },
    {
      l: 'Google Play',
      s: 'Apps que ya lo hacen',
      u: `https://play.google.com/store/search?q=${e(q)}&c=apps&hl=es`,
    },
    {
      l: 'App Store',
      s: 'Apps de iPhone en España',
      u: `https://www.google.com/search?q=${e(`site:apps.apple.com/es ${q}`)}`,
    },
    { l: 'Product Hunt', s: 'Startups recientes', u: `https://www.producthunt.com/search?q=${e(q)}` },
    {
      l: 'Google Trends',
      s: 'Interés de búsqueda en España',
      u: `https://trends.google.es/trends/explore?geo=ES&q=${e(q)}`,
    },
  ];
}
