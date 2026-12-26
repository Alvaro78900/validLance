import { route } from '../app/navigation';
import { isSectionId } from '../domain/compite/sectionIds';
import { ClassicLink, ComingSoonNote } from '../ui/ClassicLink';
import { Icon } from '../ui/Icon';
import { LazyView, once } from '../ui/LazyView';
import { SectionLink } from '../ui/SectionLink';

/** Compite se descarga aparte, solo al abrirlo. */
export const loadCompite = once(() => import('./compite/CompiteScreen').then((m) => m.CompiteScreen));

/** La primera pantalla de Compite (la espiral). */
const loadSpace = once(() => import('./compite/SpaceScreen').then((m) => m.SpaceScreen));

/** Un apartado del análisis (Competidores, Mercado…). */
const loadArea = once(() => import('./compite/areas/SectionScreen').then((m) => m.SectionScreen));

export function ValidaSection() {
  const current = route.value;
  if (current.kind === 'tab' && current.sub === 'compite')
    return <LazyView key="space" load={loadSpace} label="Compite" />;
  if (current.kind === 'tab' && current.sub === 'analisis')
    return <LazyView key="full" load={loadCompite} label="Compite" />;
  if (current.kind === 'tab' && current.sub && isSectionId(current.sub))
    return <LazyView key="area" load={loadArea} label="Compite" />;
  return (
    <div class="section-inner">
      <header class="section-head">
        <h2 class="section-title">Valida tu idea antes de gastar</h2>
        <p class="muted">
          Mira quién compite contigo, prepara una página de prueba y mide si de verdad hay demanda.
        </p>
      </header>
      <ul class="rows">
        <li>
          <SectionLink section="compite" class="row-link">
            <span class="row-icon">
              <Icon name="people" />
            </span>
            <span class="row-text">
              <span class="row-title">Competencia</span>
              <span class="row-desc">Quién hace ya algo parecido, sus precios y tu hueco.</span>
            </span>
            <span class="row-end">
              <Icon name="chevron" size={18} />
            </span>
          </SectionLink>
        </li>
        <ClassicLink
          section="valida"
          icon="valida"
          title="Valida"
          description="Encuesta, entrevistas y la señal de demanda."
        />
        <ClassicLink
          section="genera"
          icon="lanza"
          title="Genera tu página de prueba"
          description="Una landing y una lista de espera para medir interés."
        />
      </ul>
      <ComingSoonNote>
        Competencia ya está aquí. El resto se abre de momento en la versión clásica con tus mismos datos.
      </ComingSoonNote>
    </div>
  );
}
