/**
 * Orión: educación en inversión, separado del proyecto. Su contenido y sus protecciones siguen en la
 * versión clásica, sin tocar; desde aquí se abre.
 */
import { useRef } from 'preact/hooks';
import planetUrl from '../../assets/movil/orion.webp';
import type { Destination } from '../../domain/project/journey';
import { usesFilm } from '../../state/visual';
import { GoLink } from '../../ui/GoLink';
import { Icon, type IconName } from '../../ui/Icon';
import { Portrait } from '../../ui/Portrait';
import { useStageArea } from '../../ui/useStageArea';
import { useWide } from '../../ui/useWide';

const ORION: Destination = { classic: 'orion' };

const DOORS: readonly { readonly name: string; readonly text: string; readonly icon: IconName }[] = [
  {
    name: 'Su galaxia',
    text: 'Inversión y Trading, explicados con ejemplos y simulaciones.',
    icon: 'planet',
  },
  {
    name: 'Mi plan',
    text: 'Escribe tu plan y revisa si está completo. Las cifras las pones tú.',
    icon: 'pen',
  },
];

export function OrionScreen() {
  const sky = useRef<HTMLDivElement>(null);
  const wide = useWide();
  useStageArea(sky);
  return (
    <div class="section-inner orion-tab">
      <div ref={sky} class="orion-sky" aria-hidden="true">
        {wide && usesFilm() && <img class="orion-planet" src={planetUrl} alt="" />}
        <Portrait who="orion" />
      </div>
      <div class="orion-panel glass glass--gold">
        <header class="section-head">
          <h2 class="section-title">Aprende cómo funciona la inversión</h2>
          <p class="muted">Orión enseña. No te dice qué comprar, vender o mantener.</p>
        </header>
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
        <p class="note">
          Invertir tiene riesgo y puedes perder dinero. Orión es solo educativo: no da precios objetivo y
          siempre te muestra el riesgo.
        </p>
      </div>
    </div>
  );
}
