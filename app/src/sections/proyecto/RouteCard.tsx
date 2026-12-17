/**
 * «Hoja de ruta de Astro» en Tu proyecto, como la de la clásica: si aún no le has contado tu situación,
 * te invita a hacerlo; si ya lo hiciste, te enseña lo que toca esta semana, tu avance y la ruta completa.
 * Los pasos se marcan a mano o solos (cuando la app ve que ya lo hiciste).
 */
import { useState } from 'preact/hooks';
import { classicUrl } from '../../app/router';
import { firstName, formatHours, readProfile, routeInfo, type RouteInfo } from '../../domain/route/profile';
import { isStepDone, optionLabel, type RouteStep } from '../../domain/route/route';
import { classic } from '../../state/classic';
import { toggleRouteStep } from '../../state/project';
import { Icon } from '../../ui/Icon';
import { ProfileSheet } from './ProfileSheet';

/** Nombre del apartado de la clásica al que lleva cada paso. */
const MODULE_NAMES: Readonly<Record<string, string>> = {
  compite: 'Compite',
  valida: 'Valida',
  genera: 'Genera',
  lanza: 'Lanza',
  panel: 'Panel',
};

/** Texto con **negritas** (las notas de Astro), sin meter HTML. */
function Bold({ text }: { readonly text: string }) {
  return <>{text.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part))}</>;
}

const lowerFirst = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1);

function StepItem({
  step,
  info,
  full,
}: {
  readonly step: RouteStep;
  readonly info: RouteInfo;
  readonly full: boolean;
}) {
  // Mientras se guarda, la casilla ya enseña lo que pulsaste (como en una app); luego manda lo guardado.
  const [pending, setPending] = useState<boolean | null>(null);
  const saved = isStepDone(step.id, info.done, info.auto);
  const done = pending ?? saved;
  const automatic = Boolean(info.auto[step.id]) && !info.done[step.id];
  const module = MODULE_NAMES[step.mod];
  const meta = [formatHours(step.h)];
  if (step.min > 1) meta.push(`${String(step.min)} semanas de espera`);
  return (
    <li class={`route-step${done ? ' is-done' : ''}`}>
      <label class="route-check">
        <input
          type="checkbox"
          checked={done}
          disabled={automatic}
          aria-describedby={automatic ? `auto-${step.id}${full ? '-full' : ''}` : undefined}
          onChange={() => {
            if (pending !== null) return;
            setPending(!saved);
            void toggleRouteStep(step.id, !saved).finally(() => {
              setPending(null);
            });
          }}
        />
        <span class="route-box" aria-hidden="true">
          <Icon name="check" size={16} />
        </span>
        <span class="route-text">
          <span class="route-title">{step.t}</span>
          <span class="route-meta">
            {meta.join(' · ')}
            {automatic && (
              <span class="route-auto" id={`auto-${step.id}${full ? '-full' : ''}`}>
                Marcado solo
              </span>
            )}
            {full && (
              <span>
                Semana {step.w}
                {step.we > step.w ? `–${String(step.we)}` : ''}
              </span>
            )}
          </span>
          {full && step.why && <span class="route-why">{step.why}</span>}
        </span>
      </label>
      {module && !done && (
        <a class="btn btn--small btn--ghost route-go" href={classicUrl(step.mod)}>
          {module} <Icon name="external" size={14} />
          <span class="sr-only">(se abre en la versión clásica)</span>
        </a>
      )}
    </li>
  );
}

function FullRoute({ info }: { readonly info: RouteInfo }) {
  return (
    <div class="route-phases" id="route-full">
      {info.route.phases.map((phase) => {
        const done = phase.steps.filter((step) => isStepDone(step.id, info.done, info.auto)).length;
        return (
          <section key={phase.id} class="route-phase" aria-labelledby={`phase-${String(phase.id)}`}>
            <header>
              <h4 id={`phase-${String(phase.id)}`}>
                Fase {phase.id} · {phase.t}
              </h4>
              {phase.steps.length > 0 && (
                <span class="fine">
                  Semanas {phase.w0}
                  {phase.w1 > phase.w0 ? `–${String(phase.w1)}` : ''} · {done} de {phase.steps.length}
                </span>
              )}
            </header>
            <p class="fine">{phase.goal}</p>
            <ul class="route-steps">
              {phase.steps.map((step) => (
                <StepItem key={step.id} step={step} info={info} full />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function RouteBody({ info, onEdit }: { readonly info: RouteInfo; readonly onEdit: () => void }) {
  const [open, setOpen] = useState(info.open);
  const { route, profile, progress, week } = info;
  const name = firstName(profile.name);
  const goal = optionLabel('goal', profile.goal);
  const line = `${formatHours(route.hours)} a la semana · unas ${String(route.nWeeks)} semanas hasta tus primeros clientes${goal ? ` · ${lowerFirst(goal)}` : ''}`;
  const rows = info.rows.length ? info.rows : info.next.slice(0, 2);
  return (
    <section class="card route" aria-labelledby="route-title">
      <header class="route-head">
        <span class="model-icon" aria-hidden="true">
          <Icon name="route" size={22} />
        </span>
        <div class="route-heading">
          <p class="eyebrow">Hoja de ruta de Astro</p>
          <h2 id="route-title" class="card-title">
            {name ? `${name}, esta es tu ruta` : 'Esta es tu ruta'}
          </h2>
          <p class="muted">{line}</p>
        </div>
      </header>
      <div class="route-progress" role="img" aria-label={`Avance de tu ruta: ${String(progress.pct)} %`}>
        <b>{progress.pct} %</b>
        <span class="route-bar">
          <i style={{ width: `${String(Math.max(progress.pct, 2))}%` }} />
        </span>
        <small>
          {progress.n} de {progress.total} pasos
        </small>
      </div>

      {info.finished ? (
        <div class="route-now">
          <p class="eyebrow">Ruta completada</p>
          <p>
            Has recorrido todos los pasos. Revisa el Go / No-Go del Panel y decide con tus datos: seguir,
            ajustar o parar.
          </p>
        </div>
      ) : (
        <div class="route-now">
          <p class="eyebrow">
            Esta semana · semana {week.n || 1} de {route.nWeeks} · ≈ {formatHours(week.h || route.usable)}
          </p>
          <ul class="route-steps">
            {rows.map((step) => (
              <StepItem key={step.id} step={step} info={info} full={false} />
            ))}
          </ul>
          <p class="route-slots">
            <Icon name="clock" size={16} />
            <span>
              Reserva{' '}
              <b>
                {route.nBlocks} {route.nBlocks === 1 ? 'bloque' : 'bloques'} de {route.block} min
              </b>
              : {info.slots.join(' · ')}
            </span>
          </p>
        </div>
      )}

      {route.notes.length > 0 && (
        <ul class="route-notes">
          {route.notes.slice(0, 2).map((note) => (
            <li key={note}>
              <Bold text={note} />
            </li>
          ))}
        </ul>
      )}

      <div class="route-actions">
        <button
          type="button"
          class="btn btn--ghost"
          aria-expanded={open}
          aria-controls="route-full"
          onClick={() => {
            setOpen(!open);
          }}
        >
          {open ? 'Ocultar la ruta completa' : 'Ver la ruta completa'}
          <Icon name="chevron" size={16} />
        </button>
        <a class="btn btn--ghost" href={classicUrl('hub')}>
          Hablar de mi ruta con Astro <Icon name="external" size={14} />
          <span class="sr-only">(se abre en la versión clásica)</span>
        </a>
        <button type="button" class="btn btn--ghost" onClick={onEdit}>
          Cambiar mi perfil
        </button>
      </div>
      {open && <FullRoute info={info} />}
    </section>
  );
}

function RouteInvite({ onEdit }: { readonly onEdit: () => void }) {
  const profile = readProfile(classic.value.panel);
  const name = firstName(profile.name);
  return (
    <section class="card route route--invite" aria-labelledby="route-title">
      <header class="route-head">
        <span class="model-icon" aria-hidden="true">
          <Icon name="route" size={22} />
        </span>
        <div class="route-heading">
          <p class="eyebrow">Hoja de ruta de Astro</p>
          <h2 id="route-title" class="card-title">
            {name ? `${name}, ¿preparamos tu ruta?` : 'Una ruta a tu medida'}
          </h2>
          <p class="muted">
            {profile.skip
              ? 'Antes te saltaste esta parte. Con 5 preguntas rápidas (situación, objetivo, tiempo y presupuesto) Astro te prepara un plan paso a paso que cabe en tu semana.'
              : 'Cuéntale a Astro tu situación, tu objetivo y cuánto tiempo tienes. En un minuto te prepara un plan paso a paso que cabe en tu semana.'}
          </p>
        </div>
      </header>
      <button type="button" class="btn btn--primary btn--wide" onClick={onEdit}>
        <Icon name="route" size={18} /> Preparar mi ruta <Icon name="chevron" size={18} />
      </button>
    </section>
  );
}

export function RouteCard() {
  const [editing, setEditing] = useState(false);
  const view = classic.value;
  const info = routeInfo(view.panel, view.agentIdea);
  const edit = (): void => {
    setEditing(true);
  };
  return (
    <>
      {info ? <RouteBody info={info} onEdit={edit} /> : <RouteInvite onEdit={edit} />}
      <ProfileSheet
        open={editing}
        onClose={() => {
          setEditing(false);
        }}
      />
    </>
  );
}
