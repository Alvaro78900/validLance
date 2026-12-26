/**
 * Tu proyecto, la pantalla principal: el agujero negro en el centro, tus 4 zonas alrededor, tu siguiente
 * paso con un único botón y Astro abajo.
 */
import { useState } from 'preact/hooks';
import { places } from '../app/navigation';
import holeUrl from '../assets/agujero-negro.webp';
import { needsEntry } from '../classic/panel';
import { nextStep, zones, type Zone, type ZoneId } from '../domain/project/journey';
import { classic } from '../state/classic';
import { status } from '../state/store';
import { GoLink } from '../ui/GoLink';
import { Icon } from '../ui/Icon';
import { LazyView, once } from '../ui/LazyView';
import { Sheet } from '../ui/Sheet';
import { Skeleton } from '../ui/Skeleton';
import { IdeaEntry } from './proyecto/IdeaEntry';
import { RouteCard } from './proyecto/RouteCard';
import { ZoneSheet } from './proyecto/ZoneSheet';

const loadChat = once(() => import('./astro/Chat').then((m) => m.Chat));

function Broken() {
  return (
    <div class="section-inner">
      <section class="card card--accent" aria-labelledby="proj-broken">
        <h2 id="proj-broken" class="card-title">
          <Icon name="alert" size={18} /> No puedo leer tu proyecto
        </h2>
        <p class="muted">
          Los datos que compartes con la versión clásica están dañados. Para no perder nada, no escribo
          encima. Puedes recuperar una copia de seguridad en Ajustes.
        </p>
        <GoLink class="btn" to={{ route: { kind: 'ajustes' } }}>
          Ir a Ajustes
        </GoLink>
      </section>
    </div>
  );
}

function ZoneButton({ zone, onOpen }: { readonly zone: Zone; readonly onOpen: () => void }) {
  return (
    <button
      type="button"
      class={`zone zone--${zone.id} zone--${zone.side}${zone.pending ? ' is-pending' : ''}`}
      onClick={onOpen}
    >
      <span class="zone-name">{zone.name}</span>
      <span class="zone-line">{zone.line}</span>
    </button>
  );
}

function NextStep() {
  const { panel, agentIdeaText } = classic.value;
  const step = nextStep(panel, agentIdeaText);
  return (
    <section class="next" aria-labelledby="next-title">
      <div class="next-text">
        <h2 id="next-title" class="eyebrow">
          Tu siguiente paso
        </h2>
        <p class="next-what">{step.title}</p>
      </div>
      <GoLink class="btn btn--primary btn--wide" to={step.to}>
        {step.button}
      </GoLink>
    </section>
  );
}

function AskAstro() {
  const [text, setText] = useState('');
  const [asked, setAsked] = useState<string | null>(null);
  const close = () => {
    setAsked(null);
  };
  return (
    <>
      <form
        class="ask"
        onSubmit={(event) => {
          event.preventDefault();
          setAsked(text.trim());
          setText('');
        }}
      >
        <input
          class="ask-input"
          aria-label="Pregunta a Astro por tu proyecto"
          placeholder="Pregunta a Astro"
          autoComplete="off"
          maxLength={300}
          value={text}
          onInput={(event) => {
            setText(event.currentTarget.value);
          }}
        />
        <button type="submit" class="ask-send" aria-label={text.trim() ? 'Enviar' : 'Abrir la conversación'}>
          <Icon name={text.trim() ? 'send' : 'chat'} size={20} />
        </button>
      </form>
      <Sheet open={asked !== null} title="Astro" onClose={close}>
        <LazyView load={loadChat} label="Astro" props={{ first: asked ?? '', onGo: close }} />
      </Sheet>
    </>
  );
}

function Universe() {
  const [open, setOpen] = useState<ZoneId | null>(null);
  const { panel, agentIdea } = classic.value;
  const list = zones(panel, agentIdea);
  const side = (which: Zone['side']) => (
    <div class={`zones zones--${which}`}>
      {list
        .filter((z) => z.side === which)
        .map((z) => (
          <ZoneButton
            key={z.id}
            zone={z}
            onOpen={() => {
              setOpen(z.id);
            }}
          />
        ))}
    </div>
  );
  return (
    <div class="universe">
      <div class="universe-stage">
        <img class="universe-hole" src={holeUrl} width="1000" height="640" alt="" decoding="async" />
        {side('left')}
        {side('right')}
      </div>
      <div class="universe-foot">
        <NextStep />
        <AskAstro />
      </div>
      <ZoneSheet
        id={open}
        onClose={() => {
          setOpen(null);
        }}
      />
    </div>
  );
}

export function ProyectoSection() {
  const view = classic.value;
  if (status.value === 'loading')
    return (
      <div class="section-inner">
        <Skeleton lines={4} label="Cargando tu proyecto…" />
      </div>
    );
  if (view.broken) return <Broken />;
  if (needsEntry(view.panel ?? { ver: 5 }, view.astroWelcomed))
    return (
      <div class="section-inner">
        <IdeaEntry mode="first" />
      </div>
    );
  if (places.value.proyecto === 'tareas')
    return (
      <div class="section-inner">
        <RouteCard />
      </div>
    );
  return <Universe />;
}
