/**
 * Inicio, la primera pantalla: la V, la frase y dos botones. En el ordenador la V la dibuja el motor; en el
 * móvil es un vídeo corto. Aquí está lo que se lee y se toca, disponible desde el primer momento.
 */
import { useState } from 'preact/hooks';
import { navigate } from '../app/navigation';
import { classicUrl } from '../app/router';
import { isFirstTime } from '../state/classic';
import { tapFeedback } from '../state/haptics';
import { usesFilm } from '../state/visual';
import { Film } from '../ui/Film';
import { Icon } from '../ui/Icon';
import { ImportButton } from '../ui/ImportButton';
import { InstallLink } from '../ui/Install';
import { Sheet } from '../ui/Sheet';
import { Sky } from '../ui/Sky';

const PHRASE = 'Valida tu idea antes de gastar';

/** Los signos que pasan por el hueco de cada letra antes de que quede fijada. */
const SIGNS = '01/+7=03';

/**
 * La frase se escribe sola, en orden y como en una pantalla de datos: un cursor recorre la línea, en cada hueco
 * pasan dos signos y queda la letra. Un lector de pantalla la lee entera, de una vez.
 */
function Phrase() {
  let n = 0;
  return (
    <h1 class="inicio-phrase">
      <span class="sr-only">{PHRASE}</span>
      <span aria-hidden="true">
        {PHRASE.split(' ').map((word, w) => (
          <>
            {w > 0 && ' '}
            <span class="inicio-word">
              {Array.from(word, (letter) => {
                const turn = n++;
                return (
                  <span
                    class="inicio-letter"
                    data-a={SIGNS[turn % SIGNS.length]}
                    data-b={SIGNS[(turn * 3 + 2) % SIGNS.length]}
                    style={{ '--n': String(turn) }}
                  >
                    <span>{letter}</span>
                  </span>
                );
              })}
            </span>
          </>
        ))}
      </span>
    </h1>
  );
}

export function InicioScreen() {
  const [asking, setAsking] = useState(false);
  const [skipped, setSkipped] = useState(false);
  const film = usesFilm();
  const enter = (): void => {
    navigate({ kind: 'tab', tab: 'proyecto' });
  };
  return (
    <main
      class={`inicio${skipped ? ' is-skipped' : ''}${film ? ' is-film' : ''}`}
      onPointerUp={() => {
        setSkipped(true);
      }}
    >
      {film && (
        <div class="inicio-art">
          <Sky />
          <Film name="v" />
        </div>
      )}
      <div class="inicio-body">
        <Phrase />
        <div class="inicio-actions">
          <button
            type="button"
            class="btn btn--primary btn--wide"
            onClick={() => {
              tapFeedback();
              if (isFirstTime()) navigate({ kind: 'perfil', step: 'experiencia' });
              else navigate({ kind: 'tab', tab: 'tu', sub: 'editar' });
            }}
          >
            Empezar
          </button>
          <button
            type="button"
            class="btn btn--ghost btn--wide"
            onClick={() => {
              tapFeedback();
              if (isFirstTime()) setAsking(true);
              else enter();
            }}
          >
            Continuar mi proyecto
          </button>
          {film && <InstallLink />}
        </div>
      </div>
      <Sheet
        open={asking}
        title="Continuar mi proyecto"
        onClose={() => {
          setAsking(false);
        }}
      >
        <p>
          En este dispositivo no hay ningún proyecto guardado. Si lo tienes en otro, expórtalo allí (Tú →
          Ajustes → Exportar mis datos) y trae aquí el archivo.
        </p>
        <div class="stack">
          <ImportButton onDone={enter} />
          <a class="btn btn--ghost" href={classicUrl()}>
            Abrir la versión clásica <Icon name="external" size={14} />
          </a>
        </div>
      </Sheet>
    </main>
  );
}
