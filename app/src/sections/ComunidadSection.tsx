/** Comunidad: opiniones de otras personas que emprenden. De momento se abre en la versión clásica. */
import { GoLink } from '../ui/GoLink';

export function ComunidadSection() {
  return (
    <div class="section-inner">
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
  );
}
