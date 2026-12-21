/**
 * «Plan de acción» (`xa()` de la clásica): 52 semanas en 6 fases, con hitos que marcas al hacerlos
 * (`compite.road`), el siguiente paso y, en la fase de probar la demanda, la prueba de anuncios.
 */
import type { Flow, FlowMilestone, FlowPhase } from '../../domain/compite/market';
import { formatNumber } from '../../domain/compite/market';
import { formatEuros } from '../../lib/format';
import { Icon } from '../../ui/Icon';
import { SectionLink } from '../../ui/SectionLink';
import { Meter } from './BriefCard';

type Flags = Readonly<Record<string, boolean>>;

interface Props {
  readonly flow: Flow;
  readonly road: Flags;
  readonly openPhases: Flags;
  readonly onPhaseToggle: (id: string, open: boolean) => void;
  readonly onRoad: (id: string) => void;
  readonly onMap: () => void;
  /** «Propuestas»: abre «Riesgos y estrategia» en las propuestas para diferenciarte. */
  readonly onProposals: () => void;
}

const MODULE: Readonly<Record<string, string>> = {
  valida: 'Valida',
  genera: 'Genera',
  lanza: 'Lanza',
  compite: 'Compite',
  bo: 'Propuestas',
};

export const weeksLabel = (w0: number, w1: number): string =>
  w1 > w0 ? `Semanas ${String(w0)} a ${String(w1)}` : `Semana ${String(w0)}`;

type PhaseState = 'done' | 'doing' | 'todo';

/** Cuántos hitos llevas, cuántos hay y cuál es el siguiente (`Z()` de la clásica). */
export function planProgress(
  flow: Flow,
  road: Flags,
): { readonly done: number; readonly all: number; readonly next: FlowMilestone | undefined } {
  const all = flow.plan.phases.flatMap((p) => p.ms);
  return { done: all.filter((m) => road[m.id]).length, all: all.length, next: all.find((m) => !road[m.id]) };
}

function phaseState(phase: FlowPhase, road: Flags): PhaseState {
  const done = phase.ms.filter((m) => road[m.id]).length;
  return done === phase.ms.length ? 'done' : done ? 'doing' : 'todo';
}

/** La prueba de anuncios de la fase 2 («Probar la demanda»). */
function AdTest({ flow }: { readonly flow: Flow }) {
  const t = flow.plan.test;
  const ads = flow.ads;
  return (
    <div class="cp-pl-test">
      <p class="cp-pl-test-h">
        <b>Prueba de anuncios de esta fase</b>
        <span
          class="cp-bd cp-bd--e"
          title={`Clics = presupuesto de la fase ÷ coste por clic en Google. Registros = clics × conversión. Clientes = registros × ${formatNumber(ads.leadCust, 0)} %.`}
        >
          Cálculo
        </span>
      </p>
      <p>
        {t.adBudget ? (
          <>
            Con <b>{formatEuros(t.adBudget)}</b> comprarías ≈ <b>{t.canClicks}</b> clics en Google (≈{' '}
            {formatNumber(ads.cpcG, 2)} € cada uno), unos <b>{t.canLeads}</b> registros (
            {formatNumber(ads.conv, 1)} %) y ≈ <b>{t.canCust}</b> clientes.
          </>
        ) : (
          'Sin presupuesto no hay prueba de pago: usa solo canales gratuitos.'
        )}
      </p>
      <p class={`cp-pl-v cp-pl-v--${t.enough ? 'ok' : 'warn'}`}>
        <Icon name={t.enough ? 'check' : 'alert'} size={16} />
        <span>
          {t.enough
            ? `Alcanza para el objetivo de ${String(t.goal)} respuestas.`
            : `Para ${String(t.goal)} registros necesitas ≈ ${String(t.need)} clics (≈ ${formatEuros(t.needCost)}). Cubre la diferencia con canales gratuitos (grupos, alianzas, boca a boca) o sube el presupuesto de la fase.`}
        </span>
      </p>
      <p class="fine">
        Regla de decisión: no escales los anuncios si el coste por cliente supera {formatEuros(ads.maxCac)}{' '}
        (un tercio de lo que vale un cliente). Hoy se estima en ≈ {formatEuros(Math.round(ads.cacAds))}.
      </p>
    </div>
  );
}

function MilestoneLink({
  mod,
  title,
  onMap,
  onProposals,
}: {
  readonly mod: string;
  readonly title: string;
  readonly onMap: () => void;
  readonly onProposals: () => void;
}) {
  const name = MODULE[mod] ?? mod;
  if (mod === 'compite' || mod === 'bo') {
    return (
      <button
        type="button"
        class="btn btn--small btn--ghost"
        aria-label={`Abrir ${name} para: ${title}`}
        onClick={mod === 'bo' ? onProposals : onMap}
      >
        {name} <Icon name="chevron" size={16} />
      </button>
    );
  }
  return (
    <SectionLink section={mod} class="btn btn--small btn--ghost">
      {name}
      <span class="sr-only"> para: {title}</span>
    </SectionLink>
  );
}

export function PlanCard({ flow, road, openPhases, onPhaseToggle, onRoad, onMap, onProposals }: Props) {
  const plan = flow.plan;
  const budget = flow.rep.budget;
  const progress = planProgress(flow, road);
  const next = progress.next;
  return (
    <div class="cp-plan">
      <div class="cp-pl-top">
        <div class="cp-pl-k">
          <b>{plan.weeks}</b>
          <span>semanas</span>
        </div>
        <div class="cp-pl-k">
          <b>{budget ? formatEuros(plan.total) : '—'}</b>
          <span>presupuesto</span>
        </div>
        <div class="cp-pl-k">
          <b>{budget ? formatEuros(plan.first) : '—'}</b>
          <span>en los primeros 3 meses</span>
        </div>
        <div class="cp-pl-k">
          <b>
            {progress.done}/{progress.all}
          </b>
          <span>hitos hechos</span>
        </div>
      </div>
      <Meter
        value={progress.all ? (progress.done / progress.all) * 100 : 0}
        tone="ok"
        label={`Hitos hechos: ${String(progress.done)} de ${String(progress.all)}`}
      />
      <ol class="cp-pl-strip" aria-label="Fases del plan">
        {plan.phases.map((p, i) => (
          <li
            key={p.id}
            class={`is-${phaseState(p, road)}`}
            style={{ flex: Math.sqrt(p.weeks).toFixed(2) }}
            title={`${p.t} · ${weeksLabel(p.w0, p.w1)} · ${String(p.ms.filter((m) => road[m.id]).length)} de ${String(p.ms.length)} hitos`}
          >
            <b>F{i + 1}</b>
            <span>{p.w1 > p.w0 ? `Sem. ${String(p.w0)}–${String(p.w1)}` : `Sem. ${String(p.w0)}`}</span>
          </li>
        ))}
      </ol>
      {next ? (
        <div class="cp-pl-next">
          <Icon name="chevron" size={16} />
          <span>
            <b>Siguiente paso:</b> {next.t} <span class="muted">({weeksLabel(next.w0, next.w1)})</span>
          </span>
          <button
            type="button"
            class="btn btn--small"
            onClick={() => {
              if (!next.ph) return;
              onPhaseToggle(next.ph, true);
              requestAnimationFrame(() => {
                document.getElementById(`cp-ph-${next.ph ?? ''}`)?.scrollIntoView({ block: 'center' });
              });
            }}
          >
            Ver fase
          </button>
        </div>
      ) : (
        <div class="cp-pl-next is-ok">
          <Icon name="check" size={16} />
          <span>
            <b>Plan completo.</b> Has marcado todos los hitos.
          </span>
        </div>
      )}
      <div class="cp-phs">
        {plan.phases.map((p, i) => {
          const done = p.ms.filter((m) => road[m.id]).length;
          return (
            <details
              key={p.id}
              id={`cp-ph-${p.id}`}
              class={`cp-ph is-${phaseState(p, road)}`}
              open={!!openPhases[p.id]}
              onToggle={(event) => {
                const isOpen = event.currentTarget.open;
                if (isOpen !== !!openPhases[p.id]) onPhaseToggle(p.id, isOpen);
              }}
            >
              <summary>
                <span class="cp-ph-n">F{i + 1}</span>
                <span class="cp-ph-t">
                  <b>{p.t}</b>
                  <small>
                    {weeksLabel(p.w0, p.w1)}
                    {/^Semana/.test(p.when) ? '' : ` · ${p.when}`}
                  </small>
                </span>
                {budget > 0 && <span class="cp-tag">≈ {formatEuros(p.eur)}</span>}
                <span class="cp-ph-c tnum">
                  {done}/{p.ms.length}
                </span>
                <span class="cp-ph-chev" aria-hidden="true">
                  <Icon name="chevron" size={18} />
                </span>
              </summary>
              <ul class="cp-msl">
                {p.ms.map((m) => {
                  const on = !!road[m.id];
                  return (
                    <li key={m.id} class={`cp-ms${on ? ' is-done' : ''}`}>
                      <button
                        type="button"
                        class="cp-bx"
                        role="checkbox"
                        aria-checked={on}
                        aria-label={m.t}
                        onClick={() => {
                          onRoad(m.id);
                        }}
                      >
                        <Icon name="check" size={16} />
                      </button>
                      <div class="cp-ms-t">
                        <b>{m.t}</b>
                        <p>{m.goal}</p>
                        <div class="cp-tags">
                          <span class="cp-tag">
                            <Icon name="clock" size={14} /> {weeksLabel(m.w0, m.w1)}
                          </span>
                          {budget > 0 && <span class="cp-tag">≈ {formatEuros(m.eur)}</span>}
                        </div>
                      </div>
                      {m.mod && (
                        <MilestoneLink mod={m.mod} title={m.t} onMap={onMap} onProposals={onProposals} />
                      )}
                    </li>
                  );
                })}
              </ul>
              {p.id === 'f2' && <AdTest flow={flow} />}
            </details>
          );
        })}
      </div>
    </div>
  );
}
