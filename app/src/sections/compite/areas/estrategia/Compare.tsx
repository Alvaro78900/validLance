/** Tú y tus rivales en la misma tabla. Al tocar un rival se abre qué decir si te comparan con él. */
import { useState } from 'preact/hooks';
import type { PanelObject } from '../../../../classic/panel';
import { battlecard, matrix, strategyData } from '../../../../domain/compite/estrategia';
import { ME } from '../../../../domain/compite/express';
import { myRivals } from '../../../../domain/compite/myRivals';
import { saveReply } from '../../../../state/compite';
import { Sheet } from '../../../../ui/Sheet';
import { Field } from '../../Field';
import { Head } from './Head';

function Card({ panel, id }: { readonly panel: PanelObject | null; readonly id: string }) {
  const [copied, setCopied] = useState('');
  const card = battlecard(panel, id);
  const reply = strategyData(panel).replies[id] ?? '';
  const copy = (text: string) => {
    navigator.clipboard.writeText(text).then(
      () => {
        setCopied('Copiado');
      },
      () => {
        setCopied('No se ha podido copiar: mantén pulsado el texto.');
      },
    );
  };
  return (
    <div class="es-sheet">
      <section aria-labelledby="es-say-t">
        <h3 id="es-say-t" class="es-sub">
          Si te comparan, di
        </h3>
        {card.say.length ? (
          <>
            <ul class="es-say">
              {card.say.map((line) => (
                <li key={line}>
                  <q>{line}</q>
                  <button
                    type="button"
                    class="btn btn--small"
                    aria-label={`Copiar: ${line}`}
                    onClick={() => {
                      copy(line);
                    }}
                  >
                    Copiar
                  </button>
                </li>
              ))}
            </ul>
            <p class="es-origin">Propuestas con tus datos. Dilo solo si es verdad.</p>
          </>
        ) : (
          <p class="muted">Sin dato: apunta sus quejas (Público) o qué incluye cada uno (Precio).</p>
        )}
        <p class="es-origin" role="status">
          {copied}
        </p>
      </section>
      <Field label="Tu respuesta" multiline value={reply} onSave={(v) => void saveReply(id, v)} />
      {card.watch.length > 0 && (
        <section aria-labelledby="es-watch-t">
          <h3 id="es-watch-t" class="es-sub">
            Ojo, aquí te gana
          </h3>
          <ul class="es-watch">
            {card.watch.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export function Compare({ panel }: { readonly panel: PanelObject | null }) {
  const [open, setOpen] = useState<string | null>(null);
  const rivals = myRivals(panel);
  const table = matrix(panel);
  const name = rivals.find((r) => r.id === open)?.name ?? '';
  return (
    <section class="es-block" aria-labelledby="es-vs-t">
      <Head
        n={2}
        id="es-vs-t"
        title="Comparativa"
        help="Tú y cada rival, dato por dato; ★ marca quién queda mejor. Toca un rival para ver qué decir cuando te comparen con él."
      />
      {!rivals.length ? (
        <p class="muted">Sin dato: apunta rivales en Competidores.</p>
      ) : (
        <>
          <div class="es-table-wrap" role="region" aria-label="Tabla comparativa">
            <table class="es-table">
              <thead>
                <tr>
                  <th scope="col">
                    <span class="sr-only">Dato</span>
                  </th>
                  {table.columns.map((c) => (
                    <th key={c.id} scope="col" class={c.id === ME ? 'es-me' : ''}>
                      {c.id === ME ? (
                        'Tú'
                      ) : (
                        <button
                          type="button"
                          class="es-who"
                          aria-haspopup="dialog"
                          onClick={() => {
                            setOpen(c.id);
                          }}
                        >
                          <b aria-hidden="true">{c.sign}</b>
                          <small>{c.name}</small>
                        </button>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row) => (
                  <tr key={row.id}>
                    <th scope="row">{row.label}</th>
                    {row.cells.map((cell, i) => (
                      <td
                        key={table.columns[i]?.id}
                        class={`${i === 0 ? 'es-me' : ''}${cell.best ? ' es-best' : ''}`}
                      >
                        {cell.best && (
                          <>
                            <span aria-hidden="true">★ </span>
                            <span class="sr-only">Mejor: </span>
                          </>
                        )}
                        {cell.text || (
                          <>
                            <span aria-hidden="true">—</span>
                            <span class="sr-only">Sin dato</span>
                          </>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!table.rows.length && (
            <p class="muted">Sin dato todavía: apunta precios y notas en Competidores y Precio.</p>
          )}
        </>
      )}
      <Sheet
        open={open !== null}
        title={`Frente a ${name}`}
        onClose={() => {
          setOpen(null);
        }}
      >
        {open && <Card panel={panel} id={open} />}
      </Sheet>
    </section>
  );
}
