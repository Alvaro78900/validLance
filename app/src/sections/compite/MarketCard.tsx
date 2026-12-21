/**
 * Tarjeta «Mercado real en España» (`Le()` de la clásica): embudo TAM → SAM → SOM con los dos
 * deslizadores, cifras del sector, cómo se mueve el mercado y lo que cuesta captar clientes con anuncios.
 */
import type { ComponentChildren } from 'preact';
import type { Datum } from '../../data/market.types';
import type { Flow, MarketAdjust } from '../../domain/compite/market';
import { formatMoney, formatNumber } from '../../domain/compite/market';
import { datumText } from '../../domain/compite/report';
import { eur } from '../../domain/compite/shared';
import { Icon } from '../../ui/Icon';
import { ExternalLink } from './RealCompetitors';
import { Provenance } from './Summary';

/** Cifra estimada por nosotros, con su método (`T()` de la clásica). */
const est = (m: string, nota = ''): Datum => ({ v: 0, t: 'e', m, nota });
/** «12 %» o «2,5 %» (`ge()` de la clásica). */
const pctLabel = (value: number): string => {
  const rounded = Math.round(value * 10) / 10;
  return `${formatNumber(rounded, rounded % 1 ? 1 : 0)} %`;
};
const share = (value: number): string => formatNumber(value, value < 1 ? 2 : 1);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function FunnelRow(props: {
  readonly k: 'tam' | 'sam' | 'som';
  readonly label: string;
  readonly title: string;
  readonly text: string;
  readonly value: string;
  readonly d: Datum;
}) {
  return (
    <li class={`cp-mf-r cp-mf-r--${props.k}`}>
      <span class="cp-mf-k" aria-hidden="true">
        {props.label}
      </span>
      <div class="cp-mf-t">
        <b>{props.title}</b>
        <small>{props.text}</small>
      </div>
      <div class="cp-mf-v">
        <b>{props.value}</b>
        <Provenance d={props.d} />
      </div>
    </li>
  );
}

/** El embudo, del mercado total a lo que puedes captar (`_e()` de la clásica). */
function MarketFunnel({ flow }: { readonly flow: Flow }) {
  const m = flow.market;
  const econ = flow.rep.econ;
  const samHow = est(
    `TAM × alcance geográfico (${formatNumber(m.geo * 100, m.geo < 0.1 ? 1 : 0)} %) × parte del sector que atiendes (${formatNumber(m.seg * 100, m.seg < 0.1 ? 1 : 0)} %). Ambos porcentajes son suposiciones que puedes mover.`,
  );
  const somHow = est(
    `Clientes que alcanzas con el 55 % de tu presupuesto (${String(m.clients)}) × ingreso anual estimado por cliente (${eur(econ.v)}).`,
    'Es un techo del primer año: no incluye el tiempo que tarda el boca a boca.',
  );
  return (
    <ol class="cp-mf" aria-label="Embudo de mercado: total, atendible y captable">
      <FunnelRow
        k="tam"
        label="TAM"
        title="Mercado total"
        text={`Lo que se gasta en ${flow.rep.sector.label.toLowerCase()} en España cada año`}
        value={formatMoney(m.tamV)}
        d={m.tam}
      />
      <FunnelRow
        k="sam"
        label="SAM"
        title="Mercado que puedes atender"
        text={`${share(m.tamShare)} % del total, según tu ámbito y tu propuesta`}
        value={formatMoney(m.sam)}
        d={samHow}
      />
      <FunnelRow
        k="som"
        label="SOM"
        title="Lo que puedes captar en un año"
        text={
          m.clients > 0
            ? `≈ ${String(m.clients)} clientes con tu presupuesto (${share(m.samShare)} % del SAM)`
            : 'Indica un presupuesto en la ficha para estimarlo'
        }
        value={m.clients > 0 ? formatMoney(m.som) : '—'}
        d={somHow}
      />
    </ol>
  );
}

/** Los dos deslizadores (`aa()` de la clásica). Se guardan en tus datos como en la clásica. */
function MarketSliders({
  flow,
  onChange,
  onReset,
}: {
  readonly flow: Flow;
  readonly onChange: (change: MarketAdjust) => void;
  readonly onReset: () => void;
}) {
  const m = flow.market;
  const geo = m.geo * 100;
  const seg = m.seg * 100;
  return (
    <div class="cp-sliders">
      <label class="cp-slider">
        <span>Alcance geográfico</span>
        <input
          type="range"
          min={1}
          max={100}
          step={1}
          value={Math.round(geo)}
          aria-valuetext={`${pctLabel(geo)} de España`}
          onInput={(event) => {
            onChange({ geo: Number(event.currentTarget.value) });
          }}
        />
        <b>{pctLabel(geo)}</b>
      </label>
      <label class="cp-slider">
        <span>Parte del sector que atiendes</span>
        <input
          type="range"
          min={1}
          max={50}
          step={1}
          value={Math.round(seg)}
          aria-valuetext={`${pctLabel(seg)} del sector`}
          onInput={(event) => {
            onChange({ seg: Number(event.currentTarget.value) });
          }}
        />
        <b>{pctLabel(seg)}</b>
      </label>
      <p class="fine">
        {m.geoM}. {m.segM}.
      </p>
      {(m.isGeoCustom || m.isSegCustom) && (
        <button type="button" class="btn btn--small" onClick={onReset}>
          <Icon name="refresh" size={16} /> Volver a los valores calculados
        </button>
      )}
    </div>
  );
}

function FactList({ items }: { readonly items: readonly { readonly l: string; readonly d: Datum }[] }) {
  return (
    <ul class="cp-fx">
      {items.map((item) => (
        <li key={item.l}>
          <div>
            <span class="muted">{item.l}</span>
            <b>{datumText(item.d)}</b>
            {item.d.nota && <small class="fine">{item.d.nota}</small>}
          </div>
          <Provenance d={item.d} />
        </li>
      ))}
    </ul>
  );
}

/** Cifras del sector (`Fe()` de la clásica). */
function SectorFacts({ flow }: { readonly flow: Flow }) {
  const m = flow.market;
  const src = m.tam.t === 'p' ? m.tam.src : m.tamSrc;
  return (
    <>
      <FactList items={m.base} />
      {m.alt.length > 0 && (
        <details class="cp-dtl">
          <summary>Otras cifras publicadas</summary>
          <FactList items={m.alt} />
        </details>
      )}
      <p class="fine">
        {src?.u && (
          <>
            Fuente del mercado total: {m.tam.t === 'p' ? '' : 'Base: '}
            <ExternalLink href={src.u}>{src.n}</ExternalLink>.{' '}
          </>
        )}
        {m.note}
      </p>
    </>
  );
}

function Kpi(props: {
  readonly label: string;
  readonly value: string;
  readonly d: Datum;
  readonly children: ComponentChildren;
}) {
  return (
    <div class="cp-kpi">
      <span class="muted">{props.label}</span>
      <b>{props.value}</b>
      <Provenance d={props.d} />
      <small class="fine">{props.children}</small>
    </div>
  );
}

/** Cómo se mueve el mercado (`O()` de la clásica). */
function MarketMoves({ flow }: { readonly flow: Flow }) {
  const grow = flow.market.grow;
  const rep = flow.rep.market;
  const g = typeof grow.v === 'number' ? grow.v : Number(grow.v) || 0;
  return (
    <div class="cp-kpis">
      <Kpi
        label="Crecimiento del sector"
        value={`${g > 0 ? '+' : ''}${formatNumber(g, Number.isInteger(g) ? 0 : 1)} %`}
        d={grow}
      >
        {grow.nota || (grow.t === 'e' ? 'Perfil del sector' : '')}
      </Kpi>
      <Kpi
        label="Saturación"
        value={`${String(rep.sat)} %`}
        d={est('Perfil de sector de ValidLance, ajustado por ámbito y público concreto')}
      >
        <span class={`cp-tag cp-tag--${rep.satL.cls}`}>{rep.satL.l}</span>
      </Kpi>
      <Kpi
        label="Demanda sin cubrir"
        value={`${String(rep.unserved)} %`}
        d={est('Perfil de sector de ValidLance: parte de la demanda sin una solución satisfactoria')}
      >
        El hueco al que puedes llegar antes de quitar clientes a nadie
      </Kpi>
    </div>
  );
}

/** Búsquedas y coste de captación (`Se()` de la clásica). */
function Acquisition({ flow }: { readonly flow: Flow }) {
  const ads = flow.ads;
  const sup = flow.sup;
  const cpcG = est(
    `Referencia publicada: ${ads.ref.cat}, ≈ ${formatNumber(ads.ref.usd, 2)} $ por clic (WordStream). × ${formatNumber(sup.usdEur.v, 1)} (€ por $) × ${formatNumber(sup.esAdj.v, 1)} (ajuste a España). No hay CPC de España en abierto.`,
  );
  const cpcM: Datum =
    flow.D.metaF === 1
      ? sup.metaEs
      : est(
          `Mediana publicada en España (0,46 €) × ${formatNumber(flow.D.metaF, 2)}, según el CPC relativo de este sector en la referencia internacional.`,
        );
  const conv = est(
    `Referencia publicada: ${formatNumber(ads.cv.pct, 2)} % (${ads.cv.cat}) × ${formatNumber(sup.newBrand.v, 1)} porque una marca nueva sin reseñas convierte menos. Mide tu cifra real con la landing.`,
  );
  const width = clamp((ads.cacAds / Math.max(ads.maxCac * 3, 1)) * 100, 4, 100);
  const verdict =
    ads.verdict === 'ok'
      ? 'Con anuncios sales a cuenta.'
      : ads.verdict === 'warn'
        ? 'Con anuncios sales justo: combina canales gratuitos.'
        : 'Solo con anuncios no sale a cuenta. Apóyate en alianzas, comunidad y boca a boca.';
  const tiles: readonly (readonly [string, string, Datum, string])[] = [
    ['Clic en Google', `≈ ${formatNumber(ads.cpcG, 2)} €`, cpcG, 'Quien busca ya tiene intención'],
    [
      'Clic en Meta',
      `≈ ${formatNumber(ads.cpcM, 2)} €`,
      cpcM,
      'Instagram y Facebook: más barato, menos intención',
    ],
    ['Conversión de la landing', `${formatNumber(ads.conv, 1)} %`, conv, 'Visitas que dejan sus datos'],
    [
      'Coste por registro',
      `≈ ${formatNumber(ads.cpl, 1)} €`,
      est('Clic en Google ÷ conversión de la landing'),
      '',
    ],
  ];
  return (
    <div class="cp-ads">
      <div>
        <p class="cp-sub-t">Cuánto se busca en España (por mes)</p>
        <ul class="cp-kw">
          {flow.kw.length ? (
            flow.kw.map((k) => (
              <li key={k.q}>
                <span>{k.q}</span>
                <span class="cp-kw-b" aria-hidden="true">
                  <i style={{ width: `${clamp(((Math.log10(k.hi) - 3) / 3) * 100, 8, 100).toFixed(0)}%` }} />
                </span>
                <span class="cp-kw-n">
                  ≈ {formatNumber(k.lo)} – {formatNumber(k.hi)}
                </span>
              </li>
            ))
          ) : (
            <li class="muted">Elige un sector para ver búsquedas relacionadas.</li>
          )}
        </ul>
        <p class="fine">
          <Provenance
            d={est(
              'Orden de magnitud estimado a partir del tamaño del público en España. No procede de Google: contrástalo gratis en el Planificador de palabras clave de Google Ads.',
            )}
          />{' '}
          Volúmenes aproximados, sin cifra oficial.
        </p>
      </div>
      <div>
        <p class="cp-sub-t">Cuánto cuesta llegar a tus clientes con anuncios</p>
        <div class="cp-ad-ts">
          {tiles.map(([label, value, d, note]) => (
            <div key={label} class="cp-ad-t">
              <span class="muted">{label}</span>
              <b>{value}</b>
              <Provenance d={d} />
              {note && <small class="fine">{note}</small>}
            </div>
          ))}
        </div>
        <div class="cp-ad-c">
          <div class="cp-ad-c-h">
            <span>Coste por cliente solo con anuncios</span>
            <b class={`cp-v--${ads.verdict}`}>≈ {eur(Math.round(ads.cacAds))}</b>
          </div>
          <div
            class="cp-ad-bar"
            role="img"
            aria-label={`Coste por cliente con anuncios, ${eur(Math.round(ads.cacAds))}, frente al máximo sano, ${eur(ads.maxCac)}`}
          >
            <i class={`cp-v-bg--${ads.verdict}`} style={{ width: `${width.toFixed(0)}%` }} />
            <span class="cp-ad-thr" />
          </div>
          <p class="fine">
            La marca señala el máximo sano: {eur(ads.maxCac)} (un tercio de lo que vale un cliente, ≈{' '}
            {eur(flow.rep.econ.ltv)}). {verdict}
            {ads.cacLo < ads.cacAds * 0.9 &&
              ` Con reseñas y recomendaciones bajaría a ≈ ${eur(Math.round(ads.cacLo))}.`}{' '}
            Se supone que {formatNumber(ads.leadCust, 0)} de cada 100 registros acaban pagando.
          </p>
        </div>
      </div>
    </div>
  );
}

export function MarketCard({
  flow,
  onChange,
  onReset,
}: {
  readonly flow: Flow;
  readonly onChange: (change: MarketAdjust) => void;
  readonly onReset: () => void;
}) {
  return (
    <div class="cp-area">
      <section class="cp-block" aria-labelledby="cp-fun-t">
        <div class="cp-card-h">
          <h4 id="cp-fun-t">De todo el mercado a tus primeros clientes</h4>
          <span class="cp-tag">{flow.rep.sector.label}</span>
        </div>
        <MarketFunnel flow={flow} />
        <MarketSliders flow={flow} onChange={onChange} onReset={onReset} />
      </section>
      <section class="cp-block" aria-labelledby="cp-fx-t">
        <h4 id="cp-fx-t">Cifras del sector</h4>
        <SectorFacts flow={flow} />
      </section>
      <section class="cp-block" aria-labelledby="cp-kp-t">
        <h4 id="cp-kp-t">Cómo se mueve el mercado</h4>
        <MarketMoves flow={flow} />
      </section>
      <section class="cp-block" aria-labelledby="cp-ad-t">
        <h4 id="cp-ad-t">Búsquedas y coste de captación</h4>
        <p class="fine">
          Aquí es donde menos datos abiertos hay: lo que no está publicado va marcado como estimado, con su
          método.
        </p>
        <Acquisition flow={flow} />
      </section>
    </div>
  );
}
