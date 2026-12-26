/**
 * Tu proyecto, la pantalla principal: el agujero negro en el centro, tus 4 zonas alrededor, tu siguiente
 * paso con un único botón y Astro abajo.
 */
import { places } from '../app/navigation';
import { classic, isFirstTime } from '../state/classic';
import { status } from '../state/store';
import { GoLink } from '../ui/GoLink';
import { Icon } from '../ui/Icon';
import { Skeleton } from '../ui/Skeleton';
import { IdeaEntry } from './proyecto/IdeaEntry';
import { RouteCard } from './proyecto/RouteCard';
import { Universe } from './proyecto/Universe';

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

/** ¿Toca enseñar el universo? (No al cargar, ni la primera vez, ni dentro de Tareas.) */
export const showsUniverse = (): boolean =>
  status.value !== 'loading' && !classic.value.broken && !isFirstTime() && places.value.proyecto !== 'tareas';

export function ProyectoSection() {
  const view = classic.value;
  if (status.value === 'loading')
    return (
      <div class="section-inner">
        <Skeleton lines={4} label="Cargando tu proyecto…" />
      </div>
    );
  if (view.broken) return <Broken />;
  if (isFirstTime())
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
