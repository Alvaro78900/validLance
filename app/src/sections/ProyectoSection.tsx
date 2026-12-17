/**
 * Tu proyecto: la entrada «¿Cuál es tu idea?» y, después, el centro de control: lo que te recomienda
 * Astro, tus 6 apartados, tu hoja de ruta, tu idea tal como la entiende Astro, tu modelo y tus datos.
 */
import { navigate } from '../app/navigation';
import { classicUrl } from '../app/router';
import { needsEntry } from '../classic/panel';
import { classic, project } from '../state/classic';
import { status } from '../state/store';
import { Icon } from '../ui/Icon';
import { InstallCard } from '../ui/Install';
import { Skeleton } from '../ui/Skeleton';
import { IdeaEntry } from './proyecto/IdeaEntry';
import { ModelCard, ProjectCard } from './proyecto/ProjectCards';
import { RouteCard } from './proyecto/RouteCard';
import { HubHero, HubModules } from './proyecto/HubCards';

/** Lo primero de Tu proyecto: la entrada si aún no has empezado; si no, tu idea y tu modelo. */
function ProjectArea() {
  const view = classic.value;
  if (view.broken) {
    return (
      <section class="card card--accent" aria-labelledby="proj-broken">
        <h2 id="proj-broken" class="card-title">
          <Icon name="alert" size={18} /> No puedo leer tu proyecto
        </h2>
        <p class="muted">
          Los datos que compartes con la versión clásica están dañados. Para no perder nada, no escribo
          encima. Puedes recuperar una copia de seguridad en Ajustes.
        </p>
      </section>
    );
  }
  if (needsEntry(view.panel ?? { ver: 5 }, view.astroWelcomed)) return <IdeaEntry mode="first" />;
  return (
    <>
      <HubHero />
      <HubModules />
      <RouteCard />
      {project.value ? <ProjectCard /> : <IdeaEntry mode="later" />}
      <ModelCard />
    </>
  );
}

function DataCard() {
  return (
    <section class="card" aria-labelledby="data-title">
      <div class="card-row">
        <h2 id="data-title" class="card-title">
          <Icon name="lock" size={18} /> Tus datos, en tu dispositivo
        </h2>
      </div>
      {status.value === 'memory' ? (
        <p class="muted">
          Este navegador no deja guardar datos ahora mismo (¿modo privado?). Puedes mirar, pero no se guardará
          nada nuevo.
        </p>
      ) : classic.value.broken ? (
        <p class="muted">
          Tus datos de la versión clásica están dañados. Puedes recuperar una copia de seguridad en Ajustes.
        </p>
      ) : (
        <p class="muted">
          No salen de aquí. Tu idea, tu modelo y tu perfil se comparten con la versión clásica: lo que cambies
          en una lo verás en la otra. Antes de cambiar nada guardo una copia.
        </p>
      )}
      <a
        class="text-link"
        href="#/ajustes"
        onClick={(event) => {
          event.preventDefault();
          navigate({ kind: 'ajustes' });
        }}
      >
        Copias, exportar, importar o borrar <Icon name="chevron" size={16} />
      </a>
    </section>
  );
}

export function ProyectoSection() {
  return (
    <div class="section-inner">
      {status.value === 'loading' ? <Skeleton lines={4} label="Cargando tu proyecto…" /> : <ProjectArea />}
      {status.value !== 'loading' && <DataCard />}
      <p class="note" hidden={status.value === 'loading'}>
        Estás en la <strong>versión nueva</strong>, que se está construyendo por partes. Lo que aún no está
        aquí lo tienes en la{' '}
        <a class="text-link" href={classicUrl('hub')}>
          versión clásica
        </a>
        .
      </p>
      {/* Al final: el navegador puede ofrecer instalar un rato después, y así no empuja nada hacia abajo. */}
      <InstallCard />
    </div>
  );
}
