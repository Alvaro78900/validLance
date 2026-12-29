/** Comunidad: opiniones de otras personas que emprenden. De momento se abre en la versión clásica. */
import worldUrl from '../assets/movil/comunidad.webp';
import { usesFilm } from '../state/visual';
import { GoLink } from '../ui/GoLink';

export function ComunidadSection() {
  return (
    <div class="section-inner people-tab">
      {usesFilm() && (
        <div class="people-sky" aria-hidden="true">
          <img src={worldUrl} width="1170" height="780" alt="" />
        </div>
      )}
      <div class="people-panel glass">
        <header class="section-head">
          <h2 class="section-title">Pide opinión y da la tuya</h2>
          <p class="muted">
            Publica tu idea para que otras personas que emprenden te digan qué les parece. Para recibir
            opiniones, primero las das. Hace falta una cuenta, y es gratis.
          </p>
        </header>
        <GoLink class="btn btn--primary btn--wide" to={{ classic: 'comunidad' }}>
          Abrir la Comunidad
        </GoLink>
      </div>
    </div>
  );
}
