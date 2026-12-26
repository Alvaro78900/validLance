/**
 * Nombres para no teclear: los de tu nicho (con su fuente), los tipos de alternativa de tu sector
 * (una estimación) y los que ya tenías en el mapa o en «Compite PRO». Nada se añade solo.
 */
import type { PanelObject } from '../../../classic/panel';
import type { NicheCompetitor, NicheEntry } from '../../../data/market.types';
import { marketAdjust, ranAnalysis, userRivals, type RanBrief } from '../../../domain/compite/brief';
import { buildFlow } from '../../../domain/compite/market';
import type { MyRival, MyRivalChange } from '../../../domain/compite/myRivals';
import { NICHE_SOURCES, NICHE_STAMP } from '../../../domain/compite/niches';
import { oldRivalNames } from '../../../state/classic';
import { Icon } from '../../../ui/Icon';

/** Lo que se sabe de un competidor de tu nicho, con su fuente (solo webs confirmadas). */
export function nicheData(c: NicheCompetitor): MyRivalChange {
  const source = c.src >= 0 ? NICHE_SOURCES[c.src] : undefined;
  const web = c.find ? '' : c.u;
  const cite = source ?? (web ? { n: 'Web oficial', u: web } : undefined);
  const stamp = cite ? { n: cite.n, u: cite.u, date: NICHE_STAMP } : undefined;
  return {
    origin: 'niche',
    ...(web ? { web } : {}),
    ...(stamp ? { offer: c.what } : {}),
    ...(stamp && c.price ? { priceNote: c.price } : {}),
    src: {
      ...(web ? { web: { n: 'Web oficial', u: web, date: NICHE_STAMP } } : {}),
      ...(stamp ? { offer: stamp } : {}),
      ...(stamp && c.price ? { priceNote: stamp } : {}),
    },
  };
}

interface Group {
  readonly title: string;
  readonly note: string;
  readonly items: readonly { readonly name: string; readonly extra: MyRivalChange }[];
}

export function Suggestions({
  panel,
  ran,
  niche,
  rivals,
  onAdd,
}: {
  readonly panel: PanelObject | null;
  readonly ran: RanBrief | null;
  readonly niche: NicheEntry | null;
  readonly rivals: readonly MyRival[];
  readonly onAdd: (name: string, extra: MyRivalChange) => void;
}) {
  const taken = new Set(rivals.map((r) => r.name.toLowerCase()));
  const fresh = (name: string): boolean => !taken.has(name.toLowerCase());
  const sector = ran
    ? buildFlow(ranAnalysis(ran), marketAdjust(panel), userRivals(panel)).eco.comps.filter((c) => !c.user)
    : [];
  const groups: readonly Group[] = [
    {
      title: niche ? `De tu nicho: ${niche.l}` : '',
      note: `Comprobados a mano (${NICHE_STAMP}). Se añaden con su web y su fuente.`,
      items: (niche?.c ?? []).filter((c) => fresh(c.n)).map((c) => ({ name: c.n, extra: nicheData(c) })),
    },
    {
      title: 'Alternativas de tu sector',
      note: 'Estimación: tipos habituales en tu sector, no empresas concretas.',
      items: sector.filter((c) => fresh(c.name)).map((c) => ({ name: c.name, extra: { origin: 'sector' } })),
    },
    {
      title: 'Los de tu mapa',
      note: 'Ya los habías puesto tú.',
      items: userRivals(panel)
        .filter((r) => fresh(r.name))
        .map((r) => ({ name: r.name, extra: {} })),
    },
    {
      title: 'Los de «Compite PRO»',
      note: 'Ya los habías puntuado en la versión clásica (allí siguen).',
      items: oldRivalNames()
        .filter(fresh)
        .map((name) => ({ name, extra: {} })),
    },
  ];
  const shown = groups.filter((g) => g.title && g.items.length);
  if (!shown.length) return null;
  return (
    <details class="cs-more">
      <summary>Ideas para añadir con un toque</summary>
      {shown.map((g) => (
        <div key={g.title} class="cs-sugg-g">
          <h4>{g.title}</h4>
          <p class="fine">{g.note}</p>
          <div class="ex-chips">
            {g.items.map((item) => (
              <button
                key={item.name}
                type="button"
                class="ex-chip"
                onClick={() => {
                  onAdd(item.name, item.extra);
                }}
              >
                <Icon name="plus" size={14} /> {item.name}
              </button>
            ))}
          </div>
        </div>
      ))}
    </details>
  );
}
