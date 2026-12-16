/**
 * Copias de seguridad: la versión nueva guarda una antes de cambiar tus datos compartidos.
 * Desde aquí puedes volver a dejar tu proyecto como estaba en cualquiera de ellas.
 */
import { useState } from 'preact/hooks';
import { formatDateTime } from '../lib/format';
import { restoreBackup } from '../state/classic';
import { listBackups, status } from '../state/store';
import type { BackupReason, StoredBackup } from '../storage/db';
import { projectFromLegacy } from '../storage/legacy';
import { Icon } from '../ui/Icon';
import { Sheet } from '../ui/Sheet';

const REASONS: Readonly<Record<BackupReason, string>> = {
  'first-import': 'La primera vez que abriste la versión nueva',
  'before-write': 'Justo antes de un cambio hecho en la versión nueva',
  'imported-file': 'Lo que traía un archivo que importaste',
};

export function reasonLabel(reason: string): string {
  return (REASONS as Readonly<Record<string, string>>)[reason] ?? 'Copia de tus datos';
}

export function BackupsCard() {
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<StoredBackup[] | null>(null);
  const [busy, setBusy] = useState(false);

  const show = (): void => {
    setOpen(true);
    setList(null);
    void listBackups().then(setList);
  };

  const restore = async (id: number): Promise<void> => {
    setBusy(true);
    const ok = await restoreBackup(id);
    setBusy(false);
    if (ok) setOpen(false);
  };

  return (
    <section class="card" aria-labelledby="set-backups">
      <h2 id="set-backups" class="card-title">
        Copias de seguridad
      </h2>
      <p class="muted">
        Antes de cambiar tu idea, tu modelo o tu perfil, guardo una copia de todos tus datos de la versión
        clásica. Se guardan la de la primera vez y las 10 últimas.
      </p>
      <button type="button" class="btn" disabled={status.value !== 'ready'} onClick={show}>
        <Icon name="refresh" /> Ver y recuperar copias
      </button>
      <Sheet
        open={open}
        title="Copias de seguridad"
        onClose={() => {
          setOpen(false);
        }}
      >
        <p class="muted">
          «Recuperar» deja tu idea, tu modelo y tu perfil como estaban ese día, también en la versión clásica.
          Antes guardo una copia de cómo está ahora, así que puedes deshacerlo.
        </p>
        {list === null ? (
          <p class="fine">Buscando copias…</p>
        ) : list.length === 0 ? (
          <p class="fine">Aún no hay copias.</p>
        ) : (
          <ol class="backup-list">
            {list.map((backup) => {
              const name = projectFromLegacy(backup)?.name;
              return (
                <li key={backup.id}>
                  <span class="backup-text">
                    <strong>{formatDateTime(backup.takenAt)}</strong>
                    <span class="fine">{reasonLabel(backup.reason)}</span>
                    <span class="fine">{name ? `Idea: ${name}` : 'Sin idea guardada'}</span>
                  </span>
                  <button
                    type="button"
                    class="btn btn--small"
                    disabled={busy}
                    onClick={() => void restore(backup.id)}
                  >
                    Recuperar
                  </button>
                </li>
              );
            })}
          </ol>
        )}
      </Sheet>
    </section>
  );
}
