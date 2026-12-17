/**
 * Competidores reales de tu nicho (consultados a mano, con su web, precio y fuente) y búsquedas para
 * encontrar los demás (`L()` de la clásica). También, de dónde sale cada cifra (`ne()`).
 */
import type { NicheEntry, SourceRef } from '../../data/market.types';
import { MKT } from '../../data/market.generated';
import type { Flow } from '../../domain/compite/market';
import { NICHE_SOURCES, NICHE_STAMP, searchLinks } from '../../domain/compite/niches';
import { Icon } from '../../ui/Icon';
import { Provenance, datumTip } from './Summary';
import { datumText } from '../../domain/compite/report';

function ExternalLink({
  href,
  children,
  title,
}: {
  readonly href: string;
  readonly children: preact.ComponentChildren;
  readonly title?: string;
}) {
  return (
    <a class="cp-src" href={href} target="_blank" rel="noopener noreferrer" title={title}>
      {children}
      <Icon name="external" size={12} />
      <span class="sr-only">(se abre en otra pestaña)</span>
    </a>
  );
}

function SourceCite({ index }: { readonly index: number }) {
  const src: SourceRef | undefined = NICHE_SOURCES[index];
  if (!src) return <small class="fine">web oficial</small>;
  return (
    <>
      <ExternalLink href={src.u} title={src.n}>
        {`${src.n.split(' · ')[0] ?? src.n}, ${src.y ?? ''}`}
      </ExternalLink>
      {src.comp && <small class="fine"> · escrita por un competidor</small>}
    </>
  );
}

interface RealProps {
  readonly niche: NicheEntry | null;
  readonly ran: { readonly name: string; readonly text: string };
  /** Palabras con las que se reconoció el nicho al analizar. */
  readonly hits: readonly string[];
}

export function RealCompetitors({ niche, ran, hits }: RealProps) {
  const links = searchLinks(`${ran.name} ${ran.text}`, niche);
  const more = (
    <div class="cp-more">
      <p class="cp-sub-t">
        {niche ? '¿Falta alguno? Búscalo en un clic' : 'Encuentra a tus competidores reales en 10 minutos'}
      </p>
      <div class="cp-links">
        {links.map((l) => (
          <a key={l.l} class="chip cp-link" href={l.u} target="_blank" rel="noopener noreferrer">
            <b>{l.l}</b>
            <small>{l.s}</small>
            <span class="sr-only">(se abre en otra pestaña)</span>
          </a>
        ))}
      </div>
      {!niche && (
        <ol class="cp-how">
          <li>
            Abre <b>Google Play</b> y <b>Google</b>: apunta los 3 a 5 que salgan arriba.
          </li>
          <li>
            De cada uno, anota <b>precio</b>, <b>a quién se dirige</b> y <b>qué critican</b> sus reseñas de 1
            y 2 estrellas.
          </li>
          <li>
            Mira <b>Google Trends</b>: si el interés crece en España, hay demanda viva.
          </li>
          <li>Tu hueco es lo que repiten las malas reseñas y nadie resuelve.</li>
        </ol>
      )}
    </div>
  );
  return (
    <section class="card cp-real" aria-labelledby="cp-real-t">
      <h2 id="cp-real-t" class="card-title">
        <Icon name="people" size={20} /> Competidores reales
      </h2>
      {niche ? (
        <>
          <p class="muted">
            Nicho detectado: <b>{niche.l}</b> (por «{hits.slice(0, 3).join('», «') || niche.l.toLowerCase()}
            »). ¿No es el tuyo? Describe mejor tu idea y vuelve a analizar.
          </p>
          <ul class="cp-real-list">
            {niche.c.map((c) => (
              <li key={c.n} class="cp-real-item">
                <div class="cp-real-name">
                  <ExternalLink href={c.u}>
                    <b>{c.n}</b>
                  </ExternalLink>
                  {c.find && <small class="fine">buscar web</small>}
                </div>
                <p>{c.what}</p>
                <p>
                  <b>{c.model}</b>
                  {c.price && <span class="muted"> · {c.price}</span>}
                </p>
                <p class="fine">
                  Fuente: {c.price || c.src >= 0 ? <SourceCite index={c.src} /> : 'web oficial'}
                </p>
              </li>
            ))}
          </ul>
          {niche.f && niche.f.length > 0 && (
            <ul class="cp-facts">
              {niche.f.map((fact, i) => {
                const src = niche.fs?.[i];
                return (
                  <li key={fact}>
                    {fact} {src !== undefined && NICHE_SOURCES[src] && <SourceCite index={src} />}
                  </li>
                );
              })}
            </ul>
          )}
          <p class="fine">
            Empresas reales consultadas en {NICHE_STAMP}. Los precios cambian: confírmalos en la web de cada
            una antes de decidir el tuyo. Las cuotas de mercado de estas empresas no son públicas, así que no
            las estimamos.
          </p>
        </>
      ) : (
        <p class="cp-note">
          <Icon name="alert" size={18} />
          <span>
            <b>Aún no tenemos verificados competidores de tu nicho.</b> Para no inventarte nombres, el
            apartado «Tipos de alternativa» usa estimaciones del sector. Con las búsquedas de abajo tendrás
            los reales en minutos.
          </span>
        </p>
      )}
      {more}
    </section>
  );
}

/** De dónde sale cada cifra: fuentes publicadas y supuestos que usamos. */
export function Sources({
  flow,
  open,
  onToggle,
}: {
  readonly flow: Flow;
  readonly open: boolean;
  readonly onToggle: (open: boolean) => void;
}) {
  return (
    <details
      class="card cp-sources"
      id="cp-sources"
      open={open}
      onToggle={(event) => {
        onToggle(event.currentTarget.open);
      }}
    >
      <summary class="card-title">De dónde sale cada cifra</summary>
      <div class="cp-src-grid">
        <div>
          <p class="cp-sub-t">Fuentes publicadas que hemos consultado</p>
          <ul class="cp-src-list">
            {flow.prov.sources.map((s) => (
              <li key={s.u}>
                <ExternalLink href={s.u}>{s.n}</ExternalLink>
                <small class="fine">{s.uses.slice(0, 4).join(' · ')}</small>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p class="cp-sub-t">Supuestos que usamos</p>
          <ul class="cp-src-list">
            {Object.entries(flow.sup).map(([key, d]) => (
              <li key={key}>
                <Provenance d={d} />
                <span>
                  <b>{datumText(d)}</b> {d.m || d.nota || ''}{' '}
                  {d.src?.u && (
                    <ExternalLink href={d.src.u} title={datumTip(d)}>
                      {d.src.n}
                    </ExternalLink>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p class="fine">
        Cifra «Publicada»: figura en la fuente con ese valor y ese año. Cifra «Estimada»: la calculamos
        nosotros con el método indicado. Si una cifra es crítica para decidir, contrástala en la fuente. Datos
        revisados en {MKT.corte}.
      </p>
    </details>
  );
}

/** Aviso del final (`B()` de la clásica). */
export function SimulationNote() {
  return (
    <p class="cp-note">
      <Icon name="alert" size={18} />
      <span>
        <b>Simulación con datos de mercado.</b> Mezcla cifras publicadas (con enlace) y estimaciones
        (marcadas). No sustituye un estudio de mercado ni asesoramiento legal, fiscal o financiero. Para
        confirmar la demanda, valida con clientes reales: usa Valida y Genera.
      </span>
    </p>
  );
}
