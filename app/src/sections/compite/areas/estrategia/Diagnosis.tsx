/** El DAFO en una cuadrícula de 4 cajas. Al tocar una, se abren sus puntos y qué hacer con cada uno. */
import { useState } from 'preact/hooks';
import type { PanelObject } from '../../../../classic/panel';
import {
  MAX_OWN,
  MAX_PLAYS,
  QUADRANTS,
  dafo,
  quadrantOf,
  strategyData,
  type Item,
  type Quadrant,
} from '../../../../domain/compite/estrategia';
import { addOwnPoint, addPlay, removePlay, removePoint, showHiddenPoints } from '../../../../state/compite';
import { Icon } from '../../../../ui/Icon';
import { Sheet } from '../../../../ui/Sheet';
import { Head } from './Head';

const PREVIEW = 3;

const EMPTY: Readonly<Record<Quadrant, string>> = {
  f: 'Saldrá de lo que incluyes, tu margen y tus notas en Precio.',
  d: 'Saldrá de lo que te falta frente a ellos y de tus costes.',
  o: 'Saldrá de sus quejas (Público) y de los grupos que nadie atiende.',
  a: 'Saldrá de rivales gratis, baratos, grandes o muy valorados.',
};

function Points({ panel, q }: { readonly panel: PanelObject | null; readonly q: Quadrant }) {
  const [own, setOwn] = useState('');
  const { plays, hidden } = strategyData(panel);
  const quadrant = quadrantOf(q);
  const items = dafo(panel).filter((i) => i.q === q);
  const full = plays.length >= MAX_PLAYS;
  const playOf = (item: Item) => plays.find((p) => p.key === item.key);
  return (
    <div class="es-sheet">
      {!items.length && <p class="muted">{EMPTY[q]}</p>}
      <ul class="es-points">
        {items.map((item) => {
          const chosen = playOf(item);
          return (
            <li key={item.id} class="es-point">
              <p class="es-fact">{item.text}</p>
              <p class="es-origin">{item.origin}</p>
              <p class="es-move">
                <b>{quadrant.verb}</b> {item.move}
              </p>
              <div class="es-row">
                <button
                  type="button"
                  class={chosen ? 'btn btn--small' : 'btn btn--small btn--primary'}
                  aria-pressed={Boolean(chosen)}
                  disabled={!chosen && full}
                  onClick={() => {
                    if (chosen) void removePlay(chosen.id);
                    else void addPlay({ text: item.move, key: item.key, q });
                  }}
                >
                  <Icon name={chosen ? 'check' : 'plus'} size={16} />{' '}
                  {chosen ? 'En tu plan' : full ? 'Plan completo' : 'Añadir al plan'}
                </button>
                <button type="button" class="cs-link" onClick={() => void removePoint(item)}>
                  Quitar
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      {items.filter((i) => i.own).length < MAX_OWN && (
        <form
          class="cs-add"
          onSubmit={(e) => {
            e.preventDefault();
            if (!own.trim()) return;
            void addOwnPoint(q, own);
            setOwn('');
          }}
        >
          <label class="cp-mr-f">
            <span>Añade el tuyo</span>
            <input
              class="text-input"
              maxLength={160}
              value={own}
              onInput={(e) => {
                setOwn(e.currentTarget.value);
              }}
            />
          </label>
          <button type="submit" class="btn btn--small">
            Añadir
          </button>
        </form>
      )}
      {hidden.length > 0 && (
        <button type="button" class="cs-link" onClick={() => void showHiddenPoints()}>
          Recuperar los puntos quitados
        </button>
      )}
    </div>
  );
}

export function Diagnosis({ panel }: { readonly panel: PanelObject | null }) {
  const [open, setOpen] = useState<Quadrant | null>(null);
  const items = dafo(panel);
  const shown = quadrantOf(open ?? 'f');
  return (
    <section class="es-block" id="es-dafo" aria-labelledby="es-dafo-t">
      <Head
        n={2}
        id="es-dafo-t"
        title="Diagnóstico"
        help="DAFO: lo bueno y lo malo tuyo (fortalezas y debilidades) y de fuera (oportunidades y amenazas). Toca una caja para ver qué hacer con cada punto."
      />
      <div class="es-dafo">
        {QUADRANTS.map((q) => {
          const list = items.filter((i) => i.q === q.id);
          return (
            <button
              key={q.id}
              type="button"
              class={`es-q es-q--${q.id}${list.length ? '' : ' is-empty'}`}
              aria-haspopup="dialog"
              onClick={() => {
                setOpen(q.id);
              }}
            >
              <span class="es-q-from">{q.from}</span>
              <span class="es-q-name">
                <b aria-hidden="true">{q.good ? '▲' : '▼'}</b> {q.name}
                {list.length > 0 && <em>{list.length}</em>}
              </span>
              {list.slice(0, PREVIEW).map((i) => (
                <span key={i.id} class="es-q-item">
                  {i.short}
                </span>
              ))}
              {list.length > PREVIEW && <span class="es-q-more">y {list.length - PREVIEW} más</span>}
              {!list.length && <span class="es-q-more">+ Añadir</span>}
            </button>
          );
        })}
      </div>
      <Sheet
        open={open !== null}
        title={shown.name}
        onClose={() => {
          setOpen(null);
        }}
      >
        {open && <Points panel={panel} q={open} />}
      </Sheet>
    </section>
  );
}
