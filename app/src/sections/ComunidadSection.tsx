import { ClassicLink, ComingSoonNote } from '../ui/ClassicLink';

export function ComunidadSection() {
  return (
    <div class="section-inner">
      <header class="section-head">
        <h2 class="section-title">Comunidad</h2>
        <p class="muted">
          Comparte tu idea, responde encuestas de otros emprendedores y recibe opiniones sinceras.
        </p>
      </header>
      <ul class="rows">
        <ClassicLink
          section="comunidad"
          icon="people"
          title="Abrir la Comunidad"
          description="Opiniones de otros emprendedores: para recibirlas, primero las das."
        />
      </ul>
      <ComingSoonNote>La Comunidad llega a la versión nueva más adelante.</ComingSoonNote>
    </div>
  );
}
