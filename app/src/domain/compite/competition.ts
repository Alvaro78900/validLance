/**
 * Análisis de competencia: cómo de dura es la competencia en tu mercado (alta, media o baja), por qué,
 * quién compite contigo y cómo plantear tu servicio según ese nivel.
 *
 * Es lógica nueva de la versión nueva (la clásica no la tiene): usa los mismos datos del análisis y
 * marca qué es real (competidores verificados de tu nicho) y qué es una estimación del sector.
 */
import type { NicheEntry } from '../../data/market.types';
import { DIMENSIONS } from './shared';
import type { Flow } from './market';

export type CompetitionLevel = 'alta' | 'media' | 'baja';

/** Un motivo del nivel de competencia. `push`: cuánto empuja hacia «alta» (0 a 100). */
export interface CompetitionFactor {
  readonly id: 'sat' | 'direct' | 'big' | 'unserved' | 'scope';
  readonly label: string;
  readonly value: string;
  readonly push: number;
  readonly weight: number;
  /** De dónde sale: dato real verificado, estimación del sector o lo que has escrito tú. */
  readonly src: 'real' | 'est' | 'tuyo';
  readonly why: string;
}

export interface Rival {
  readonly name: string;
  readonly url: string;
  readonly what: string;
  readonly model: string;
  /** Precio publicado, o «» si no lo publican. */
  readonly price: string;
  /** Dónde flojea (si lo sabemos) y cómo atacarle. */
  readonly weak: string;
  readonly attack: string;
  readonly real: boolean;
}

export interface Alternative {
  readonly name: string;
  readonly price: string;
  /** Lo que hace peor (en palabras). */
  readonly weak: string;
}

export interface PlayStep {
  readonly title: string;
  readonly text: string;
}

export interface CompetitionAnalysis {
  readonly level: CompetitionLevel;
  readonly label: string;
  /** 0 a 100: cuánta presión competitiva hay. */
  readonly score: number;
  readonly meaning: string;
  readonly factors: readonly CompetitionFactor[];
  /** ¿Los competidores son de tu nicho (verificados) o del sector en general (estimados)? */
  readonly verified: boolean;
  readonly nicheLabel: string;
  readonly rivals: readonly Rival[];
  readonly alternatives: readonly Alternative[];
  /** Lo que nadie hace bien (dimensiones en las que el mercado flojea). */
  readonly gaps: readonly string[];
  readonly structure: string;
  readonly playbook: readonly PlayStep[];
  readonly avoid: readonly string[];
}

const LABEL: Readonly<Record<CompetitionLevel, string>> = {
  alta: 'Competencia alta',
  media: 'Competencia media',
  baja: 'Competencia baja',
};

const MEANING: Readonly<Record<CompetitionLevel, string>> = {
  alta: 'Hay mucha oferta y tus clientes ya tienen opciones que conocen y comparan. Se puede entrar, pero no con una propuesta genérica: necesitas un grupo de clientes muy concreto y una razón clara para que te elijan a ti.',
  media:
    'Hay competidores asentados, pero también espacio. Ganarás si te diferencias en una o dos cosas que los demás hacen mal y lo comunicas desde el primer día.',
  baja: 'Hay pocas alternativas. Es una oportunidad, pero también una señal de alerta: a veces hay poca competencia porque hay poca demanda. Comprueba que la gente paga antes de invertir.',
};

const SCOPE_PUSH: Readonly<Record<string, number>> = { local: 40, nacional: 70, global: 85 };
const SCOPE_WHY: Readonly<Record<string, string>> = {
  local:
    'En tu zona compites solo con quien da servicio allí (aunque las plataformas online llegan a todas partes).',
  nacional: 'Compites con cualquiera que venda en España.',
  global: 'Compites también con empresas de fuera de España.',
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const isBig = (size: string) => /grande/i.test(size);
const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
const listOf = (items: readonly string[]) =>
  items.length <= 1
    ? (items[0] ?? '')
    : `${items.slice(0, -1).join(', ')} y ${items[items.length - 1] ?? ''}`;

export function levelOf(score: number): CompetitionLevel {
  return score >= 66 ? 'alta' : score >= 45 ? 'media' : 'baja';
}

/** Los motivos del nivel, con su peso. Con nicho verificado, los competidores cuentan más. */
export function competitionFactors(flow: Flow, niche: NicheEntry | null): CompetitionFactor[] {
  const rep = flow.rep;
  const sectorRivals = flow.eco.comps.filter((c) => !c.user);
  const direct = niche ? niche.c.length : sectorRivals.filter((c) => c.direct).length;
  const big = sectorRivals.filter((c) => isBig(c.size) && (niche || c.direct)).length;
  const unserved = rep.market.unserved;
  const scope = rep.scope.id;
  return [
    {
      id: 'sat',
      label: 'Saturación del sector',
      value: `${String(rep.market.sat)} %`,
      push: rep.market.sat,
      weight: 0.35,
      src: 'est',
      why: `Cuánta oferta hay ya para la demanda que existe en ${lower(rep.sector.label)}.`,
    },
    {
      id: 'direct',
      label: niche ? 'Competidores directos verificados' : 'Competidores directos (estimado)',
      value: String(direct),
      push: clamp(direct * 15, 0, 100),
      weight: niche ? 0.25 : 0.15,
      src: niche ? 'real' : 'est',
      why: niche
        ? `Empresas reales que ya ofrecen ${lower(niche.l)} en España.`
        : 'Tipos de empresa del sector que hacen algo muy parecido a lo tuyo.',
    },
    {
      id: 'big',
      label: 'Grandes empresas o plataformas',
      value: String(big),
      push: clamp(big * 30, 0, 100),
      weight: 0.15,
      src: 'est',
      why: 'Las grandes pueden bajar precios, invertir en anuncios y tienen la confianza ganada.',
    },
    {
      id: 'unserved',
      label: 'Demanda sin cubrir',
      value: `${String(unserved)} %`,
      push: clamp(100 - unserved * 2, 0, 100),
      weight: 0.2,
      src: 'est',
      why: 'Clientes que no están contentos con lo que hay: cuanto más alta, más fácil es quitar clientes sin pelear.',
    },
    {
      id: 'scope',
      label: 'Dónde vendes',
      value: rep.scope.l,
      push: SCOPE_PUSH[scope] ?? 60,
      weight: niche ? 0.05 : 0.15,
      src: 'tuyo',
      why: SCOPE_WHY[scope] ?? '',
    },
  ];
}

/** Nota de 0 a 100 con los factores ponderados. */
export function competitionScore(factors: readonly CompetitionFactor[]): number {
  const total = factors.reduce((sum, f) => sum + f.weight, 0) || 1;
  return Math.round(factors.reduce((sum, f) => sum + f.push * f.weight, 0) / total);
}

function rivalsOf(flow: Flow, niche: NicheEntry | null): Rival[] {
  if (niche) {
    return niche.c.map((c) => ({
      name: c.n,
      url: c.u,
      what: c.what,
      model: c.model,
      price: c.price,
      weak: '',
      attack: '',
      real: true,
    }));
  }
  return flow.eco.comps
    .filter((c) => !c.user && c.direct)
    .sort((a, b) => b.share - a.share)
    .map((c) => ({
      name: c.name,
      url: c.web,
      what: c.tyL,
      model: c.precio.txt,
      price: '',
      weak: c.debil[0] ?? '',
      attack: c.ataque[0] ?? '',
      real: false,
    }));
}

function alternativesOf(flow: Flow): Alternative[] {
  return flow.rep.comps.map((c) => ({
    name: c.name,
    price: c.price.l,
    weak: listOf(c.weak.map((d) => lower(DIMENSIONS[d].l))),
  }));
}

function structureOf(flow: Flow): string {
  const top3 = flow.eco.top3;
  if (top3 >= 50)
    return `Mercado concentrado: los 3 mayores se reparten ≈ ${String(Math.round(top3))} % ${flow.eco.shareOf}. No les ataques de frente: busca el cliente que ellos atienden mal.`;
  if (top3 >= 25)
    return `Mercado con algunos líderes: los 3 mayores suman ≈ ${String(Math.round(top3))} % ${flow.eco.shareOf}. Hay sitio para especialistas.`;
  return `Mercado fragmentado: los 3 mayores solo suman ≈ ${String(Math.round(top3))} % ${flow.eco.shareOf}. Nadie domina: puedes hacerte fuerte en tu zona o tu nicho.`;
}

interface PlayInput {
  readonly level: CompetitionLevel;
  readonly flow: Flow;
  readonly rivals: readonly Rival[];
  readonly gaps: readonly string[];
  readonly audience: string;
}

function adsLine(flow: Flow): string {
  const ads = flow.ads;
  const cac = `≈ ${String(Math.round(ads.cacAds))} €`;
  const max = `${String(Math.round(ads.maxCac))} €`;
  if (ads.verdict === 'ok')
    return `Con anuncios, cada cliente te costaría ${cac} (el máximo sano es ${max}): puedes usarlos, midiendo desde el primer euro.`;
  if (ads.verdict === 'warn')
    return `Con anuncios, cada cliente te costaría ${cac} y el máximo sano es ${max}: úsalos poco y combínalos con recomendaciones y alianzas.`;
  return `Solo con anuncios, cada cliente te costaría ${cac} y el máximo sano es ${max}: no te sale a cuenta. Apóyate en alianzas, comunidades y boca a boca.`;
}

/** Cómo plantear tu servicio según el nivel de competencia, con tus datos. */
export function launchPlaybook({ level, flow, rivals, gaps, audience }: PlayInput): {
  steps: PlayStep[];
  avoid: string[];
} {
  const top = rivals[0]?.name ?? 'los líderes';
  const gapText = gaps.length ? listOf(gaps) : 'atención cercana y resultados medibles';
  const priceGap = `precio ${flow.eco.gap.pl} con un servicio ${flow.eco.gap.sl}`;
  const who = audience ? `«${audience}»` : 'tu cliente ideal';
  const budget = flow.rep.econ.budget;
  if (level === 'alta') {
    return {
      steps: [
        {
          title: 'Entra por un hueco pequeño, no por todo el mercado',
          text: `Con tanta oferta no ganarás de frente a ${top}. Elige un grupo muy concreto (${who}) y sé su mejor opción antes de crecer.`,
        },
        {
          title: 'Diferénciate en lo que todos hacen mal',
          text: `En este mercado nadie destaca en ${gapText}. Construye tu propuesta alrededor de eso y explícalo en una frase.`,
        },
        {
          title: 'No compitas solo por precio',
          text: `Los grandes pueden bajar precios más que tú. El hueco libre del mercado está en ${priceGap}: cobra por el valor y justifícalo.`,
        },
        {
          title: 'Consigue confianza antes de escalar',
          text: 'Cuando hay tantas opciones, se elige por reseñas y recomendaciones. Empieza con 5 a 10 clientes piloto y pídeles su opinión antes de invertir en anuncios.',
        },
        { title: 'Capta por donde los grandes no llegan', text: adsLine(flow) },
        {
          title: 'Valida antes de gastar',
          text: `Prepara una página de prueba y mide cuántos dejan sus datos o pagan por adelantado${budget ? `, antes de gastar tus ${String(budget)} €` : ''}.`,
        },
      ],
      avoid: [
        'Lanzar algo genérico «para todo el mundo».',
        `Copiar a ${top}: tiene más dinero, más clientes y más reseñas que tú.`,
        'Bajar el precio por debajo de tus costes para atraer clientes.',
      ],
    };
  }
  if (level === 'media') {
    return {
      steps: [
        {
          title: 'Elige una o dos diferencias claras',
          text: `El mercado flojea en ${gapText}. Escoge una y hazla mucho mejor que ${top}.`,
        },
        {
          title: 'Coloca tu precio en el hueco',
          text: `El espacio libre está en ${priceGap}. Compara tu precio con 3 competidores y decide si vas por debajo, igual o por encima, y por qué.`,
        },
        { title: 'Combina canales', text: adsLine(flow) },
        {
          title: 'Consigue tus primeras reseñas pronto',
          text: 'Pide opinión a tus primeros clientes y enséñala en tu página desde el principio.',
        },
        {
          title: 'Mide y ajusta en 4 a 6 semanas',
          text: 'Apunta cuántos te contactan, cuántos compran y por qué los demás no. Ajusta la propuesta con esos datos.',
        },
      ],
      avoid: [
        'Querer hacerlo todo a la vez: dos diferencias claras valen más que diez a medias.',
        'Ignorar a los competidores: revisa sus precios y reseñas cada mes.',
      ],
    };
  }
  return {
    steps: [
      {
        title: 'Comprueba que hay demanda de verdad',
        text: `Poca competencia puede significar poco mercado. Antes de invertir, habla con 10 personas de tu público (${who}) o consigue una lista de espera.`,
      },
      {
        title: 'Explica el problema, no solo tu producto',
        text: 'Si casi nadie lo ofrece, tus clientes quizá no sepan que existe una solución. Crea contenido que explique el problema y cómo lo resuelves.',
      },
      {
        title: 'Muévete rápido y crea marca',
        text: 'Ser de los primeros es una ventaja: consigue clientes fieles y reseñas antes de que lleguen otros.',
      },
      {
        title: 'Cobra por el valor',
        text: `Sin rivales que marquen el precio, no hace falta ir barato. El hueco está en ${priceGap}.`,
      },
      { title: 'Elige bien tus canales', text: adsLine(flow) },
    ],
    avoid: [
      'Gastar en anuncios antes de comprobar que la gente paga.',
      'Pensar que no tienes competencia: tu cliente siempre puede «no hacer nada» o apañarse solo.',
    ],
  };
}

/** El análisis de competencia completo. `audience`: el público que se detectó en tu idea (si hay). */
export function analyzeCompetition(flow: Flow, niche: NicheEntry | null, audience = ''): CompetitionAnalysis {
  const factors = competitionFactors(flow, niche);
  const score = competitionScore(factors);
  const level = levelOf(score);
  const rivals = rivalsOf(flow, niche);
  const gaps = flow.rep.market.gaps.map((g) => lower(DIMENSIONS[g.d].l));
  const play = launchPlaybook({ level, flow, rivals, gaps, audience });
  return {
    level,
    label: LABEL[level],
    score,
    meaning: MEANING[level],
    factors,
    verified: !!niche,
    nicheLabel: niche ? niche.l : flow.rep.sector.label,
    rivals,
    alternatives: alternativesOf(flow),
    gaps,
    structure: structureOf(flow),
    playbook: play.steps,
    avoid: play.avoid,
  };
}
