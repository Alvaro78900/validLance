/**
 * La galaxia de Orión: al pulsarlo entras en su espacio. Es educación en inversión, separada del proyecto. Alrededor
 * tiene los mismos apartados que en la versión clásica, donde siguen su contenido y sus protecciones, sin tocar.
 */
import galaxyUrl from '../../assets/movil/galaxia-orion.webp';
import type { Destination } from '../../domain/project/journey';
import { GalaxyStage } from '../../ui/GalaxyStage';
import { GoLink } from '../../ui/GoLink';
import { Icon, type IconName } from '../../ui/Icon';

const ORION: Destination = { classic: 'orion' };
const PLANETS = ['Inversión', 'Trading', 'Mi plan'] as const;

const DOORS: readonly { readonly name: string; readonly text: string; readonly icon: IconName }[] = [
  { name: 'Inversión y Trading', text: 'Explicados con ejemplos y simulaciones.', icon: 'planet' },
  {
    name: 'Mi plan',
    text: 'Escribe tu plan y revisa si está completo. Las cifras las pones tú.',
    icon: 'pen',
  },
];

export function OrionScreen() {
  return (
    <div class="gx gx--orion">
      <GalaxyStage who="orion" title="La galaxia de Orión" still={galaxyUrl} list="Qué enseña Orión">
        {PLANETS.map((name) => (
          <GoLink key={name} to={ORION} iconSize={14}>
            <i aria-hidden="true" />
            <span>{name}</span>
          </GoLink>
        ))}
      </GalaxyStage>
      <div class="orion-panel glass glass--gold">
        <header class="section-head">
          <h3 class="section-title">Aprende cómo funciona la inversión</h3>
          <p class="muted">Orión enseña. No te dice qué comprar, vender o mantener.</p>
        </header>
        <p class="note">
          Invertir tiene riesgo y puedes perder dinero. Orión es solo educativo: no da precios objetivo y
          siempre te muestra el riesgo.
        </p>
        <ul class="menu">
          {DOORS.map((door) => (
            <li key={door.name}>
              <GoLink class="menu-row" to={ORION}>
                <Icon name={door.icon} />
                <span class="row-text">
                  <span class="row-title">{door.name}</span>
                  <span class="row-desc">{door.text}</span>
                </span>
              </GoLink>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
