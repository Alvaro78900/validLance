/** Tu perfil dibujado como constelación (solo en el ordenador): una estrella por cada cosa que Astro sabe de ti. */
import { hasIdea } from '../../classic/panel';
import { effectivePanel } from '../../classic/state';
import { activeModel } from '../../domain/project/model';
import { readProfile } from '../../domain/route/profile';
import type { StarState } from '../../engine/profile';
import { classic } from '../../state/classic';
import { Stars } from '../perfil/Stars';
import './tu.css';

/** En el mismo orden que las preguntas: experiencia, negocio, idea, tiempo, presupuesto y objetivo. */
function known(): readonly boolean[] {
  const { panel } = classic.value;
  const me = readProfile(panel);
  return [
    me.res.includes('nov') || me.res.includes('exp'),
    activeModel(panel).id !== '',
    hasIdea(effectivePanel(panel)),
    me.hours > 0,
    me.cap !== '',
    me.goal !== '' || me.goalTxt !== '',
  ];
}

export function ProfileSky() {
  const stars = known();
  const lit = stars.filter(Boolean).length;
  return (
    <aside class="me-sky" aria-label="Tu perfil en el cielo">
      <Stars
        place="cielo"
        data={{ stars: stars.map((on): StarState => (on ? 'encendida' : 'pendiente')), current: -1 }}
      />
      <p class="me-line">
        <b>
          {lit} de {stars.length}
        </b>{' '}
        cosas de ti que Astro ya conoce
      </p>
    </aside>
  );
}
