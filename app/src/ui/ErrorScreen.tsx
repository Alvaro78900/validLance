/**
 * Pantalla amable cuando algo falla: nunca una pantalla en blanco.
 * Tus datos no se tocan; puedes reintentar, copiar el informe o seguir en la versión clásica.
 */
import { classicUrl } from '../app/router';
import { copyText } from '../lib/download';
import { readErrorLog } from '../state/errors';
import { showToast } from '../state/toasts';
import { formatErrorReport } from '../storage/errorLog';
import { Icon } from './Icon';

export async function copyErrorReport(): Promise<void> {
  const report = formatErrorReport(await readErrorLog(), __APP_VERSION__, navigator.userAgent);
  const ok = await copyText(report);
  showToast(
    ok ? 'Informe copiado. Pégalo donde quieras enviarlo.' : 'No he podido copiarlo en este navegador.',
    {
      tone: ok ? 'info' : 'error',
    },
  );
}

export function ErrorScreen({ onRetry }: { readonly onRetry: () => void }) {
  return (
    <div class="error-screen" role="alert">
      <span class="error-icon">
        <Icon name="alert" size={30} />
      </span>
      <h2>Algo ha fallado en esta pantalla</h2>
      <p>Tus datos están a salvo: no se ha borrado nada. Puedes volver a intentarlo.</p>
      <div class="stack">
        <button type="button" class="btn btn--primary" onClick={onRetry}>
          <Icon name="refresh" /> Reintentar
        </button>
        <button type="button" class="btn" onClick={() => void copyErrorReport()}>
          <Icon name="copy" /> Copiar informe del error
        </button>
        <a class="btn btn--ghost" href={classicUrl()}>
          <Icon name="external" /> Seguir en la versión clásica
        </a>
      </div>
    </div>
  );
}
