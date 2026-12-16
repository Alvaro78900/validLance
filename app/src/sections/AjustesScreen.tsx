/**
 * Ajustes: tus datos (exportar, importar, traer de la clásica, borrar), instalar, vibración y registro de errores.
 */
import { useRef, useState } from 'preact/hooks';
import { classicUrl } from '../app/router';
import { formatDateTime, plural } from '../lib/format';
import { canVibrate } from '../lib/platform';
import { readErrorLog, wipeErrorLog } from '../state/errors';
import { installed } from '../state/pwa';
import {
  bringClassicChanges,
  exportMyData,
  importMyData,
  legacyMeta,
  resetMyData,
  settings,
  status,
  updateSettings,
} from '../state/store';
import { showToast } from '../state/toasts';
import { MAX_IMPORT_BYTES } from '../storage/backup';
import type { ErrorEntry } from '../storage/db';
import { copyErrorReport } from '../ui/ErrorScreen';
import { Icon } from '../ui/Icon';
import { InstallButton, canOfferInstall } from '../ui/Install';
import { Sheet } from '../ui/Sheet';

function DataSettings() {
  const fileInput = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const meta = legacyMeta.value;
  const disabled = status.value !== 'ready';

  const onFile = async (event: Event): Promise<void> => {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      showToast('El archivo es demasiado grande (más de 5 MB).', { tone: 'error' });
      return;
    }
    await importMyData(await file.text());
  };

  return (
    <section class="card" aria-labelledby="set-data">
      <h2 id="set-data" class="card-title">
        Tus datos
      </h2>
      <p class="muted">
        Se guardan solo en este dispositivo. Nada sale de aquí salvo que tú exportes un archivo.
        {meta &&
          ` Copia de la versión clásica: ${plural(meta.keyCount, 'dato', 'datos')}, ${formatDateTime(meta.importedAt)}.`}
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
        <button
          type="button"
          class="btn"
          disabled={disabled}
          onClick={() => {
            fileInput.current?.click();
          }}
        >
          <Icon name="upload" /> Importar un archivo
        </button>
        <input
          ref={fileInput}
          class="sr-only"
          type="file"
          accept="application/json,.json"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => void onFile(event)}
        />
        <button type="button" class="btn" disabled={disabled} onClick={() => void bringClassicChanges()}>
          <Icon name="refresh" /> Traer de nuevo de la clásica
        </button>
        <button
          type="button"
          class="btn btn--danger"
          disabled={disabled}
          onClick={() => {
            setConfirmReset(true);
          }}
        >
          <Icon name="trash" /> Borrar datos de esta versión
        </button>
      </div>
      <p class="fine">
        El archivo exportado no lleva tus claves de IA ni tu sesión. Antes de importar o borrar guardo lo que
        había para que puedas deshacerlo.
      </p>
      <Sheet
        open={confirmReset}
        title="¿Borrar los datos de la versión nueva?"
        onClose={() => {
          setConfirmReset(false);
        }}
      >
        <p>
          Se borran tu proyecto y tus ajustes <strong>solo en la versión nueva</strong>. La versión clásica y
          sus copias no se tocan, y podrás deshacerlo justo después.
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
    <div class="section-inner">
      <DataSettings />
      <AppSettings />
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
