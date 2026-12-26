/** Lo que hay dentro de cada zona de Tu proyecto. Se abre en una hoja, sin perder la pantalla. */
import { useState } from 'preact/hooks';
import type { Route, SubId } from '../../app/router';
import { phraseOf } from '../../domain/compite/express';
import { SECTIONS, sectionStatus } from '../../domain/compite/sections';
import { nextPlayLine, summaryLine } from '../../domain/project/competitionLine';
import { demandResults, zones, type Destination, type ZoneId } from '../../domain/project/journey';
import { profileSummary, readProfile } from '../../domain/route/profile';
import { classic } from '../../state/classic';
import { GoLink } from '../../ui/GoLink';
import { Icon, type IconName } from '../../ui/Icon';
import { Sheet } from '../../ui/Sheet';
import { ProfileSheet } from './ProfileSheet';

interface BodyProps {
  /** Al salir hacia otra pantalla: cierra la hoja. */
  readonly onGo: () => void;
}

const ruta = (sub: SubId): Route => ({ kind: 'tab', tab: 'ruta', sub });

/** Una pantalla vacía útil: qué irá aquí y un botón para empezar. */
function Empty({
  text,
  button,
  to,
  onGo,
}: BodyProps & { readonly text: string; readonly button: string; readonly to: Destination }) {
  return (
    <div class="zone-empty">
      <p class="muted">{text}</p>
      <GoLink class="btn btn--primary btn--wide" to={to} onGo={onGo}>
        {button}
      </GoLink>
    </div>
  );
}

function Validation({ onGo }: BodyProps) {
  const results = demandResults(classic.value.panel);
  const valida: Destination = { classic: 'valida' };
  if (!results)
    return (
      <Empty
        text="Aquí verás cuánta gente se interesa por tu idea: visitas, registros y respuestas de tu encuesta."
        button="Empezar Valida"
        to={valida}
        onGo={onGo}
      />
    );
  return (
    <>
      <dl class="figures">
        {(
          [
            ['Visitas', results.visits],
            ['Registros', results.signups],
            ['Encuestas', results.surveys],
          ] as const
        ).map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value.toLocaleString('es-ES')}</dd>
          </div>
        ))}
      </dl>
      <p class="fine">Son las cifras que anotaste tú en Valida.</p>
      <GoLink class="btn btn--primary btn--wide" to={valida} onGo={onGo}>
        Ir a Valida
      </GoLink>
    </>
  );
}

const STATE_TEXT = { done: 'Listo', doing: 'En marcha', pending: 'Pendiente' } as const;

function Competition({ onGo }: BodyProps) {
  const { panel, agentIdea } = classic.value;
  const compite: Destination = { route: ruta('compite') };
  if (zones(panel, agentIdea).find((z) => z.id === 'competencia')?.pending)
    return (
      <Empty
        text="Aquí verás contra quién compites, a quién venden, cuánto cobran y dónde está tu hueco."
        button="Empezar Compite"
        to={compite}
        onGo={onGo}
      />
    );
  const lines = [summaryLine(panel), phraseOf(panel), nextPlayLine(panel)].filter(Boolean);
  const group = (essential: boolean) => (
    <ul class="menu menu--tight">
      {SECTIONS.filter((s) => s.essential === essential).map((s) => {
        const { state, conclusion } = sectionStatus(s.id, panel);
        return (
          <li key={s.id}>
            <GoLink class="menu-row" to={{ route: ruta(s.id) }} onGo={onGo}>
              <span class="row-text">
                <span class="row-title">{s.name}</span>
                {conclusion && <span class="row-desc">{conclusion}</span>}
              </span>
              <span class={`state state--${state}`}>{STATE_TEXT[state]}</span>
            </GoLink>
          </li>
        );
      })}
    </ul>
  );
  return (
    <>
      {lines.map((line) => (
        <p key={line} class="muted">
          {line}
        </p>
      ))}
      {group(true)}
      <details class="more">
        <summary>Avanzado</summary>
        {group(false)}
      </details>
      <GoLink class="btn btn--wide" to={compite} onGo={onGo}>
        Abrir Compite
      </GoLink>
    </>
  );
}

function Information({ onEdit }: { readonly onEdit: () => void }) {
  const profile = readProfile(classic.value.panel);
  const s = profileSummary(profile);
  const facts = [
    ['Tu situación', s.occ],
    ['Lo que ya tienes', s.res.join(' · ')],
    ['Tu tiempo', s.hours],
    ['Tu presupuesto', s.cap],
  ].filter(([, value]) => value);
  return (
    <>
      <p class="muted">
        Las habilidades que necesitas y cómo desarrollarlas, según tu perfil.{' '}
        <span class="badge">Muy pronto aquí</span>
      </p>
      {profile.done && facts.length > 0 && (
        <dl class="facts facts--two">
          {facts.map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
      <button type="button" class={`btn btn--wide${profile.done ? '' : ' btn--primary'}`} onClick={onEdit}>
        {profile.done ? 'Cambiar mi perfil' : 'Contarle a Astro mi situación'}
      </button>
    </>
  );
}

const PLANS: readonly {
  readonly name: string;
  readonly text: string;
  readonly icon: IconName;
  readonly to: Destination;
}[] = [
  {
    name: 'Tareas',
    text: 'Tu proyecto, semana a semana',
    icon: 'check',
    to: { route: { kind: 'tab', tab: 'proyecto', sub: 'tareas' } },
  },
  {
    name: 'Diferénciate de la competencia',
    text: 'Tu diagnóstico, tu sitio y tus 3 acciones',
    icon: 'target',
    to: { route: ruta('estrategia') },
  },
];

function Organization({ onGo }: BodyProps) {
  return (
    <>
      <ul class="menu menu--tight">
        {PLANS.map((p) => (
          <li key={p.name}>
            <GoLink class="menu-row" to={p.to} onGo={onGo}>
              <Icon name={p.icon} />
              <span class="row-text">
                <span class="row-title">{p.name}</span>
                <span class="row-desc">{p.text}</span>
              </span>
              <span class="row-end">
                <Icon name="chevron" size={18} />
              </span>
            </GoLink>
          </li>
        ))}
      </ul>
      <p class="fine">
        <span class="badge">Muy pronto aquí</span> Por dónde empezar, Marketing y Plan a tu medida.
      </p>
    </>
  );
}

const TITLES: Readonly<Record<ZoneId, string>> = {
  validacion: 'Validación',
  competencia: 'Competencia',
  informacion: 'Información',
  organizacion: 'Organización y estrategia',
};

export function ZoneSheet({ id, onClose }: { readonly id: ZoneId | null; readonly onClose: () => void }) {
  const [editing, setEditing] = useState(false);
  return (
    <>
      <Sheet open={id !== null} title={id ? TITLES[id] : ''} onClose={onClose}>
        {id === 'validacion' && <Validation onGo={onClose} />}
        {id === 'competencia' && <Competition onGo={onClose} />}
        {id === 'organizacion' && <Organization onGo={onClose} />}
        {id === 'informacion' && (
          <Information
            onEdit={() => {
              // Primero se cierra esta hoja (vuelve un paso atrás) y entonces se abre la otra.
              window.addEventListener(
                'popstate',
                () => {
                  setEditing(true);
                },
                { once: true },
              );
              onClose();
            }}
          />
        )}
      </Sheet>
      <ProfileSheet
        open={editing}
        onClose={() => {
          setEditing(false);
        }}
      />
    </>
  );
}
