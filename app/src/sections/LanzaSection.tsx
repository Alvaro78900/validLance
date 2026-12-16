import { ClassicLink, ComingSoonNote } from '../ui/ClassicLink';

export function LanzaSection() {
  return (
    <div class="section-inner">
      <header class="section-head">
        <h2 class="section-title">Decide y lanza</h2>
        <p class="muted">
          Con lo que has medido, decide si seguir, cambiar o parar, y prepara tu lanzamiento.
        </p>
      </header>
      <ul class="rows">
        <ClassicLink
          section="lanza"
          icon="lanza"
          title="Lanza"
          description="Decisión de seguir o no, plan de lanzamiento y primeros clientes."
        />
      </ul>
      <ComingSoonNote>Por ahora se abre en la versión clásica con tus mismos datos.</ComingSoonNote>
    </div>
  );
}
