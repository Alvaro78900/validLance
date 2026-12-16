/**
 * «Cambia tu modelo de negocio»: las 6 tarjetas de la clásica, con lo que cambia en cada una.
 * Para «Infoproductos» se elige si es infoproducto o creador; para «Otro», cómo lo llamas y a qué se parece.
 */
import { useEffect, useId, useState } from 'preact/hooks';
import type { PickableModel } from '../../domain/idea/businessModel';
import {
  INFO_SUBS,
  MODEL_CHOICES,
  OTHER_BASES,
  modelInfo,
  pickedCard,
  type ActiveModel,
} from '../../domain/project/model';
import { chooseModel } from '../../state/project';
import { Icon, isIconName } from '../../ui/Icon';
import { Sheet } from '../../ui/Sheet';

interface ModelSheetProps {
  readonly open: boolean;
  readonly current: ActiveModel;
  /** El que sugiere tu idea («» si no hay idea o no está claro). */
  readonly suggested: PickableModel | '';
  readonly onClose: () => void;
}

function ModelIcon({ name }: { readonly name: string }) {
  return isIconName(name) ? <Icon name={name} size={22} /> : null;
}

export function ModelSheet({ open, current, suggested, onClose }: ModelSheetProps) {
  const ids = useId();
  const [picked, setPicked] = useState<PickableModel | ''>('');
  const [sub, setSub] = useState('');
  const [custom, setCustom] = useState('');
  const [base, setBase] = useState('auto');
  const [busy, setBusy] = useState(false);

  // Al abrir, se parte del modelo que tienes ahora (y no se pisa lo que vas eligiendo al repintar).
  const currentKey = `${current.key}|${current.id}|${current.sub}|${current.custom}|${current.base}`;
  useEffect(() => {
    if (!open) return;
    const card = pickedCard(current);
    setPicked(card.id);
    setSub(card.sub);
    setCustom(current.id === 'otro' ? current.custom : '');
    setBase(current.id === 'otro' ? current.base : 'auto');
  }, [open, currentKey]);

  const info = picked ? modelInfo(picked === 'info' && sub === 'crea' ? 'crea' : picked) : null;
  const pickedName = picked ? (modelInfo(picked)?.name ?? '') : '';

  const confirm = async (): Promise<void> => {
    if (!picked) return;
    setBusy(true);
    const ok = await chooseModel({ id: picked, sub, custom, base });
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <Sheet open={open} title="Cambia tu modelo de negocio" onClose={onClose}>
      <p class="muted">
        Tus datos no se borran. El lenguaje y las métricas cambian al momento, y el informe de Compite se
        marcará como desactualizado para que lo vuelvas a calcular.
      </p>
      <fieldset class="model-grid">
        <legend class="sr-only">Tipo de negocio</legend>
        {MODEL_CHOICES.map((model) => (
          <label key={model.id} class="model-card">
            <input
              type="radio"
              name={`${ids}-model`}
              value={model.id}
              checked={picked === model.id}
              onChange={() => {
                setPicked(model.id as PickableModel);
                if (model.id !== 'info') setSub('');
              }}
            />
            <span class="model-icon">
              <ModelIcon name={model.icon} />
            </span>
            <span class="model-text">
              <span class="model-name">{model.name}</span>
              <span class="row-desc">{model.description}</span>
              <span class="fine">Ej.: {model.example}</span>
              {suggested === model.id && <span class="badge badge--early">Sugerido por tu idea</span>}
            </span>
            <span class="model-check">
              <Icon name="check" size={18} />
            </span>
          </label>
        ))}
      </fieldset>

      <div class="model-detail" aria-live="polite">
        {picked === 'info' && (
          <fieldset class="model-subs">
            <legend class="field-label">¿Qué se parece más a lo tuyo?</legend>
            {INFO_SUBS.map((option) => (
              <label
                key={option.id || 'info'}
                class="model-sub"
                aria-label={`${option.name}: ${option.hint}`}
              >
                <input
                  type="radio"
                  name={`${ids}-sub`}
                  value={option.id}
                  checked={sub === option.id}
                  onChange={() => {
                    setSub(option.id);
                  }}
                />
                <span>
                  <b>{option.name}</b>
                  <span class="fine"> · {option.hint}</span>
                </span>
              </label>
            ))}
          </fieldset>
        )}
        {picked === 'otro' && (
          <div class="stack">
            <label class="field-label" htmlFor={`${ids}-custom`}>
              Descríbelo con tus palabras <span class="fine">(opcional)</span>
            </label>
            <input
              id={`${ids}-custom`}
              class="text-input"
              maxLength={60}
              autoComplete="off"
              placeholder="Descríbelo con tus palabras"
              value={custom}
              onInput={(event) => {
                setCustom(event.currentTarget.value);
              }}
            />
            <label class="field-label" htmlFor={`${ids}-base`}>
              Se parece más a
            </label>
            <select
              id={`${ids}-base`}
              class="text-input"
              aria-describedby={`${ids}-base-help`}
              value={base}
              onChange={(event) => {
                setBase(event.currentTarget.value);
              }}
            >
              {OTHER_BASES.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}
                </option>
              ))}
            </select>
            <p id={`${ids}-base-help`} class="fine">
              Si no estás seguro, déjalo en detectar: lo deduciremos del texto de tu idea.
            </p>
          </div>
        )}
        {info ? (
          <div class="model-adapts">
            <h3 class="card-title">Con «{info.bar}» ValidLance cambia</h3>
            <p class="fine">Se aplica a todos los módulos, y puedes cambiarlo después.</p>
            <dl class="facts">
              <div>
                <dt>
                  <Icon name="pen" size={16} /> Lenguaje
                </dt>
                <dd>{info.adapts[0]}</dd>
              </div>
              <div>
                <dt>
                  <Icon name="trend" size={16} /> Métricas
                </dt>
                <dd>{info.adapts[1]}</dd>
              </div>
              <div>
                <dt>
                  <Icon name="compare" size={16} /> Análisis
                </dt>
                <dd>{info.adapts[2]}</dd>
              </div>
            </dl>
            {info.note && (
              <p class="model-note">
                <Icon name="alert" size={16} /> {info.note}
              </p>
            )}
          </div>
        ) : (
          <p class="muted">
            Elige la tarjeta que mejor describe tu proyecto. Podrás cambiarla cuando quieras desde aquí.
          </p>
        )}
      </div>

      <div class="sheet-actions">
        <p class="fine" role="status">
          {picked ? `Elegido: ${pickedName}` : 'Elige una tarjeta para continuar'}
        </p>
        <button type="button" class="btn" onClick={onClose}>
          Cancelar
        </button>
        <button
          type="button"
          class="btn btn--primary"
          disabled={!picked || busy}
          onClick={() => void confirm()}
        >
          Continuar con este modelo <Icon name="chevron" size={18} />
        </button>
      </div>
    </Sheet>
  );
}
