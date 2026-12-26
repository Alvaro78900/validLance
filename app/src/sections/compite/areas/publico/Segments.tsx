/** Quién va a por cada grupo de clientes: se ve con una barra y se marca tocando cada rival. */
import { useState } from 'preact/hooks';
import type { PanelObject } from '../../../../classic/panel';
import { audienceOf } from '../../../../domain/compite/decisions';
import { myRivals, type MyRival } from '../../../../domain/compite/myRivals';
import {
  LEVEL_LABEL,
  MAX_SEGMENTS,
  segmentViews,
  type SegmentView,
} from '../../../../domain/compite/publico';
import { addSegment, cycleServe, removeSegment, saveAudience } from '../../../../state/compite';
import { MethodHelp } from '../shared';

const MARK = {
  y: { sign: '●', word: 'va a por ellos' },
  n: { sign: '✕', word: 'no va a por ellos' },
  u: { sign: '?', word: 'sin mirar' },
} as const;

function levelText({ level, serving, marked, total }: SegmentView): string {
  if (level === 'unknown') {
    if (!total) return 'Sin dato: apunta rivales.';
    return marked
      ? `Sin dato: mira al menos 2 rivales (llevas ${String(marked)}).`
      : 'Sin dato: marca abajo quién va a por ellos.';
  }
  const of = `${String(serving)} de ${String(marked)}`;
  return level === 'gap'
    ? `${LEVEL_LABEL.gap}: ninguno de ${String(marked)} va a por ellos.`
    : `${LEVEL_LABEL[level]}: ${of} ${serving === 1 ? 'va' : 'van'} a por ellos.`;
}

function SegmentCard({ view, rivals }: { readonly view: SegmentView; readonly rivals: readonly MyRival[] }) {
  const { segment, serving, marked, level, mine } = view;
  const share = level === 'unknown' ? 0 : Math.round((serving / marked) * 100);
  return (
    <li class={`pu-seg pu-seg--${level}${mine ? ' is-mine' : ''}`}>
      <div class="pu-seg-h">
        <h4>{segment.name}</h4>
        {mine && <span class="cs-tag pu-mine">Tu público</span>}
      </div>
      <div class="pu-meter" aria-hidden="true">
        <i style={{ width: `${String(share)}%` }} />
      </div>
      <p class="pu-level">{levelText(view)}</p>
      {rivals.length > 0 && (
        <div class="pu-chips" role="group" aria-label={`Quién va a por ${segment.name}`}>
          {rivals.map((r) => {
            const mark = segment.marks[r.id] ?? 'u';
            return (
              <button
                key={r.id}
                type="button"
                class={`pu-chip pu-chip--${mark}`}
                aria-label={`${r.name}: ${MARK[mark].word}`}
                onClick={() => void cycleServe(segment.id, r.id)}
              >
                <span aria-hidden="true">{MARK[mark].sign}</span> {r.name}
              </button>
            );
          })}
        </div>
      )}
      <div class="pu-seg-a">
        <button
          type="button"
          class="btn btn--small"
          aria-pressed={mine}
          onClick={() => void saveAudience(segment.name, 'Público guardado')}
        >
          {mine ? '✓ Es tu público' : 'Es mi público'}
        </button>
        <button
          type="button"
          class="cs-link"
          aria-label={`Quitar ${segment.name}`}
          onClick={() => void removeSegment(segment.id, segment.name)}
        >
          Quitar
        </button>
      </div>
    </li>
  );
}

export function Segments({
  panel,
  suggestions,
  business,
}: {
  readonly panel: PanelObject | null;
  /** Perfiles típicos de su tipo de negocio (estimados), para empezar con un toque. */
  readonly suggestions: readonly string[];
  readonly business: string | null;
}) {
  const [name, setName] = useState('');
  const rivals = myRivals(panel);
  const views = segmentViews(panel);
  const used = views.map((v) => v.segment.name.toLowerCase());
  const audience = audienceOf(panel);
  const ideas = [...new Set([...(audience ? [audience] : []), ...suggestions])]
    .map((idea) => idea.charAt(0).toUpperCase() + idea.slice(1))
    .filter((idea) => !used.includes(idea.toLowerCase()));
  const full = views.length >= MAX_SEGMENTS;
  return (
    <section class="cs-block" aria-labelledby="pu-who-t">
      <h3 id="pu-who-t">Quién va a por cada grupo</h3>
      <MethodHelp>
        Divide a tus posibles clientes en grupos y marca qué rivales van a por cada uno. Un grupo sin nadie
        puede ser tu hueco, o no interesar: compruébalo preguntando.
      </MethodHelp>
      {!rivals.length && (
        <p class="note">Primero apunta un rival en Competidores para marcar quién va a por cada grupo.</p>
      )}
      {rivals.length > 0 && views.length > 0 && (
        <p class="cs-key">● va a por ellos · ✕ no · ? sin mirar (toca para cambiar)</p>
      )}
      <ul class="pu-list" id="pu-segments">
        {views.map((v) => (
          <SegmentCard key={v.segment.id} view={v} rivals={rivals} />
        ))}
      </ul>
      {full ? (
        <p class="fine">Ya tienes {MAX_SEGMENTS} grupos: quita uno para añadir otro.</p>
      ) : (
        <form
          class="cs-add"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) void addSegment(name);
            setName('');
          }}
        >
          <label class="cp-mr-f">
            <span>Nuevo grupo de clientes</span>
            <input
              id="pu-new"
              class="text-input"
              maxLength={40}
              autoComplete="off"
              placeholder="Ej.: autónomos que empiezan"
              value={name}
              onInput={(e) => {
                setName(e.currentTarget.value);
              }}
            />
          </label>
          <button type="submit" class="btn btn--small">
            Añadir grupo
          </button>
        </form>
      )}
      {!full && ideas.length > 0 && (
        <div class="pu-ideas">
          <p class="fine">
            Ideas: tu público y perfiles típicos{business ? ` de «${business}»` : ''} (estimados). Toca para
            añadir:
          </p>
          <div class="ex-chips" role="group" aria-label="Ideas de grupos">
            {ideas.map((idea) => (
              <button key={idea} type="button" class="ex-idea" onClick={() => void addSegment(idea)}>
                + {idea}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
