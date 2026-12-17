/**
 * El informe de Compite en texto (Markdown) para copiar o descargar, exactamente como el de la clásica
 * (`Xa` de su módulo de Compite). Cada cifra va marcada como publicada (con su fuente), estimada (con su
 * método) o tuya.
 */
import type { Datum } from '../../data/market.types';
import { withAdopt } from './analyze';
import type { Flow } from './market';
import { formatMoney, formatNumber } from './market';
import { NICHE_SOURCES, NICHE_STAMP } from './niches';
import type { NicheEntry } from '../../data/market.types';
import { eur } from './shared';
import { MKT } from '../../data/market.generated';

/** Lo que la clásica guardó de la lectura de la idea (`compite.ran.det`), lo justo para el informe. */
export interface SavedReading {
  readonly sector: { readonly label: string };
  readonly model: { readonly label: string; readonly stName?: string };
  readonly scope: { readonly where?: string };
  readonly budget: { readonly v: number; readonly src: string };
  readonly price?: { readonly v: number; readonly per?: string } | null;
}

export interface ReportInput {
  readonly flow: Flow;
  /** Propuestas aplicadas (`compite.adopt`). */
  readonly adopt: Readonly<Record<string, boolean>>;
  /** Hitos del plan hechos (`compite.road`). */
  readonly road: Readonly<Record<string, boolean>>;
  /** Recomendaciones marcadas con estrella (`compite.star`). */
  readonly star: Readonly<Record<string, boolean>>;
  /** La idea analizada (`compite.ran`): su texto y lo que se entendió. */
  readonly ran: { readonly text?: string; readonly det?: SavedReading | null } | null;
  /** Nicho con competidores reales, si lo hay. */
  readonly niche: NicheEntry | null;
  /** Resumen de Estrategia si lo has tocado (lo añade la clásica); vacío si no. */
  readonly strategy?: string;
}

/** Una cifra con su unidad (`n()` de la clásica). */
export function datumText(d: Datum): string {
  const value =
    typeof d.v === 'number'
      ? formatNumber(d.v, Number.isInteger(d.v) ? 0 : Math.min(2, (String(d.v).split('.')[1] ?? '').length))
      : d.v;
  const unit = d.u ? (d.u === '%' || d.u === '×' ? (d.u === '%' ? ' %' : ' ×') : ` ${d.u}`) : '';
  return value + unit;
}

/** De dónde sale la cifra, entre corchetes. */
function origin(d: Pick<Datum, 't' | 'src' | 'm'>): string {
  return d.t === 'p'
    ? `[publicado${d.src ? `: ${d.src.n} · ${d.src.u}` : ''}]`
    : d.t === 'u'
      ? '[dato tuyo]'
      : `[estimado: ${d.m ?? ''}]`;
}

const BUDGET_SOURCE: Readonly<Record<string, string>> = {
  texto: 'del texto',
  supuesto: 'supuesto',
  tuyo: 'ajustado por ti',
};

const share = (v: number): string => formatNumber(v, v % 1 ? 1 : 0);

export function reportText(input: ReportInput): string {
  const { flow, adopt, road, star, ran, niche } = input;
  const rep = flow.rep;
  const market = flow.market;
  const ads = flow.ads;
  const score = withAdopt(rep, adopt);
  const out: string[] = [];
  out.push(`# Análisis de mercado y plan · ${rep.name}`, '');
  out.push(
    `Informe simulado por ValidLance con datos de mercado de ${MKT.corte}. Cada cifra va marcada como publicada (con su fuente) o estimada (con su método). No sustituye un estudio de mercado ni asesoramiento profesional.`,
    '',
  );
  const det = ran?.det;
  if (ran?.text) {
    out.push('## Tu idea', ran.text, '');
    if (det) {
      out.push(
        `Lo que hemos entendido: sector ${det.sector.label}; modelo de negocio ${det.model.label}${
          det.model.stName ? ` (${det.model.stName})` : ''
        }; ámbito ${det.scope.where || 'según el sector'}; presupuesto ${eur(det.budget.v)} (${
          BUDGET_SOURCE[det.budget.src] ?? ''
        })${det.price ? `; precio ${String(det.price.v)} €${det.price.per ? ` / ${det.price.per}` : ''}` : ''}.`,
        '',
      );
    }
  }
  out.push(
    `Sector: ${rep.sector.label} · Tipo: ${rep.type.l} · Ámbito: ${rep.scope.l} · Presupuesto: ${eur(rep.budget)}`,
    '',
  );
  out.push(
    '## Resumen',
    rep.summary,
    '',
    `- Viabilidad: ${String(score.viab)}/100 (${score.band.l})${
      score.n ? ` con ${String(score.n)} propuestas aplicadas (inicial ${String(rep.viab)})` : ''
    }`,
    `- Probabilidad orientativa de éxito: ${String(score.prob)} %`,
    `- Índice de riesgo: ${String(score.risk)}/100 (${score.rband.l})`,
    '',
  );
  out.push(
    '## Mercado',
    `- TAM (mercado total en España): ${formatMoney(market.tamV)} ${origin(market.tam)}`,
    `- SAM (lo que puedes atender): ${formatMoney(market.sam)} [estimado: TAM × ${formatNumber(
      market.geo * 100,
      1,
    )} % de alcance × ${formatNumber(market.seg * 100, 1)} % del sector]`,
    `- SOM (lo que puedes captar en un año): ${formatMoney(market.som)} [estimado: ≈ ${String(
      market.clients,
    )} clientes × ${eur(rep.econ.v)}]`,
    `- Crecimiento: ${datumText(market.grow)} ${origin(market.grow)}`,
  );
  for (const b of market.base) out.push(`- ${b.l}: ${datumText(b.d)} ${origin(b.d)}`);
  out.push('', '## Búsquedas y anuncios');
  for (const k of flow.kw)
    out.push(`- «${k.q}»: ≈ ${formatNumber(k.lo)} a ${formatNumber(k.hi)} búsquedas al mes [estimado]`);
  out.push(
    `- Clic en Google: ≈ ${formatNumber(ads.cpcG, 2)} € [estimado a partir de ${ads.ref.cat}, ${formatNumber(
      ads.ref.usd,
      2,
    )} $]`,
    `- Clic en Meta: ≈ ${formatNumber(ads.cpcM, 2)} €`,
    `- Conversión de la landing: ${formatNumber(ads.conv, 1)} % [estimado]`,
    `- Coste por registro: ≈ ${formatNumber(ads.cpl, 1)} €`,
    `- Coste por cliente solo con anuncios: ≈ ${eur(Math.round(ads.cacAds))} (máximo sano ${eur(ads.maxCac)})`,
    '',
  );
  if (niche) {
    out.push(`## Competidores reales (${niche.l}, consulta de ${NICHE_STAMP})`);
    for (const c of niche.c) {
      const src = NICHE_SOURCES[c.src];
      out.push(
        `- ${c.n} (${c.u}): ${c.what} Modelo: ${c.model}${c.price ? `; ${c.price}` : ''}${
          src ? ` [fuente: ${src.n}, ${src.y ?? ''}]` : ''
        }`,
      );
    }
    out.push('');
  }
  out.push(`## Tipos de alternativa (estimado por sector; cuota ${flow.eco.shareOf})`);
  for (const c of flow.eco.comps) {
    out.push(
      `- ${c.name} (${c.kind.toLowerCase()}): ≈ ${share(c.share)} % ${origin(c.cuota)}; precio: ${
        c.precio.txt
      }. Flojea en: ${c.debil.join('; ') || 's. d.'}. Cómo aprovecharlo: ${c.ataque.join('; ') || 's. d.'}`,
    );
  }
  out.push(`- Tu hueco: precio ${flow.eco.gap.pl} y personalización ${flow.eco.gap.sl}`, '');
  if (input.strategy) out.push(input.strategy.replace(/^(#+) /gm, '#$1 '), '');
  out.push('## Riesgos → estrategia → recomendaciones');
  for (const r of flow.chain.risks) {
    const strat = flow.chain.strats.find((s) => s.id === r.strat);
    out.push(
      `- Riesgo [${['', 'bajo', 'medio', 'alto'][r.sev ?? 0] ?? ''}] ${r.title}: ${r.text} → Estrategia: ${
        strat ? strat.t : ''
      }. ${r.fix}`,
    );
  }
  out.push('');
  for (const r of flow.chain.recs)
    out.push(
      `${String(r.n)}. ${star[r.id] ? '★ ' : ''}${r.t} (${r.pri.l.toLowerCase()}, ${r.eff}): ${r.why}`,
    );
  out.push('', '## Propuestas de diferenciación');
  for (const p of rep.props)
    out.push(
      `- ${p.tl}: ${p.title}${p.have ? ' (ya incluida)' : adopt[p.id] ? ' (aplicada)' : ''} — ${
        p.how
      } Valor único: «${p.unique}»`,
    );
  out.push('', `## Plan de ejecución (${String(flow.plan.weeks)} semanas)`);
  flow.plan.phases.forEach((phase, i) => {
    out.push(
      `### F${String(i + 1)} · ${phase.t} (semanas ${String(phase.w0)} a ${String(phase.w1)}, ≈ ${eur(phase.eur)})`,
    );
    for (const m of phase.ms)
      out.push(
        `- [${road[m.id] ? 'x' : ' '}] ${m.t} (sem. ${String(m.w0)}${
          m.w1 > m.w0 ? `–${String(m.w1)}` : ''
        }, ≈ ${eur(m.eur)}): ${m.goal}`,
      );
  });
  out.push('', '## Fuentes');
  for (const s of flow.prov.sources) out.push(`- ${s.n}: ${s.u}`);
  return out.join('\n');
}

/** Nombre del archivo descargado: «analisis-mercado-<nombre>.md». */
export function reportFileName(name: string): string {
  const slug =
    (name || 'analisis')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'analisis';
  return `analisis-mercado-${slug}.md`;
}
