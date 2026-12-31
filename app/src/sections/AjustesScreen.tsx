/**
 * Ajustes: tus datos (copias, exportar, importar, borrar), instalar, vibración y registro de errores.
 */
import { useState } from 'preact/hooks';
import { classicUrl } from '../app/router';
import type { Quality, Tier } from '../engine/quality';
import { formatDateTime, plural } from '../lib/format';
import { canVibrate } from '../lib/platform';
import { readErrorLog, wipeErrorLog } from '../state/errors';
import { installed } from '../state/pwa';
import { present, type Format } from '../state/presentacion';
import { exportMyData, legacyMeta, resetMyData, settings, status, updateSettings } from '../state/store';
import { showToast } from '../state/toasts';
import { tier } from '../state/visual';
import type { ErrorEntry } from '../storage/db';
import { copyErrorReport } from '../ui/ErrorScreen';
import { Icon } from '../ui/Icon';
import { ImportButton } from '../ui/ImportButton';
import { InstallButton, canOfferInstall } from '../ui/Install';
import { Sheet } from '../ui/Sheet';
import { useWide } from '../ui/useWide';
import { BackupsCard } from './BackupsCard';

function DataSettings() {
  const [confirmReset, setConfirmReset] = useState(false);
  const meta = legacyMeta.value;
  const disabled = status.value !== 'ready';

  return (
    <section class="card" aria-labelledby="set-data">
      <h2 id="set-data" class="card-title">
        Tus datos
      </h2>
      <p class="muted">
        Se guardan solo en este dispositivo. Nada sale de aquí salvo que tú exportes un archivo.
        {meta &&
          ` Primera copia de la versión clásica: ${plural(meta.keyCount, 'dato', 'datos')}, ${formatDateTime(meta.importedAt)}.`}
      </p>
      <div class="stack">
        <button
          type="button"
          class="btn"
          onClick={() => {
            exportMyData();
          }}
        >
          <Icon name="download" /> Exportar mis datos
        </button>
        <ImportButton />
        <button
          type="button"
          class="btn btn--danger"
          disabled={disabled}
          onClick={() => {
            setConfirmReset(true);
          }}
        >
          <Icon name="trash" /> Borrar ajustes de esta versión
        </button>
      </div>
      <p class="fine">
        El archivo exportado no lleva tus claves de IA ni tu sesión. Al importarlo se recuperan tu proyecto y
        tus ajustes. Antes de importar o borrar guardo lo que había para que puedas deshacerlo.
      </p>
      <Sheet
        open={confirmReset}
        title="¿Borrar los ajustes de la versión nueva?"
        onClose={() => {
          setConfirmReset(false);
        }}
      >
        <p>
          Se borran tus ajustes <strong>solo en la versión nueva</strong>. Tu idea, tu modelo y tu perfil se
          comparten con la versión clásica y no se borran aquí. Las copias tampoco, y podrás deshacerlo justo
          después.
        </p>
        <div class="stack">
          <button
            type="button"
            class="btn btn--danger"
            onClick={() => {
              setConfirmReset(false);
              void resetMyData();
            }}
          >
            Sí, borrar
          </button>
          <button
            type="button"
            class="btn"
            onClick={() => {
              setConfirmReset(false);
            }}
          >
            Cancelar
          </button>
        </div>
      </Sheet>
    </section>
  );
}

function AppSettings() {
  const vibrates = canVibrate(navigator);
  return (
    <section class="card" aria-labelledby="set-app">
      <h2 id="set-app" class="card-title">
        La app
      </h2>
      {installed.value ? (
        <p class="muted">Ya la tienes instalada en este dispositivo.</p>
      ) : canOfferInstall() ? (
        <InstallButton />
      ) : (
        <p class="muted">
          Para instalarla, abre el menú del navegador y busca «Instalar» o «Añadir a pantalla de inicio».
        </p>
      )}
      <div class="switch">
        <span class="switch-text">
          <label class="row-title" htmlFor="set-haptics">
            Vibración al tocar
          </label>
          <span class="row-desc" id="set-haptics-desc">
            {vibrates ? 'Una vibración muy corta al pulsar.' : 'Este dispositivo no la permite.'}
          </span>
        </span>
        <input
          id="set-haptics"
          aria-describedby="set-haptics-desc"
          type="checkbox"
          role="switch"
          checked={settings.value.hapticsEnabled}
          disabled={!vibrates}
          onChange={(event) => void updateSettings({ hapticsEnabled: event.currentTarget.checked })}
        />
      </div>
    </section>
  );
}

const QUALITY: readonly { readonly id: Quality; readonly label: string }[] = [
  { id: 'auto', label: 'Automática' },
  { id: 'ligera', label: 'Ligera' },
  { id: 'completa', label: 'Completa' },
];

const TIER_NOW: Readonly<Record<Tier, string>> = {
  ligero: 'imágenes fijas, lo que menos batería gasta',
  movil: 'la versión para móvil, nítida y fluida',
  completo: 'todo en directo y en 3D',
};

function MotionSettings() {
  const { quality, showFps } = settings.value;
  return (
    <section class="card" aria-labelledby="set-motion">
      <h2 id="set-motion" class="card-title">
        Calidad visual
      </h2>
      <p class="muted" id="set-motion-desc">
        Ahora ves {TIER_NOW[tier.value]}.
        {quality === 'auto' && ' Lo elijo según tu dispositivo, y bajo solo si va lento.'}
      </p>
      <div class="choice-row" role="group" aria-labelledby="set-motion">
        {QUALITY.map((q) => (
          <button
            key={q.id}
            type="button"
            class="chip"
            aria-pressed={quality === q.id}
            onClick={() => void updateSettings({ quality: q.id })}
          >
            {q.label}
          </button>
        ))}
      </div>
      <div class="switch">
        <span class="switch-text">
          <label class="row-title" htmlFor="set-fps">
            Ver la fluidez
          </label>
          <span class="row-desc" id="set-fps-desc">
            Enseña los fotogramas por segundo. 60 es lo ideal.
          </span>
        </span>
        <input
          id="set-fps"
          aria-describedby="set-fps-desc"
          type="checkbox"
          role="switch"
          checked={showFps}
          onChange={(event) => void updateSettings({ showFps: event.currentTarget.checked })}
        />
      </div>
      <a class="text-link" href="#/inicio">
        Ver la pantalla de Inicio
      </a>
    </section>
  );
}

const SHOWS: readonly { readonly format: Format; readonly label: string }[] = [
  { format: 'horizontal', label: 'En horizontal (16:9)' },
  { format: 'vertical', label: 'En vertical (9:16)' },
];

/** Solo en ordenador: es para grabar la pantalla. */
function PresentationSettings() {
  if (!useWide() || !window.matchMedia('(any-pointer: fine)').matches) return null;
  return (
    <section class="card" aria-labelledby="set-show">
      <h2 id="set-show" class="card-title">
        Modo presentación
      </h2>
      <p class="muted">
        Un recorrido por la app a pantalla completa y con la máxima calidad, para grabarla. Enseña un proyecto
        de ejemplo, siempre con su etiqueta. Tus datos no salen.
      </p>
      <div class="stack">
        {SHOWS.map(({ format, label }) => (
          <button
            key={format}
            type="button"
            class="btn"
            onClick={(event) => {
              present(format, event.currentTarget);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <p class="fine">Se sale con Esc. Grábalo con el grabador de pantalla de tu ordenador.</p>
    </section>
  );
}

function ErrorLogSettings() {
  const [entries, setEntries] = useState<ErrorEntry[] | null>(null);
  return (
    <section class="card" aria-labelledby="set-errors">
      <h2 id="set-errors" class="card-title">
        Registro de errores
      </h2>
      <p class="muted">Se guarda solo aquí, sin datos de tu proyecto. Sirve para contarnos qué ha fallado.</p>
      <div class="stack">
        <button type="button" class="btn" onClick={() => void readErrorLog().then(setEntries)}>
          Ver registro
        </button>
        <button type="button" class="btn" onClick={() => void copyErrorReport()}>
          <Icon name="copy" /> Copiar informe
        </button>
        <button
          type="button"
          class="btn btn--ghost"
          onClick={() =>
            void wipeErrorLog().then(() => {
              setEntries([]);
              showToast('Registro de errores vacío.');
            })
          }
        >
          Vaciar registro
        </button>
      </div>
      {entries !== null &&
        (entries.length === 0 ? (
          <p class="fine">No hay errores apuntados.</p>
        ) : (
          <ol class="error-list">
            {entries
              .slice(-10)
              .reverse()
              .map((e, i) => (
                <li key={`${e.at}-${String(i)}`}>
                  <span class="fine">
                    {formatDateTime(e.at)} · {e.where}
                  </span>
                  <span>{e.message}</span>
                </li>
              ))}
          </ol>
        ))}
    </section>
  );
}

export function AjustesScreen() {
  return (
    <div class="section-inner settings">
      <DataSettings />
      <BackupsCard />
      <AppSettings />
      <MotionSettings />
      <PresentationSettings />
      <ErrorLogSettings />
      <section class="card" aria-labelledby="set-about">
        <h2 id="set-about" class="card-title">
          Versión
        </h2>
        <p class="muted">ValidLance {__APP_VERSION__} · versión nueva en construcción.</p>
        <a class="text-link" href={classicUrl()}>
          Abrir la versión clásica <Icon name="external" size={16} />
        </a>
      </section>
    </div>
  );
}
