/** Por qué has elegido tu precio o tu público: con un toque o con tus palabras. */
import type { PanelObject } from '../../../classic/panel';
import { REASONS, whyOf, type Decision } from '../../../domain/compite/decide';
import { saveWhy } from '../../../state/compite';
import { Field } from '../Field';

export function Why({
  panel,
  decision,
}: {
  readonly panel: PanelObject | null;
  readonly decision: Decision;
}) {
  const why = whyOf(panel, decision);
  return (
    <>
      <div class="ex-chips" role="group" aria-label="Razones para elegir">
        {REASONS[decision].map((reason) => (
          <button
            key={reason}
            type="button"
            class="ex-idea"
            aria-pressed={why === reason}
            onClick={() => void saveWhy(decision, reason)}
          >
            {reason}
          </button>
        ))}
      </div>
      <Field label="¿Por qué?" value={why} multiline onSave={(v) => void saveWhy(decision, v)} />
    </>
  );
}
