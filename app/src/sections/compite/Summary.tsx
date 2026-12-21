/**
 * El resumen del análisis (`ye()` de la clásica): la nota de viabilidad, las cuatro cifras clave,
 * lo que tienes a favor, lo que más te frena y qué hacer primero, con de dónde sale cada cifra.
 */
import { useId } from 'preact/hooks';
import type { Datum } from '../../data/market.types';
import type { Adoption } from '../../domain/compite/analyze';
import { pitchOf } from '../../domain/compite/brief';
import type { Flow } from '../../domain/compite/market';
import { formatMoney, formatNumber } from '../../domain/compite/market';
import type { NicheEntry } from '../../data/market.types';
import { eur } from '../../domain/compite/shared';
import { Icon } from '../../ui/Icon';

/** La explicación de una cifra al pasar por encima o al tocarla (`f()` de la clásica). */
export function datumTip(d: Pick<Datum, 't' | 'src' | 'y' | 'm' | 'nota'>): string {
  const parts =
    d.t === 'p'
      ? ['Publicado', `${d.src?.n ?? ''}${d.y ? ` · ${String(d.y)}` : ''}`, d.nota || d.m || '']
      : d.t === 'u'
        ? ['Dato tuyo', d.m || 'Lo has escrito tú']
        : ['Estimado', d.m ?? '', d.nota ?? ''];
  return parts.filter(Boolean).join(' · ');
}

/** Marca de publicado, estimado o tuyo. */
export function Provenance({ d }: { readonly d: Pick<Datum, 't' | 'src' | 'y' | 'm' | 'nota'> }) {
  const label = d.t === 'p' ? 'Publicado' : d.t === 'u' ? 'Tuyo' : 'Estimado';
  return (
    <span class={`cp-bd cp-bd--${d.t}`} title={datumTip(d)}>
      <Icon name={d.t === 'p' ? 'check' : d.t === 'u' ? 'pen' : 'compare'} size={12} />
      {label}
      <span class="sr-only">: {datumTip(d)}</span>
    </span>
  );
}

const estimated = (m: string): Datum => ({ v: 0, t: 'e', m });

/** Indicador de 0 a 100 en forma de arco, con la marca de la nota inicial si has aplicado propuestas. */
function Gauge({
  value,
  base,
  tone,
}: {
  readonly value: number;
  readonly base: number | null;
  readonly tone: string;
}) {
  const arc = (v: number) => (Math.max(0, Math.min(100, v)) * 0.75).toFixed(2);
  const angle = (v: number) => ((135 + (270 * v) / 100) * Math.PI) / 180;
  const at = (v: number, r: number) =>
    [(100 + r * Math.cos(angle(v))).toFixed(1), (100 + r * Math.sin(angle(v))).toFixed(1)] as const;
  const ticks = [40, 55, 72].map((v) => {
    const [x1, y1] = at(v, 67);
    const [x2, y2] = at(v, 88);
    return <line key={v} class="cp-g-tk" x1={x1} y1={y1} x2={x2} y2={y2} />;
  });
  let baseLine = null;
  if (base !== null && base !== value) {
    const [x1, y1] = at(base, 64);
    const [x2, y2] = at(base, 92);
    baseLine = <line class="cp-g-bs" x1={x1} y1={y1} x2={x2} y2={y2} />;
  }
  return (
    <svg
      class="cp-gauge"
      viewBox="0 0 200 200"
      role="img"
      aria-label={`Puntuación de viabilidad: ${String(value)} sobre 100`}
    >
      <circle
        class="cp-g-trk"
        cx="100"
        cy="100"
        r="78"
        pathLength={100}
        stroke-dasharray="75 100"
        transform="rotate(135 100 100)"
      />
      <circle
        class={`cp-g-val cp-g-val--${tone}`}
        cx="100"
        cy="100"
        r="78"
        pathLength={100}
        stroke-dasharray={`${arc(value)} 100`}
        transform="rotate(135 100 100)"
      />
      {ticks}
      {baseLine}
      <text class="cp-g-n" x="100" y="112" text-anchor="middle">
        {value}
      </text>
      <text class="cp-g-s" x="100" y="134" text-anchor="middle">
        de 100
      </text>
    </svg>
  );
}

/** Embudo TAM → SAM → SOM en escala logarítmica. */
function Funnel({ market }: { readonly market: Flow['market'] }) {
  const log = (v: number) => Math.log10(Math.max(v, 1));
  const width = (v: number) => Math.max(7, Math.min(100, 100 - (log(market.tamV) - log(v)) * 20));
  const rows: [string, string, number][] = [
    ['tam', 'TAM', market.tamV],
    ['sam', 'SAM', market.sam],
  ];
  if (market.clients > 0) rows.push(['som', 'SOM', market.som]);
  return (
    <div
      class="cp-funnel"
      role="img"
      aria-label={`Embudo en escala logarítmica: mercado total ${formatMoney(market.tamV)}, atendible ${formatMoney(market.sam)}, captable ${market.clients > 0 ? formatMoney(market.som) : 'sin presupuesto, no calculado'}`}
    >
      {rows.map(([k, l, v]) => (
        <div key={k} class={`cp-f-${k}`}>
          <span>{l}</span>
          <span class="cp-f-tr">
            <i style={{ width: `${width(v).toFixed(0)}%` }} />
          </span>
          <b>{formatMoney(v)}</b>
        </div>
      ))}
    </div>
  );
}

/** Barra con la cuota de los cinco mayores competidores (granates de más a menos intenso). */
function ShareBar({ flow }: { readonly flow: Flow }) {
  const top = flow.eco.comps
    .filter((c) => !c.user)
    .sort((a, b) => b.share - a.share)
    .slice(0, 5);
  const pct = (v: number) => formatNumber(v, v % 1 ? 1 : 0);
  return (
    <div
      class="cp-share"
      role="img"
      aria-label={`Cuota de los mayores competidores: ${top.map((c) => `${c.name} ${pct(c.share)} por ciento`).join(', ')}`}
    >
      {top.map((c, i) => (
        <i
          key={c.id}
          class={`cp-share-${String(i)}`}
          style={{ flex: c.share }}
          title={`${c.name}: ${pct(c.share)} % ${flow.eco.shareOf}`}
        />
      ))}
      <i class="cp-share-free" style={{ flex: Math.max(flow.eco.rest, 1) }} />
    </div>
  );
}

interface TileProps {
  readonly kind: string;
  readonly label: string;
  readonly value: string;
  readonly note: string;
  readonly extra?: preact.ComponentChildren;
  readonly datum?: Pick<Datum, 't' | 'src' | 'y' | 'm' | 'nota'>;
}

function Tile({ kind, label, value, note, extra, datum }: TileProps) {
  return (
    <div class={`cp-k cp-k--${kind}`}>
      <span class="cp-k-l">
        {label} {datum && <Provenance d={datum} />}
      </span>
      <b class="cp-k-v">{value}</b>
      <small class="fine">{note}</small>
      {extra}
    </div>
  );
}

/** Lo que se ha supuesto al no decirlo tú (`ke()` de la clásica). */
export function assumptions(det: Record<string, unknown> | undefined): string {
  const d = det as
    | {
        sector?: { auto?: boolean; conf?: string };
        model?: { auto?: boolean; weak?: boolean; label?: string };
        budget?: { src?: string; v?: number };
      }
    | undefined;
  if (!d) return '';
  const list: string[] = [];
  if (d.sector?.auto && d.sector.conf === 'baja')
    list.push('cifras generales de mercado (no reconocemos un sector concreto)');
  if (d.model?.auto && d.model.weak) list.push(`el modelo de negocio «${d.model.label ?? ''}»`);
  if (d.budget?.src === 'supuesto') list.push(`un presupuesto de ${eur(d.budget.v ?? 0)}`);
  if (!list.length) return '';
  return list.length > 1
    ? `${list.slice(0, -1).join(', ')} y ${list[list.length - 1] ?? ''}`
    : (list[0] ?? '');
}

interface SummaryProps {
  readonly flow: Flow;
  readonly score: Adoption;
  readonly det: Record<string, unknown> | undefined;
  readonly niche: NicheEntry | null;
  readonly onFix: () => void;
  readonly onSources: () => void;
  readonly onCopy: () => void;
  readonly onDownload: () => void;
}

export function Summary({ flow, score, det, niche, onFix, onSources, onCopy, onDownload }: SummaryProps) {
  const titleId = useId();
  const rep = flow.rep;
  const market = flow.market;
  const ads = flow.ads;
  const delta = score.n ? score.viab - rep.viab : 0;
  const modelLabel = (det?.['model'] as { label?: string } | undefined)?.label;
  const verdictText =
    ads.verdict === 'ok'
      ? 'Con anuncios sales a cuenta'
      : ads.verdict === 'warn'
        ? 'Justo: combina canales gratuitos'
        : 'Apóyate en canales gratuitos';
  const assumed = assumptions(det);
  const som = formatMoney(market.som);
  return (
    <section class="card cp-sum" aria-labelledby={titleId}>
      <div class="cp-sum-top">
        <Gauge value={score.viab} base={score.n ? rep.viab : null} tone={score.band.cls} />
        <div class="cp-sum-hd">
          <h2 id={titleId} tabIndex={-1} class="cp-sum-name">
            {rep.name}
          </h2>
          <div class="cp-chips">
            <span class={`cp-tag cp-tag--big cp-tag--${score.band.cls}`}>{score.band.l}</span>
            {score.n > 0 && (
              <span class="cp-tag cp-tag--gold">
                {delta >= 0 ? '+' : '−'}
                {Math.abs(delta)} puntos con {score.n} {score.n === 1 ? 'propuesta' : 'propuestas'}
              </span>
            )}
            <span class="cp-tag">Éxito {score.prob} %</span>
            <span class={`cp-tag cp-tag--${score.rband.cls}`}>{score.rband.l}</span>
          </div>
          <p class="cp-verdict">{score.band.t}</p>
          <details class="cp-why">
            <summary>Por qué sale esta puntuación</summary>
            <p class="muted">{rep.summary}</p>
          </details>
          <div class="cp-chips">
            <span class="cp-tag cp-tag--acc">{rep.sector.label}</span>
            {modelLabel && <span class="cp-tag">{modelLabel}</span>}
            <span class="cp-tag">{rep.scope.l}</span>
            <span class="cp-tag">{rep.budget ? eur(rep.budget) : 'Sin presupuesto'}</span>
          </div>
        </div>
      </div>
      {assumed && (
        <div class="cp-note">
          <Icon name="alert" size={18} />
          <span>
            <b>Hemos supuesto</b> {assumed}. ¿No es así?{' '}
            <button type="button" class="text-link" onClick={onFix}>
              Ajústalo
            </button>{' '}
            o añade más detalle a tu idea.
          </span>
        </div>
      )}
      <div class="cp-ks">
        <Tile
          kind="mk"
          label="Mercado total en España"
          value={formatMoney(market.tamV)}
          note={
            market.clients > 0
              ? `Puedes captar ${som.startsWith('<') ? '' : '≈ '}${som} el primer año`
              : rep.budget === 0
                ? 'Con 0 €: solo canales gratuitos; tu parte depende de tu tiempo'
                : 'Indica un presupuesto para estimar tu parte'
          }
          extra={<Funnel market={market} />}
          datum={market.tam}
        />
        {niche ? (
          <Tile
            kind="co"
            label="Competidores reales"
            value={`${String(niche.c.length)} verificados`}
            note={`P. ej. ${niche.c
              .slice(0, 2)
              .map((c) => c.n)
              .join(' y ')} · lista con precios más abajo`}
            extra={
              <span class="cp-tag cp-tag--ok">
                <Icon name="check" size={12} /> Reales
              </span>
            }
          />
        ) : (
          <Tile
            kind="co"
            label="Competencia"
            value={`${String(flow.eco.comps.filter((c) => !c.user).length)} tipos`}
            note={`Estimado por sector: busca los reales con un clic más abajo · hueco: precio ${flow.eco.gap.pl}`}
            extra={<ShareBar flow={flow} />}
          />
        )}
        <Tile
          kind="pr"
          label="Precio de partida"
          value="—"
          note="Abre «Precio y público» para elegir tu modelo"
        />
        <Tile
          kind="ca"
          label="Captar un cliente (solo anuncios)"
          value={`≈ ${eur(Math.round(ads.cacAds))}`}
          note={`Máximo sano: ${eur(ads.maxCac)} · ${verdictText}`}
          extra={
            <span class={`cp-tag cp-tag--${ads.verdict}`}>
              <Icon name={ads.verdict === 'ok' ? 'check' : 'alert'} size={12} />{' '}
              {ads.verdict === 'ok' ? 'Sale a cuenta' : ads.verdict === 'warn' ? 'Justo' : 'Caro'}
            </span>
          }
          datum={estimated('Clic en Google ÷ conversión de la landing ÷ registros que acaban pagando')}
        />
      </div>
      <div class="cp-cols">
        <div class="cp-col cp-col--fav">
          <h3>
            <Icon name="check" size={16} /> A tu favor
          </h3>
          <ul>
            {rep.strengths.slice(0, 2).map((s) => (
              <li key={s.t} title={pitchOf(s.d, 160)}>
                <b>{s.t}</b>
              </li>
            ))}
          </ul>
        </div>
        <div class="cp-col cp-col--frn">
          <h3>
            <Icon name="alert" size={16} /> Lo que más te frena
          </h3>
          <ul>
            {flow.chain.risks.slice(0, 2).map((r) => (
              <li key={r.kind} title={pitchOf(r.text, 160)}>
                <b>{r.title}</b>
              </li>
            ))}
          </ul>
        </div>
        <div class="cp-col cp-col--nxt">
          <h3>
            <Icon name="trend" size={16} /> Haz esto primero
          </h3>
          <ol>
            {flow.chain.recs.slice(0, 3).map((r) => (
              <li key={r.id}>
                <span class="cp-n" aria-hidden="true">
                  {r.n}
                </span>
                <span>
                  <b>{r.t}</b>
                  <small class="fine">{r.eff}</small>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
      {rep.sector.id === 'inversion' && (
        <div class="cp-note cp-note--reg">
          <Icon name="lock" size={18} />
          <span>
            <b>Ojo regulatorio.</b> Recomendar inversiones o gestionar dinero ajeno exige autorización de la
            CNMV, y no puedes prometer rentabilidades. Consúltalo con un profesional antes de lanzar. Esto es
            una simulación, no asesoramiento legal ni financiero.
          </span>
        </div>
      )}
      <div class="cp-sum-ft">
        <div class="cp-prov">
          <span class="cp-bd cp-bd--p">
            <Icon name="check" size={12} /> {flow.prov.p} datos publicados
          </span>
          <span class="cp-bd cp-bd--e">
            <Icon name="compare" size={12} /> {flow.prov.e} estimados
          </span>
          <button type="button" class="text-link" onClick={onSources}>
            Ver de dónde sale cada cifra
          </button>
        </div>
        <div class="cp-acts">
          <button type="button" class="btn btn--small" onClick={onCopy}>
            <Icon name="copy" size={16} /> Copiar informe
          </button>
          <button type="button" class="btn btn--small" onClick={onDownload}>
            <Icon name="download" size={16} /> Descargar
          </button>
        </div>
      </div>
    </section>
  );
}
