/** Botón para traer un archivo exportado antes (tu proyecto y tus ajustes). */
import { useRef } from 'preact/hooks';
import { importMyData, status } from '../state/store';
import { showToast } from '../state/toasts';
import { MAX_IMPORT_BYTES } from '../storage/backup';
import { Icon } from './Icon';

export function ImportButton({ onDone }: { readonly onDone?: () => void }) {
  const field = useRef<HTMLInputElement>(null);
  const onFile = async (input: HTMLInputElement): Promise<void> => {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      showToast('El archivo es demasiado grande (más de 5 MB).', { tone: 'error' });
      return;
    }
    if (await importMyData(await file.text())) onDone?.();
  };
  return (
    <>
      <button
        type="button"
        class="btn"
        disabled={status.value !== 'ready'}
        onClick={() => {
          field.current?.click();
        }}
      >
        <Icon name="upload" /> Importar un archivo
      </button>
      <input
        ref={field}
        class="sr-only"
        type="file"
        accept="application/json,.json"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => void onFile(event.currentTarget)}
      />
    </>
  );
}
