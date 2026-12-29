/** Tú: tu perfil, tu proyecto, tu cuenta y la app. Todo lo que no es una herramienta. */
import { useState } from 'preact/hooks';
import { places } from '../app/navigation';
import { classicUrl } from '../app/router';
import type { Destination } from '../domain/project/journey';
import { profileSummary, readProfile } from '../domain/route/profile';
import { classic, project } from '../state/classic';
import { status } from '../state/store';
import { usesFilm } from '../state/visual';
import { GoLink } from '../ui/GoLink';
import { Icon, type IconName } from '../ui/Icon';
import { InstallCard } from '../ui/Install';
import { LazyView, once } from '../ui/LazyView';
import { Sheet } from '../ui/Sheet';
import { useWide } from '../ui/useWide';
import { IdeaEntry } from './proyecto/IdeaEntry';
import { ProfileSheet } from './proyecto/ProfileSheet';
import { ModelCard, ProjectCard } from './proyecto/ProjectCards';

/** Tu perfil como constelación: solo donde se dibuja en directo y hay sitio al lado del menú. */
const loadSky = once(() => import('./tu/ProfileSky').then((m) => m.ProfileSky));

interface RowProps {
  readonly icon: IconName;
  readonly title: string;
  readonly text: string;
}

function RowBody({ icon, title, text }: RowProps) {
  return (
    <>
      <Icon name={icon} />
      <span class="row-text">
        <span class="row-title">{title}</span>
        <span class="row-desc">{text}</span>
      </span>
    </>
  );
}

function LinkRow({ to, ...row }: RowProps & { readonly to: Destination }) {
  return (
    <li>
      <GoLink class="menu-row" to={to}>
        <RowBody {...row} />
        {'route' in to && (
          <span class="row-end">
            <Icon name="chevron" size={18} />
          </span>
        )}
      </GoLink>
    </li>
  );
}

function ButtonRow({ onClick, ...row }: RowProps & { readonly onClick: () => void }) {
  return (
    <li>
      <button type="button" class="menu-row" onClick={onClick}>
        <RowBody {...row} />
        <span class="row-end">
          <Icon name="chevron" size={18} />
        </span>
      </button>
    </li>
  );
}

function EditProject() {
  const [changing, setChanging] = useState(false);
  if (!project.value || changing) {
    return (
      <div class="section-inner">
        <IdeaEntry
          mode="later"
          start={changing ? (project.value?.pitch ?? '') : ''}
          onSaved={() => {
            setChanging(false);
          }}
        />
        {changing && (
          <button
            type="button"
            class="btn btn--ghost"
            onClick={() => {
              setChanging(false);
            }}
          >
            Dejarla como está
          </button>
        )}
        <ModelCard />
      </div>
    );
  }
  return (
    <div class="section-inner">
      <ProjectCard />
      <button
        type="button"
        class="btn"
        onClick={() => {
          setChanging(true);
        }}
      >
        <Icon name="pen" size={18} /> Cambiar mi idea
      </button>
      <ModelCard />
    </div>
  );
}

function Privacy() {
  return (
    <div class="section-inner">
      <section class="card" aria-labelledby="data-title">
        <h2 id="data-title" class="card-title">
          <Icon name="lock" size={18} /> Tus datos, en tu dispositivo
        </h2>
        {status.value === 'memory' ? (
          <p class="muted">
            Este navegador no deja guardar datos ahora mismo (¿modo privado?). Puedes mirar, pero no se
            guardará nada nuevo.
          </p>
        ) : (
          <p class="muted">
            No salen de aquí. Tu idea, tu modelo y tu perfil se comparten con la versión clásica: lo que
            cambies en una lo verás en la otra. Antes de cambiar nada guardo una copia.
          </p>
        )}
        <p class="muted">
          Tu conversación con Astro también se queda en este dispositivo. La cuenta es opcional.
        </p>
        <a class="text-link" href={`${classicUrl()}privacidad.html`}>
          Política de privacidad completa <Icon name="external" size={16} />
        </a>
      </section>
    </div>
  );
}

function Menu() {
  const [profile, setProfile] = useState(false);
  const [premium, setPremium] = useState(false);
  const me = readProfile(classic.value.panel);
  const summary = profileSummary(me);
  const sky = useWide() && !usesFilm();
  const line = me.done ? [summary.occ, summary.hours, summary.cap].filter(Boolean).join(' · ') : '';
  return (
    <div class={`section-inner me${sky ? ' me--sky' : ''}`}>
      {sky && <LazyView load={loadSky} label="Tu perfil" />}
      <h2 class="section-title">{summary.name ? `Hola, ${summary.name}` : 'Tu espacio'}</h2>
      <section class="glass" aria-labelledby="tu-project">
        <h3 id="tu-project" class="menu-title">
          Tu proyecto
        </h3>
        <ul class="menu">
          <ButtonRow
            icon="person"
            title="Mi perfil"
            text={line || 'Cuéntale a Astro tu situación'}
            onClick={() => {
              setProfile(true);
            }}
          />
          <LinkRow
            icon="pen"
            title="Editar proyecto"
            text="Tu idea y tu modelo de negocio"
            to={{ route: { kind: 'tab', tab: 'tu', sub: 'editar' } }}
          />
          <LinkRow
            icon="download"
            title="Exportar informe"
            text="Tu análisis de competencia, para copiar o descargar"
            to={{ route: { kind: 'tab', tab: 'ruta', sub: 'analisis' } }}
          />
        </ul>
      </section>
      <section class="glass" aria-labelledby="tu-people">
        <h3 id="tu-people" class="menu-title">
          Cuenta
        </h3>
        <ul class="menu">
          <LinkRow
            icon="star"
            title="Cuenta y logros"
            text="Opcional. En el menú de la versión clásica"
            to={{ classic: 'hub' }}
          />
          <ButtonRow
            icon="eye"
            title="Premium"
            text="Vista previa. No se puede pagar"
            onClick={() => {
              setPremium(true);
            }}
          />
        </ul>
      </section>
      <section class="glass" aria-labelledby="tu-app">
        <h3 id="tu-app" class="menu-title">
          La app
        </h3>
        <ul class="menu">
          <LinkRow
            icon="lock"
            title="Privacidad"
            text="Qué se guarda y dónde"
            to={{ route: { kind: 'tab', tab: 'tu', sub: 'privacidad' } }}
          />
          <LinkRow
            icon="settings"
            title="Ajustes"
            text="Copias, exportar, importar, vibración y errores"
            to={{ route: { kind: 'ajustes' } }}
          />
          <LinkRow
            icon="trash"
            title="Borrar datos"
            text="Con confirmación y copia antes"
            to={{ route: { kind: 'ajustes' } }}
          />
        </ul>
      </section>
      <InstallCard />
      <ProfileSheet
        open={profile}
        onClose={() => {
          setProfile(false);
        }}
      />
      <Sheet
        open={premium}
        title="Premium"
        onClose={() => {
          setPremium(false);
        }}
      >
        <p>
          <span class="badge">Próximamente</span>
        </p>
        <p class="muted">
          Todo lo que usas hoy es gratis y seguirá funcionando igual. Premium todavía no existe: no hay nada
          que pagar ni que reservar. Cuando haya algo que enseñar, estará aquí.
        </p>
      </Sheet>
    </div>
  );
}

export function TuSection() {
  const sub = places.value.tu;
  if (sub === 'editar') return <EditProject />;
  if (sub === 'privacidad') return <Privacy />;
  return <Menu />;
}
