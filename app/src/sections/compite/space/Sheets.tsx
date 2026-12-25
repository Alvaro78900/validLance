/** Las fichas de las dos estrellas. Cada dato dice de dónde sale; lo que no hay, se dice. */
import type { PanelObject } from '../../../classic/panel';
import { recordAt } from '../../../classic/state';
import type { NicheEntry } from '../../../data/market.types';
import type { RanBrief } from '../../../domain/compite/brief';
import { formatNumber, type Flow } from '../../../domain/compite/market';
import { audienceSheet, priceSheet, type CompetitorPrice } from '../../../domain/compite/space';
import { ExternalLink } from '../common';
import type { CardId } from '../detailState';

const money = (v: number, unit: string): string => `${formatNumber(v, v % 1 ? 2 : 0)} ${unit}`;

interface SheetProps {
  readonly panel: PanelObject | null;
  readonly ran: RanBrief;
  readonly flow: Flow;
  readonly onOpen: (card: CardId) => void;
}

export function AudienceCard({ panel, ran, flow, onOpen }: SheetProps) {
  const s = audienceSheet(panel, ran, flow);
  return (
    <section class="sp-sheet sp-sheet--audience" aria-labelledby="sp-aud-t">
      <h3 id="sp-aud-t">Público</h3>
      <p class="fine">
        {s.yours ? (
          <>
            Tu público: <b>{s.yours}</b>
          </>
        ) : (
          'Aún no has puesto tu público.'
        )}
      </p>

      <h4>
        A quién le venden <span class="sp-tag">Estimado</span>
      </h4>
      <ul>
        {s.profiles.map((p) => (
          <li key={p.persona.n}>
            <b>{p.persona.n}</b>
            {p.rivals.length ? `: se lo disputan ${p.rivals.join(', ')}.` : ': casi nadie se lo disputa.'}
          </li>
        ))}
      </ul>

      <h4>
        Cómo compran y qué les frena <span class="sp-tag">Estimado</span>
      </h4>
      <p class="fine">No tengo opiniones reales de clientes; esto es el perfil típico.</p>
      {s.profiles.map((p) => (
        <details key={p.persona.n}>
          <summary>{p.persona.n}</summary>
          <p>
            <b>Cómo compran:</b> {p.persona.hab.join('. ') || 'No tengo el dato.'}
          </p>
          <p>
            <b>Lo que les frena:</b> {p.persona.obj.join(' ') || 'No tengo el dato.'}
          </p>
        </details>
      ))}

      <h4>Dónde flojea la competencia</h4>
      {s.weakMine.length === 0 && s.weakSector.length === 0 && <p>No tengo un dato fiable.</p>}
      <ul>
        {s.weakMine.map((w) => (
          <li key={w.name}>
            <b>{w.name}</b> <span class="sp-tag">Lo apuntaste tú</span>: {w.points.join('. ')}
          </li>
        ))}
        {s.weakSector.map((w) => (
          <li key={w.name}>
            <b>{w.name}</b> <span class="sp-tag">Estimado</span>: {w.points.join('. ')}
          </li>
        ))}
      </ul>

      <h4>
        Público sin atender <span class="sp-tag">Estimado</span>
      </h4>
      <p>
        {s.unattended.length
          ? s.unattended.map((p) => p.persona.n).join(', ')
          : s.closest
            ? `Ninguno está libre. El menos disputado es «${s.closest.persona.n}».`
            : 'No tengo un dato fiable.'}
      </p>
      <button
        type="button"
        class="btn"
        onClick={() => {
          onOpen('aud');
        }}
      >
        Elegir mi público
      </button>
    </section>
  );
}

const ORIGIN: Readonly<Record<CompetitorPrice['origin'], string>> = {
  verificado: 'Verificado',
  publicado: 'Publicado',
  estimado: 'Estimado',
  tuyo: 'Lo apuntaste tú',
};

export function PriceCard({
  panel,
  ran,
  flow,
  niche,
  onOpen,
}: SheetProps & { readonly niche: NicheEntry | null }) {
  const adopt = recordAt(recordAt(panel ?? {}, 'compite'), 'adopt') as Readonly<Record<string, boolean>>;
  const s = priceSheet(panel, ran, flow, niche, adopt);
  const pos = s.position;
  return (
    <section class="sp-sheet sp-sheet--price" aria-labelledby="sp-pri-t">
      <h3 id="sp-pri-t">Precio</h3>

      <h4>Qué cobra la competencia y qué incluye</h4>
      {s.competitors.length === 0 && <p>No tengo un dato fiable de sus precios.</p>}
      <ul>
        {s.competitors.map((c, i) => (
          <li key={`${c.name}-${String(i)}`}>
            <b>{c.url ? <ExternalLink href={c.url}>{c.name}</ExternalLink> : c.name}</b>{' '}
            <span class="sp-tag">{ORIGIN[c.origin]}</span>
            <br />
            {c.price || 'Precio no publicado'}
            <br />
            <span class="fine">
              {c.includes
                ? `${c.origin === 'tuyo' ? 'Hace bien: ' : 'Incluye: '}${c.includes}`
                : 'No tengo el detalle de lo que incluye.'}
            </span>
          </li>
        ))}
      </ul>

      <h4>Dónde colocar el tuyo</h4>
      {pos && (
        <p>
          <b>{pos.title}</b>
          {pos.from !== null && pos.to !== null
            ? `: entre ${money(pos.from, s.unit)} y ${money(pos.to, s.unit)}.`
            : '. Sin precios fiables no doy una cifra: apunta los de 2 competidores.'}
        </p>
      )}
      <p>{s.why}</p>
      {s.band && (
        <p class="fine">
          Banda: {money(s.band.lo, s.unit)} – {money(s.band.hi, s.unit)}. {s.band.note}{' '}
          {s.bandSources.map((src) => (
            <ExternalLink key={src.u} href={src.u}>
              {src.n}
            </ExternalLink>
          ))}
        </p>
      )}
      <p>
        {s.yours === null ? (
          'Aún no has puesto tu precio: lo decides tú.'
        ) : (
          <>
            Tu precio: <b>{money(s.yours, s.unit)}</b>
            {s.verdict?.tier ? ` · ${s.verdict.tier.l}` : ''}
          </>
        )}
      </p>
      <div class="sp-actions">
        <button
          type="button"
          class="btn"
          onClick={() => {
            onOpen('est');
          }}
        >
          Poner mi precio
        </button>
        <button
          type="button"
          class="btn btn--ghost"
          onClick={() => {
            onOpen('mine');
          }}
        >
          Apuntar competidores
        </button>
      </div>
    </section>
  );
}
