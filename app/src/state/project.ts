/**
 * Acciones sobre tu proyecto: entrar con tu idea (o sin ella), cambiar el modelo de negocio, tu perfil
 * para Astro y los pasos de tu ruta.
 * Escriben en los datos compartidos con la clásica, con copia previa y «Deshacer» (ver `./classic`).
 */
import { PANEL_KEY, withEntryIdea, withModel, type ModelChoice } from '../classic/panel';
import {
  routeInfo,
  shorten,
  withProfile,
  withRouteStep,
  withoutProfile,
  type ProfilePatch,
} from '../domain/route/profile';
import type { Profile } from '../domain/route/route';
import { activeModel, modelBarLabel } from '../domain/project/model';
import { entryExtras, entryPanel, planEntry } from '../domain/project/entry';
import { readIdea } from '../domain/idea/readIdea';
import { classic, fromPanel, writeClassic } from './classic';

export async function enterIdea(idea: string, now: Date = new Date()): Promise<boolean> {
  const plan = planEntry(idea);
  return writeClassic(
    fromPanel((panel) => entryPanel(panel, plan, now.getTime()), entryExtras(plan, now)),
    {
      done: plan.idea ? 'He guardado tu idea.' : 'Listo. Cuando quieras, cuéntame tu idea.',
      where: 'guardar tu idea',
    },
  );
}

/** Si entraste sin idea: guarda tu idea (su frase y su nombre) sin tocar el modelo. */
export async function saveIdea(idea: string): Promise<boolean> {
  const name = readIdea(idea).name.v;
  return writeClassic(
    fromPanel((panel) => withEntryIdea(panel, { idea, name })),
    {
      done: 'He guardado tu idea.',
      where: 'guardar tu idea',
    },
  );
}

/** Igual que «Continuar con este modelo» de la clásica, que avisa con el modelo activo. */
export async function chooseModel(choice: ModelChoice, now: Date = new Date()): Promise<boolean> {
  const label = modelBarLabel(activeModel(withModel({}, choice, now.getTime())));
  return writeClassic(
    fromPanel((panel) => withModel(panel, choice, now.getTime())),
    { done: `Modelo activo: ${label}.`, where: 'cambiar el modelo' },
  );
}

/** El modelo activo ahora mismo (para pintar). */
export function currentModel() {
  return activeModel(classic.value.panel);
}

// ——— Perfil de Astro y hoja de ruta ———

/** El borrador del perfil mientras contestas (lo que se guarda al terminar). */
export type ProfileDraft = Pick<
  Profile,
  'name' | 'occ' | 'res' | 'goal' | 'goalTxt' | 'hours' | 'when' | 'cap'
>;

const draftPatch = (draft: ProfileDraft): ProfilePatch => ({ ...draft });

/**
 * «Preparar mi ruta» (la primera vez) o «Guardar cambios» (al editar). Igual que la clásica: queda hecho,
 * se prepara la ruta y, al editar, avisa «Perfil guardado».
 */
export async function saveProfile(
  draft: ProfileDraft,
  mode: 'first' | 'edit',
  now: Date = new Date(),
): Promise<boolean> {
  const agentIdea = classic.value.agentIdea;
  return writeClassic(
    fromPanel((panel) =>
      withProfile(panel, draftPatch(draft), { now: now.getTime(), finish: true, agentIdea }),
    ),
    {
      done: mode === 'edit' ? 'Perfil guardado.' : 'Tu ruta está lista. Empieza por lo de esta semana.',
      where: 'guardar tu perfil',
    },
  );
}

/** «Saltar por ahora»: guarda lo que hayas contestado y no vuelve a preguntar. */
export async function skipProfile(draft: ProfileDraft, now: Date = new Date()): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => withProfile(panel, { ...draftPatch(draft), skip: true }, { now: now.getTime() })),
    { done: 'Vale. Cuando quieras, prepara tu ruta desde Tu proyecto.', where: 'saltar el perfil' },
  );
}

/** «Borrar mi perfil de este navegador»: el perfil y la ruta, desde cero. */
export async function clearProfile(): Promise<boolean> {
  return writeClassic(
    fromPanel((panel) => withoutProfile(panel)),
    { done: 'Perfil borrado.', where: 'borrar tu perfil' },
  );
}

/** Marca o desmarca un paso de tu ruta. Al marcarlo avisa con el siguiente paso, como la clásica. */
export async function toggleRouteStep(id: string, done: boolean, now: Date = new Date()): Promise<boolean> {
  const agentIdea = classic.value.agentIdea;
  let message = '';
  if (done) {
    const after = withRouteStep(classic.value.panel ?? {}, id, true, { now: now.getTime(), agentIdea });
    const info = after ? routeInfo(after, agentIdea) : null;
    const next = info?.next[0];
    message = info?.finished
      ? 'Ruta completa. Ahora decide con tus datos'
      : `Paso hecho${next ? `. Siguiente: ${shorten(next.t, 44)}` : ''}`;
  }
  return writeClassic(
    (current) => {
      if (!current.ok) return null;
      // Si el paso ya no está en tu ruta (cambiaste el perfil en otra pestaña), no se cambia nada.
      const next = withRouteStep(current.panel, id, done, { now: now.getTime(), agentIdea }) ?? current.panel;
      return { [PANEL_KEY]: JSON.stringify(next) };
    },
    {
      done: message,
      where: done ? 'marcar un paso de tu ruta' : 'desmarcar un paso de tu ruta',
      small: true,
    },
  );
}
