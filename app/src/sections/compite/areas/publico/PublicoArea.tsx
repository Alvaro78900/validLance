/**
 * Apartado Público: arriba, lo único que falta ahora. Después, tu cliente, quién más lo atiende, sus
 * quejas y lo típico de tu sector.
 */
import type { ComponentChildren } from 'preact';
import type { PanelObject } from '../../../../classic/panel';
import { ranFlow, type RanBrief } from '../../../../domain/compite/brief';
import { promiseOf } from '../../../../domain/compite/express';
import { myRivals } from '../../../../domain/compite/myRivals';
import { publicoAction, type PublicoTab } from '../../../../domain/compite/publico';
import { audienceSheet } from '../../../../domain/compite/space';
import type { CardId } from '../../detailState';
import { Complaints } from '../../space/Express';
import { AudienceCard } from '../../space/Sheets';
import { MethodHelp, NeedsAnalysis, useSteps } from '../shared';
import { Todo } from '../parts';
import { Tabs } from '../Tabs';
import { IdealClient } from './IdealClient';
import { Segments } from './Segments';
import { ThemeChart } from './ThemeChart';
import './publico.css';

const TABS: readonly { readonly id: PublicoTab; readonly label: string }[] = [
  { id: 'client', label: 'Tu cliente' },
  { id: 'who', label: 'Quién atiende' },
  { id: 'bad', label: 'Quejas' },
  { id: 'sector', label: 'Del sector' },
];

export function PublicoArea({
  panel,
  ran,
  onOpen,
  tools,
  openTool,
}: {
  readonly panel: PanelObject | null;
  readonly ran: RanBrief | null;
  readonly onOpen: (id: CardId) => void;
  /** Las herramientas de detalle: van en «Del sector». */
  readonly tools: ComponentChildren;
  /** Si vienes pidiendo una de ellas, se abre esa pestaña. */
  readonly openTool: boolean;
}) {
  const { tab, setTab, act } = useSteps<PublicoTab>(openTool ? 'sector' : 'client');
  const rivals = myRivals(panel);
  const flow = ranFlow(panel);
  const action = publicoAction(panel);
  const sector = ran && flow ? audienceSheet(panel, ran, flow) : null;
  return (
    <>
      {action.go !== 'precio' && (
        <Todo
          label={action.label}
          away={action.go !== undefined}
          onClick={() => {
            act(action);
          }}
        />
      )}
      <Tabs name="pu" label="Partes del apartado Público" tabs={TABS} value={tab} onChange={setTab}>
        {tab === 'who' && (
          <Segments
            panel={panel}
            suggestions={sector?.profiles.map((p) => p.persona.n) ?? []}
            business={sector?.modelLabel ?? null}
          />
        )}
        {tab === 'client' && <IdealClient panel={panel} />}
        {tab === 'bad' && (
          <section class="cs-block ex" id="pu-bad" aria-labelledby="cs-bad-t">
            <h3 id="cs-bad-t">Quejas sobre tus rivales</h3>
            <MethodHelp>
              Lo que la gente repite en sus quejas es lo que pide que alguien arregle. Si tú lo arreglas,
              tienes un argumento de venta: cuéntalo.
            </MethodHelp>
            {rivals.length > 0 && <ThemeChart rivals={rivals} />}
            <Complaints rivals={rivals} promise={promiseOf(panel)} />
          </section>
        )}
        {tab === 'sector' &&
          (ran && flow ? (
            <>
              <AudienceCard panel={panel} ran={ran} flow={flow} onOpen={onOpen} />
              {tools}
            </>
          ) : (
            <NeedsAnalysis />
          ))}
      </Tabs>
    </>
  );
}
