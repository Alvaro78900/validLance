/**
 * Apartado Precio: arriba, lo único que falta ahora. Después, tu precio frente a ellos, qué incluye cada
 * uno, el mapa de precio y nota y los datos del mercado con su fuente.
 */
import type { ComponentChildren } from 'preact';
import type { PanelObject } from '../../../../classic/panel';
import { recordAt } from '../../../../classic/state';
import { ideaPriceOf, ranFlow, type RanBrief } from '../../../../domain/compite/brief';
import { nicheForRan } from '../../../../domain/compite/niches';
import { precioAction, type PrecioTab } from '../../../../domain/compite/precio';
import { priceSheet } from '../../../../domain/compite/space';
import type { CardId } from '../../detailState';
import { PriceCard } from '../../space/Sheets';
import { NeedsAnalysis, useSteps } from '../shared';
import { Todo } from '../parts';
import { Tabs } from '../Tabs';
import { OfferTab } from './OfferTab';
import { PriceMapTab } from './PriceMapTab';
import { PriceTry } from './PriceTry';
import './precio.css';

const TABS: readonly { readonly id: PrecioTab; readonly label: string }[] = [
  { id: 'mine', label: 'Tu precio' },
  { id: 'offer', label: 'Qué incluyen' },
  { id: 'map', label: 'Mapa' },
  { id: 'market', label: 'Del mercado' },
];

export function PrecioArea({
  panel,
  ran,
  onOpen,
  tools,
  openTool,
}: {
  readonly panel: PanelObject | null;
  readonly ran: RanBrief | null;
  readonly onOpen: (id: CardId) => void;
  /** Las herramientas de detalle: van en «Del mercado». */
  readonly tools: ComponentChildren;
  /** Si vienes pidiendo una de ellas, se abre esa pestaña. */
  readonly openTool: boolean;
}) {
  const { tab, setTab, act } = useSteps<PrecioTab>(openTool ? 'market' : 'mine');
  const flow = ranFlow(panel);
  const niche = ran ? nicheForRan(ran) : null;
  const adopt = recordAt(recordAt(panel ?? {}, 'compite'), 'adopt') as Readonly<Record<string, boolean>>;
  const sheet = ran && flow ? priceSheet(panel, ran, flow, niche, adopt) : null;
  const action = precioAction(panel);
  return (
    <>
      {action.go !== 'estrategia' && (
        <Todo
          label={action.label}
          away={action.go !== undefined}
          onClick={() => {
            act(action);
          }}
        />
      )}
      <Tabs name="pr" label="Partes del apartado Precio" tabs={TABS} value={tab} onChange={setTab}>
        {tab === 'mine' && <PriceTry panel={panel} sheet={sheet} idea={ran ? ideaPriceOf(ran) : null} />}
        {tab === 'offer' && <OfferTab panel={panel} />}
        {tab === 'map' && <PriceMapTab panel={panel} />}
        {tab === 'market' &&
          (ran && flow ? (
            <>
              <PriceCard panel={panel} ran={ran} flow={flow} niche={niche} onOpen={onOpen} />
              {tools}
            </>
          ) : (
            <NeedsAnalysis />
          ))}
      </Tabs>
    </>
  );
}
