/**
 * Instalar la app: en Android y ordenador con el aviso del navegador; en iPhone con instrucciones.
 */
import { useState } from 'preact/hooks';
import { canPromptInstall, installed, ios, promptInstall } from '../state/pwa';
import { settings, updateSettings } from '../state/store';
import { Icon } from './Icon';
import { Sheet } from './Sheet';

export function canOfferInstall(): boolean {
  return !installed.value && (canPromptInstall.value || ios.value);
}

function IosSteps() {
  return (
    <ol class="steps">
      <li>
        Abre esta página en <strong>Safari</strong>.
      </li>
      <li>
        Toca <strong>Compartir</strong>{' '}
        <span class="inline-icon">
          <Icon name="share" size={18} />
        </span>{' '}
        (abajo en iPhone, arriba en iPad).
      </li>
      <li>
        Elige <strong>Añadir a pantalla de inicio</strong>{' '}
        <span class="inline-icon">
          <Icon name="plusSquare" size={18} />
        </span>{' '}
        y toca <strong>Añadir</strong>.
      </li>
    </ol>
  );
}

/** En Inicio, en una línea discreta. El hueco está siempre, para que nada salte si el aviso tarda en llegar. */
export function InstallLink() {
  return (
    <div class="install-link">
      {canOfferInstall() && <InstallButton label="Instalar como app" class="text-link" />}
    </div>
  );
}

interface InstallButtonProps {
  readonly label?: string;
  readonly class?: string;
}

/** Botón de instalar. En iPhone abre una hoja con los pasos. */
export function InstallButton({ label = 'Instalar la app', ...rest }: InstallButtonProps) {
  const [showSteps, setShowSteps] = useState(false);
  return (
    <>
      <button
        type="button"
        class={rest.class ?? 'btn btn--primary'}
        onClick={() => {
          if (canPromptInstall.value) void promptInstall();
          else setShowSteps(true);
        }}
      >
        <Icon name="install" /> {label}
      </button>
      <Sheet
        open={showSteps}
        title="Instalar en iPhone o iPad"
        onClose={() => {
          setShowSteps(false);
        }}
      >
        <IosSteps />
        <p class="muted">Se abrirá a pantalla completa, como cualquier app, y funcionará sin conexión.</p>
      </Sheet>
    </>
  );
}

/** Tarjeta que aparece en Tu proyecto hasta que la cierras o instalas la app. */
export function InstallCard() {
  if (!canOfferInstall() || settings.value.installHintDismissed) return null;
  return (
    <section class="card card--accent" aria-labelledby="install-title">
      <div class="card-row">
        <h2 id="install-title" class="card-title">
          Llévala en tu pantalla de inicio
        </h2>
        <button
          type="button"
          class="icon-btn icon-btn--sm"
          aria-label="No mostrar más"
          onClick={() => void updateSettings({ installHintDismissed: true })}
        >
          <Icon name="close" size={18} />
        </button>
      </div>
      <p class="muted">Se abre al instante, a pantalla completa y también sin conexión.</p>
      <InstallButton />
    </section>
  );
}
