/**
 * Tus datos compartidos con la versión clásica (tu idea, tu modelo y tu perfil, en `lv_panel_v1`).
 *
 * - Se leen en vivo: al abrir, al volver a la pestaña y cuando otra pestaña los cambia.
 * - Antes de escribir se guarda una copia de todos los datos clásicos en la base de datos de la nueva.
 * - Cada cambio trae «Deshacer», y si otra pestaña lo pisa, se avisa.
 */
import { computed, signal } from '@preact/signals';
import {
  overwrittenElsewhere,
  readClassicView,
  readValues,
  undoChange,
  writeValues,
  type ClassicChange,
  type ClassicValues,
  type ClassicView,
  type UndoResult,
  type WritableStorage,
} from '../classic/bridge';
import {
  needsEntry,
  PANEL_KEY,
  SHARED_KEYS,
  isRecord,
  parsePanel,
  type PanelObject,
  type ParsedPanel,
} from '../classic/panel';
import { getLegacyBackup, type Database } from '../storage/db';
import { LEGACY_KEY_PATTERN, collectLegacy, legacyKeyCount, projectFromPanel } from '../storage/legacy';
import { saveBackup } from '../storage/repo';
import { reportError } from './errors';
import { showToast, type ToastAction } from './toasts';

const EMPTY_VIEW: ClassicView = {
  panel: null,
  broken: false,
  astroWelcomed: false,
  agentIdea: false,
  agentIdeaText: '',
};

export const classic = signal<ClassicView>(EMPTY_VIEW);
/** Lo básico de tu proyecto (nombre, frase, modelo…), sacado de los datos compartidos. */
export const project = computed(() => projectFromPanel(classic.value.panel));

let injectedStorage: WritableStorage | null = null;
let database: Database | null = null;
/** Lo último que escribió esta pestaña, para avisar si otra lo pisa. */
let lastOwnChange: ClassicChange | null = null;
/** Cuándo vimos por última vez a la versión clásica guardar algo desde otra pestaña. */
let classicTabSeenAt = 0;
/** Las escrituras van de una en una, para que ninguna se haga sobre datos viejos. */
let queue: Promise<unknown> = Promise.resolve();

function storage(): WritableStorage {
  return injectedStorage ?? window.localStorage;
}

/** Lo llama `initStore` al arrancar (y las pruebas, con un almacenamiento falso). */
export function connectClassic(options: {
  readonly storage?: WritableStorage | undefined;
  readonly db: Database | null;
}): void {
  injectedStorage = options.storage ?? null;
  database = options.db;
  lastOwnChange = null;
  classicTabSeenAt = 0;
  queue = Promise.resolve();
  refreshClassic();
}

export function refreshClassic(): void {
  try {
    classic.value = readClassicView(storage());
  } catch (error) {
    // Sin acceso a localStorage (algunos modos privados): la app sigue, sin datos compartidos.
    classic.value = EMPTY_VIEW;
    reportError(error, 'leer los datos de la versión clásica', { notify: false });
  }
}

/** Nombres de los rivales que puntuaste en «Compite PRO» de la clásica (solo se leen, no se tocan). */
export function oldRivalNames(): readonly string[] {
  try {
    const list: unknown = JSON.parse(storage().getItem('lv_v3_rivals') ?? '[]');
    if (!Array.isArray(list)) return [];
    return list
      .map((r) => (isRecord(r) && typeof r['n'] === 'string' ? r['n'].trim().slice(0, 40) : ''))
      .filter(Boolean);
  } catch {
    return [];
  }
}

function inQueue<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}

/** Lo que se escribe, calculado con lo que hay JUSTO antes de escribir. `null`: no se puede. */
export type ClassicBuild = (current: ParsedPanel) => ClassicValues | null;

/** Para los cambios normales: parten de tu `lv_panel_v1` y pueden tocar alguna clave compartida más. */
export function fromPanel(
  change: (panel: PanelObject) => PanelObject,
  extra: ClassicValues = {},
): ClassicBuild {
  return (current) => (current.ok ? { [PANEL_KEY]: JSON.stringify(change(current.panel)), ...extra } : null);
}

export type CommitResult =
  { readonly ok: true; readonly change: ClassicChange } | { readonly ok: false; readonly message: string };

const BROKEN =
  'Tus datos de la versión clásica están dañados y no puedo escribir encima sin perderlos. No he cambiado nada.';
const NO_BACKUP =
  'Este navegador no deja guardar copias ahora mismo (¿modo privado?). Para no arriesgar tus datos, no he cambiado nada.';

/**
 * Copia de seguridad + escritura. No enseña avisos: devuelve qué pasó para que quien llama decida.
 * Si falla algo inesperado, lanza el error (y no se ha escrito nada a medias).
 */
export function commitClassic(
  build: ClassicBuild,
  options: { readonly small?: boolean } = {},
): Promise<CommitResult> {
  return inQueue(async () => {
    const store = storage();
    const snapshot = collectLegacy(store);
    if (build(parsePanel(snapshot.entries[PANEL_KEY] ?? null)) === null)
      return { ok: false, message: BROKEN };
    if (database !== null) {
      await saveBackup(
        database,
        snapshot,
        'before-write',
        options.small ? { reuseRecentMs: SMALL_CHANGE_MS } : {},
      );
    } else if (legacyKeyCount(snapshot) > 0) return { ok: false, message: NO_BACKUP };
    // Se vuelve a leer justo antes de escribir: si otra pestaña cambió algo mientras se hacía la copia,
    // se construye encima de eso y no se pierde.
    const values = build(parsePanel(store.getItem(PANEL_KEY)));
    if (values === null) return { ok: false, message: BROKEN };
    const change = writeValues(store, values);
    lastOwnChange = change;
    refreshClassic();
    return { ok: true, change };
  });
}

/** Cambios pequeños: vale una copia de hace menos de 10 minutos. */
const SMALL_CHANGE_MS = 10 * 60 * 1000;

const OTHER_TAB_NOTE =
  ' Ojo: tienes la versión clásica abierta en otra pestaña; recárgala para que no pise este cambio.';
const OTHER_TAB_WINDOW_MS = 30 * 60 * 1000;

function withOtherTabNote(message: string): string {
  return classicTabSeenAt > 0 && Date.now() - classicTabSeenAt < OTHER_TAB_WINDOW_MS
    ? message + OTHER_TAB_NOTE
    : message;
}

/** Botón «Deshacer» de un cambio. `also` deshace algo más a la vez (por ejemplo, los ajustes). */
export function undoAction(change: ClassicChange | null, also?: () => Promise<void>): ToastAction {
  return {
    label: 'Deshacer',
    run: () => {
      void (async () => {
        try {
          if (also) await also();
          const result: UndoResult = change ? await undoClassic(change) : 'undone';
          showToast(
            result === 'undone'
              ? 'Deshecho: todo está como antes.'
              : 'No lo he deshecho porque tus datos han cambiado después (quizá en otra pestaña). Puedes recuperar una copia en Ajustes.',
            { tone: result === 'undone' ? 'info' : 'error' },
          );
        } catch (error) {
          reportError(error, 'deshacer');
        }
      })();
    },
  };
}

export function undoClassic(change: ClassicChange): Promise<UndoResult> {
  return inQueue(() => {
    const result = undoChange(storage(), change);
    if (result === 'undone' && lastOwnChange === change) lastOwnChange = null;
    refreshClassic();
    return Promise.resolve(result);
  });
}

/**
 * Escribe un cambio con copia previa y avisa con «Deshacer». Devuelve si se ha guardado.
 * `done` es el aviso para la persona; `where`, para el registro de errores.
 */
export async function writeClassic(
  build: ClassicBuild,
  texts: {
    /** Aviso con «Deshacer»; vacío = sin aviso (como desmarcar un paso en la clásica). */
    readonly done: string;
    readonly where: string;
    /** Cambio pequeño y frecuente (marcar un paso): no hace falta una copia nueva cada vez. */
    readonly small?: boolean;
  },
): Promise<boolean> {
  try {
    const result = await commitClassic(build, { small: texts.small ?? false });
    if (!result.ok) {
      showToast(result.message, { tone: 'error' });
      return false;
    }
    if (texts.done) showToast(withOtherTabNote(texts.done), { action: undoAction(result.change) });
    return true;
  } catch (error) {
    reportError(error, texts.where);
    refreshClassic();
    return false;
  }
}

/**
 * Vuelve a dejar tu idea, tu modelo y tu perfil como estaban en una copia (las claves compartidas).
 * Antes guarda una copia de cómo está ahora, así que también se puede deshacer.
 */
export async function restoreBackup(id: number): Promise<boolean> {
  if (database === null) {
    showToast(NO_BACKUP, { tone: 'error' });
    return false;
  }
  try {
    const backup = await getLegacyBackup(database, id);
    if (backup === undefined) {
      showToast('Esa copia ya no existe.', { tone: 'error' });
      return false;
    }
    const raw = backup.entries[PANEL_KEY];
    if (raw !== undefined && !parsePanel(raw).ok) {
      showToast('Esa copia está dañada y no se puede recuperar. No he cambiado nada.', { tone: 'error' });
      return false;
    }
    const values: ClassicValues = Object.fromEntries(
      SHARED_KEYS.map((key) => [key, backup.entries[key] ?? null]),
    );
    return await writeClassic(() => values, {
      done: 'Listo: tu proyecto está como en esa copia.',
      where: 'recuperar una copia',
    });
  } catch (error) {
    reportError(error, 'recuperar una copia');
    return false;
  }
}

function onStorage(event: StorageEvent): void {
  if (event.storageArea !== null && event.storageArea !== window.localStorage) return;
  if (event.key !== null && !LEGACY_KEY_PATTERN.test(event.key)) return;
  // Si el cambio viene de la versión clásica (no de otra pestaña de la nueva), puede pisar lo nuestro.
  if (!event.url.includes('/nueva/')) classicTabSeenAt = Date.now();
  refreshClassic();
  const own = lastOwnChange;
  if (own !== null && (event.key === null || event.key === PANEL_KEY)) {
    if (overwrittenElsewhere(own, readValues(storage(), Object.keys(own.after)))) {
      lastOwnChange = null;
      showToast(
        'Otra pestaña de ValidLance ha pisado lo que acababas de cambiar aquí. Recárgala y vuelve a hacerlo.',
        { tone: 'error', durationMs: 12_000 },
      );
    }
  }
}

/** Mantiene los datos al día con las demás pestañas. Devuelve cómo pararlo (para las pruebas). */
/** ¿Todavía no hay proyecto? (Entonces se entra por Inicio.) */
export function isFirstTime(): boolean {
  const { panel, astroWelcomed, broken } = classic.value;
  return !broken && needsEntry(panel ?? { ver: 5 }, astroWelcomed);
}

export function startClassicSync(target: Window = window): () => void {
  const onVisible = (): void => {
    if (target.document.visibilityState === 'visible') refreshClassic();
  };
  const onShow = (): void => {
    refreshClassic();
  };
  target.addEventListener('storage', onStorage);
  target.document.addEventListener('visibilitychange', onVisible);
  target.addEventListener('pageshow', onShow);
  return () => {
    target.removeEventListener('storage', onStorage);
    target.document.removeEventListener('visibilitychange', onVisible);
    target.removeEventListener('pageshow', onShow);
  };
}
