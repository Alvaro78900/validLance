import { ClassicLink, ComingSoonNote } from '../ui/ClassicLink';

export function ValidaSection() {
  return (
    <div class="section-inner">
      <header class="section-head">
        <h2 class="section-title">Valida tu idea antes de gastar</h2>
        <p class="muted">
          Mira quién compite contigo, prepara una página de prueba y mide si de verdad hay demanda.
        </p>
      </header>
      <ul class="rows">
        <ClassicLink
          section="compite"
          icon="people"
          title="Competencia"
          description="Quién hace ya algo parecido, sus precios y tu hueco."
        />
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
        Mientras tanto, cada paso se abre en la versión clásica con tus mismos datos.
      </ComingSoonNote>
    </div>
  );
}
