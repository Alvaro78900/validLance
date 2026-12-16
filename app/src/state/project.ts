/**
 * Acciones sobre tu proyecto: entrar con tu idea (o sin ella) y cambiar el modelo de negocio.
 * Escriben en los datos compartidos con la clásica, con copia previa y «Deshacer» (ver `./classic`).
 */
import { withEntryIdea, withModel, type ModelChoice } from '../classic/panel';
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
