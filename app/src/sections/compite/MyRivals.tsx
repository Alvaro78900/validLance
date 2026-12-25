/**
 * «Mis competidores»: una ficha por competidor que rellenas tú. Nada viene puesto: los nombres
 * conocidos de tu nicho solo se ofrecen para no teclearlos.
 */
import { useState } from 'preact/hooks';
import type { NicheEntry } from '../../data/market.types';
import { cleanPrice } from '../../domain/compite/decisions';
import { MAX_SHEET, webLink, type MyRival, type MyRivalChange } from '../../domain/compite/myRivals';
import { Icon } from '../../ui/Icon';
import { ExternalLink } from './common';
import { Field } from './Field';

interface Props {
  readonly rivals: readonly MyRival[];
  readonly edge: string;
  readonly niche: NicheEntry | null;
  readonly onAdd: (name: string) => Promise<boolean>;
  readonly onChange: (id: string, change: MyRivalChange) => void;
  readonly onRemove: (rival: MyRival) => void;
  readonly onEdge: (value: string) => void;
}

export function MyRivals({ rivals, edge, niche, onAdd, onChange, onRemove, onEdge }: Props) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const add = (value: string) => {
    if (!value.trim()) {
      setError('Escribe el nombre del competidor');
      return;
    }
    setError('');
    void onAdd(value).then((ok) => {
      if (ok) setName('');
    });
  };
  const taken = new Set(rivals.map((r) => r.name.toLowerCase()));
  const known = (niche?.c ?? []).filter((c) => !taken.has(c.n.toLowerCase()));
  const full = rivals.length >= MAX_SHEET;
  return (
    <div class="cp-area cp-mr">
      {full ? (
        <p class="fine">Tienes {MAX_SHEET} fichas (el máximo): quita una para añadir otra.</p>
      ) : (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            add(name);
          }}
        >
          <label class="cp-mr-f">
            <span>Nombre del competidor</span>
            <span class="cp-pr-row">
              <input
                class="text-input"
                type="text"
                maxLength={40}
                autoComplete="off"
                value={name}
                onInput={(e) => {
                  setName(e.currentTarget.value);
                }}
              />
              <button type="submit" class="btn btn--small btn--primary">
                <Icon name="plus" size={16} /> Añadir
              </button>
            </span>
          </label>
          <p class="form-error" role="alert">
            {error}
          </p>
          {known.length > 0 && (
            <details class="cp-au-more">
              <summary>Ver nombres conocidos de tu nicho</summary>
              <div class="cp-chips">
                {known.map((c) => (
                  <button
                    key={c.n}
                    type="button"
                    class="chip"
                    onClick={() => {
                      add(c.n);
                    }}
                  >
                    <Icon name="plus" size={14} /> {c.n}
                  </button>
                ))}
              </div>
            </details>
          )}
        </form>
      )}

      {rivals.length > 0 && (
        <ul class="cp-mr-list" aria-label="Mis competidores">
          {rivals.map((r) => {
            const link = webLink(r.web);
            return (
              <li key={r.id} class="cp-mr-card">
                <div class="cp-au-h">
                  <div class="cp-mr-name">
                    <span class="cp-mr-av" aria-hidden="true">
                      {r.name.slice(0, 1).toUpperCase()}
                    </span>
                    <h4>{r.name}</h4>
                  </div>
                  <button
                    type="button"
                    class="cp-tp-x"
                    aria-label={`Quitar ${r.name}`}
                    onClick={() => {
                      onRemove(r);
                    }}
                  >
                    <Icon name="trash" size={16} />
                  </button>
                </div>
                <Field
                  label="Lo que cobra (€, por lo mismo que vendes tú)"
                  decimal
                  value={r.price === null ? '' : String(r.price).replace('.', ',')}
                  onSave={(v) => {
                    onChange(r.id, { price: cleanPrice(v) });
                  }}
                />
                <Field
                  label="Qué hace bien"
                  multiline
                  value={r.good}
                  onSave={(good) => {
                    onChange(r.id, { good });
                  }}
                />
                <Field
                  label="Dónde flojea"
                  multiline
                  value={r.bad}
                  onSave={(bad) => {
                    onChange(r.id, { bad });
                  }}
                />
                <Field
                  label="Web (opcional)"
                  value={r.web}
                  onSave={(web) => {
                    onChange(r.id, { web });
                  }}
                />
                {link && <ExternalLink href={link}>Abrir su web</ExternalLink>}
              </li>
            );
          })}
        </ul>
      )}

      {rivals.length > 0 && (
        <Field label="En qué voy a ser mejor yo" multiline value={edge} onSave={onEdge} />
      )}
    </div>
  );
}
