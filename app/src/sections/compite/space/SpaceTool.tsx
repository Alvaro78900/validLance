/**
 * Una herramienta de competencia abierta dentro del espacio: las mismas piezas del análisis completo,
 * sin cambiar de pantalla. Se descarga aparte, al abrir la primera.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { PanelObject } from '../../../classic/panel';
import { effectivePanel, recordAt } from '../../../classic/state';
import { withAdopt } from '../../../domain/compite/analyze';
import { marketAdjust, ranAnalysis, userRivals, type RanBrief } from '../../../domain/compite/brief';
import { selectedRival } from '../../../domain/compite/choices';
import { audienceOf, priceDecision } from '../../../domain/compite/decisions';
import { buildFlow, type MarketAdjust } from '../../../domain/compite/market';
import { edgeOf, myRivals } from '../../../domain/compite/myRivals';
import { nicheForRan } from '../../../domain/compite/niches';
import { resetMarket, saveMarket } from '../../../state/compite';
import { DetailCards } from '../DetailCards';
import type { CardId } from '../detailState';
import '../compite.css';

const flags = (value: unknown): Record<string, boolean> =>
  value && typeof value === 'object' ? (value as Record<string, boolean>) : {};

export function SpaceTool({
  panel,
  ran,
  tool,
  onOpen,
  onClose,
  onFix,
}: {
  readonly panel: PanelObject | null;
  readonly ran: RanBrief;
  readonly tool: CardId;
  readonly onOpen: (id: CardId) => void;
  readonly onClose: () => void;
  readonly onFix: () => void;
}) {
  // Los deslizadores del mercado se ven al momento y se guardan un poco después.
  const [draft, setDraft] = useState<MarketAdjust | null>(null);
  const timer = useRef(0);
  const pending = useRef<MarketAdjust | null>(null);
  const flush = () => {
    window.clearTimeout(timer.current);
    const change = pending.current;
    pending.current = null;
    if (change)
      void saveMarket(change).finally(() => {
        setDraft(null);
      });
  };
  useEffect(() => flush, []);

  const flow = buildFlow(ranAnalysis(ran), { ...marketAdjust(panel), ...draft }, userRivals(panel));
  const compite = recordAt(effectivePanel(panel), 'compite');
  const adopt = flags(compite['adopt']);
  return (
    <div class="cp sp-tool">
      <DetailCards
        flow={flow}
        ran={ran}
        niche={nicheForRan(ran)}
        hits={(ran.det?.['niche'] as { hits?: string[] } | null | undefined)?.hits ?? []}
        score={withAdopt(flow.rep, adopt)}
        open={{ [tool]: true }}
        onClose={onClose}
        onOpen={onOpen}
        onFix={onFix}
        onMarket={(change) => {
          const next = { ...draft, ...change };
          setDraft(next);
          pending.current = next;
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(flush, 400);
        }}
        onMarketReset={() => {
          window.clearTimeout(timer.current);
          pending.current = null;
          setDraft(null);
          void resetMarket();
        }}
        road={flags(compite['road'])}
        star={flags(compite['star'])}
        adopt={adopt}
        selected={selectedRival(panel)}
        price={priceDecision(panel ?? {})}
        rivals={myRivals(panel)}
        edge={edgeOf(panel)}
        audience={panel ? audienceOf(panel) : ''}
      />
    </div>
  );
}
