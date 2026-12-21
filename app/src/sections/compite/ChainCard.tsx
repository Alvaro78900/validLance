/**
 * «Riesgos y estrategia» (`We()` de la clásica): riesgos → estrategia → recomendaciones, con estrellas
 * para marcar tus prioridades. Debajo, «Ponlo a prueba»: propuestas para diferenciarte que puedes
 * aplicar y ver cómo cambia la puntuación (`t()` de la clásica; sin el gráfico del lienzo).
 */
import type { ComponentChildren } from 'preact';
import { useMemo, useState } from 'preact/hooks';
import { withAdopt, type Analysis } from '../../domain/compite/analyze';
import { chainEdges, linkedNodes, recNode, strategyNode } from '../../domain/compite/chainLinks';
import type { Flow, FlowRecommendation } from '../../domain/compite/market';
import { formatEuros } from '../../lib/format';
import { Icon } from '../../ui/Icon';
import { SectionLink } from '../../ui/SectionLink';

type Flags = Readonly<Record<string, boolean>>;

interface Props {
  readonly flow: Flow;
  readonly star: Flags;
  readonly adopt: Flags;
  readonly onStar: (id: string) => void;
  /** `done` es el aviso con la viabilidad de antes y la de después. */
  readonly onAdopt: (id: string, done: string) => void;
  /** Lleva a una fase del plan, abriéndola. */
  readonly onPhase: (phase: string) => void;
  /** «Abrir Compite» de una recomendación: el mapa de competidores. */
  readonly onMap: () => void;
}

const SEV = ['', 'Bajo', 'Medio', 'Alto'] as const;
const SEV_TONE = ['', 'ok', 'warn', 'risk'] as const;
const IMPACT = ['', 'bajo', 'medio', 'alto'] as const;
const MODULE: Readonly<Record<string, string>> = {
  valida: 'Valida',
  genera: 'Genera',
  lanza: 'Lanza',
  compite: 'Compite',
  bo: 'Propuestas',
};

const weeksText = (w0: number, w1: number): string =>
  w1 > w0 ? `Semanas ${String(w0)}–${String(w1)}` : `Semana ${String(w0)}`;

function ChainNode({
  id,
  kind,
  tone,
  open,
  lit,
  head,
  extra,
  via,
  onToggle,
  onLight,
  children,
}: {
  readonly id: string;
  readonly kind: 'rk' | 'st' | 'rc';
  readonly tone?: string;
  readonly open: boolean;
  readonly lit: 'on' | 'dim' | '';
  readonly head: ComponentChildren;
  readonly extra?: ComponentChildren;
  readonly via: ComponentChildren;
  readonly onToggle: () => void;
  readonly onLight: (id: string | null) => void;
  readonly children: ComponentChildren;
}) {
  return (
    <div
      class={`cp-nd cp-nd--${kind}${tone ? ` ${tone}` : ''}${lit ? ` is-${lit}` : ''}`}
      onPointerEnter={() => {
        onLight(id);
      }}
      onPointerLeave={() => {
        onLight(null);
      }}
      onFocusIn={() => {
        onLight(id);
      }}
      onFocusOut={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) onLight(null);
      }}
    >
      <div class="cp-nd-row">
        <button
          type="button"
          class="cp-nd-h"
          aria-expanded={open}
          aria-controls={`cp-nd-${id}`}
          onClick={onToggle}
        >
          {head}
          <span class="cp-nd-plus" aria-hidden="true">
            <Icon name="plus" size={16} />
          </span>
        </button>
        {extra}
      </div>
      <div class="cp-nd-b" id={`cp-nd-${id}`} hidden={!open}>
        {open && children}
        <p class="cp-nd-via">{via}</p>
      </div>
    </div>
  );
}

function Impact({ n }: { readonly n: number }) {
  return (
    <span class="cp-imp" role="img" aria-label={`Impacto ${IMPACT[n] ?? ''}`}>
      {[1, 2, 3].map((i) => (
        <i key={i} class={i <= n ? 'on' : ''} />
      ))}
    </span>
  );
}

function ModuleLink({
  mod,
  label,
  onMap,
}: {
  readonly mod: string;
  readonly label?: string;
  readonly onMap: () => void;
}) {
  const text = label ?? (mod === 'bo' ? 'Ir a las propuestas' : `Abrir ${MODULE[mod] ?? mod}`);
  if (mod === 'bo' || mod === 'compite') {
    return (
      <button
        type="button"
        class="btn btn--small btn--ghost"
        onClick={() => {
          if (mod === 'compite') onMap();
          else document.getElementById('cp-bo')?.scrollIntoView({ block: 'start' });
        }}
      >
        {text} <Icon name="chevron" size={16} />
      </button>
    );
  }
  return (
    <SectionLink section={mod} class="btn btn--small btn--ghost">
      {text}
    </SectionLink>
  );
}

function RecBody({
  rec,
  onPhase,
  onMap,
}: {
  readonly rec: FlowRecommendation;
  readonly onPhase: (phase: string) => void;
  readonly onMap: () => void;
}) {
  const ms = rec.msObj ?? [];
  return (
    <>
      <p>{rec.why}</p>
      <ul class="cp-nd-ul">
        {rec.how.map((h) => (
          <li key={h}>{h}</li>
        ))}
      </ul>
      <div class="cp-nd-m">
        <span class={`cp-tag${rec.pri.cls ? ` cp-tag--${rec.pri.cls}` : ''}`}>{rec.pri.l}</span>
        <span class="cp-tag">
          Impacto <Impact n={rec.imp} />
        </span>
        {rec.mod && <ModuleLink mod={rec.mod} onMap={onMap} />}
      </div>
      {ms.length > 0 && (
        <div class="cp-nd-w">
          <span class="muted">Se ejecuta en:</span>
          {ms.slice(0, 3).map((m) => (
            <button
              key={m.id}
              type="button"
              class="chip"
              onClick={() => {
                if (m.ph) onPhase(m.ph);
              }}
            >
              <Icon name="clock" size={14} /> {weeksText(m.w0, m.w1)}
            </button>
          ))}
        </div>
      )}
    </>
  );
}

const PROP_TONE: Readonly<Record<string, string>> = { crear: 'gold', aumentar: 'acc' };

/** «Ponlo a prueba: propuestas para diferenciarte» (`t()` de la clásica). */
function Proposals({
  rep,
  adopt,
  onAdopt,
}: {
  readonly rep: Analysis;
  readonly adopt: Flags;
  readonly onAdopt: (id: string, done: string) => void;
}) {
  const now = withAdopt(rep, adopt);
  const unique = rep.props.filter((p) => adopt[p.id] || p.have);
  return (
    <section class="cp-bo" id="cp-bo" aria-labelledby="cp-bo-t">
      <h4 id="cp-bo-t" class="cp-sub-t">
        Ponlo a prueba: propuestas para diferenciarte
      </h4>
      <p class="fine">
        Cada propuesta crea valor donde casi nadie compite. Elige las que encajan contigo: al aplicarlas, la
        puntuación de arriba se recalcula.
      </p>
      <div class="cp-uv-w">
        <p class="cp-sub-t">Tus puntos de valor único</p>
        <ul class="cp-uv">
          {unique.length ? (
            unique.map((p) => (
              <li key={p.id}>
                <Icon name="star" size={16} />
                <span>{p.unique}</span>
              </li>
            ))
          ) : (
            <li class="muted">Aplica una propuesta para ver aquí tus puntos de valor único.</li>
          )}
        </ul>
      </div>
      <div class="cp-pps">
        {rep.props.map((p) => {
          const on = !!adopt[p.id];
          return (
            <article key={p.id} class={`cp-pp${on ? ' is-on' : ''}${p.have ? ' is-have' : ''}`}>
              <div class="cp-pp-h">
                <span class={`cp-tag${PROP_TONE[p.type] ? ` cp-tag--${PROP_TONE[p.type] ?? ''}` : ''}`}>
                  {p.tl}
                </span>
                {p.have ? (
                  <span class="cp-tag cp-tag--ok">
                    <Icon name="check" size={14} /> Ya lo incluyes
                  </span>
                ) : (
                  <span
                    class="cp-tag cp-tag--ok"
                    title={`Si la aplicas sola: +${String(p.gain ?? 0)} puntos`}
                  >
                    +{p.gain ?? 0} pts
                  </span>
                )}
              </div>
              <h5>{p.title}</h5>
              <p class="muted">{p.why}</p>
              <p>
                <b>Cómo:</b> {p.how}
              </p>
              <p class="cp-pp-u">
                <Icon name="star" size={16} />
                <span>«{p.unique}»</span>
              </p>
              <div class="cp-tags">
                <span class="cp-tag">
                  <Icon name="clock" size={14} /> ≈ {p.weeks} {p.weeks === 1 ? 'semana' : 'semanas'}
                </span>
                {rep.budget > 0 && (
                  <span class="cp-tag">
                    <Icon name="euro" size={14} /> ≈ {formatEuros(p.cost)}
                  </span>
                )}
              </div>
              {!p.have && (
                <button
                  type="button"
                  class={`btn btn--small${on ? ' btn--primary' : ''}`}
                  aria-pressed={on}
                  onClick={() => {
                    const next = on
                      ? Object.fromEntries(Object.entries(adopt).filter(([id]) => id !== p.id))
                      : { ...adopt, [p.id]: true };
                    const after = withAdopt(rep, next).viab;
                    onAdopt(
                      p.id,
                      on
                        ? `Propuesta retirada: la viabilidad vuelve a ${String(after)}`
                        : `Propuesta aplicada: la viabilidad pasa de ${String(now.viab)} a ${String(after)}`,
                    );
                  }}
                >
                  <Icon name={on ? 'check' : 'plus'} size={16} />{' '}
                  {on ? 'Aplicada a mi estrategia' : 'Aplicar a mi estrategia'}
                </button>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

export function ChainCard({ flow, star, adopt, onStar, onAdopt, onPhase, onMap }: Props) {
  const chain = flow.chain;
  const [open, setOpen] = useState<Readonly<Record<string, boolean>>>({});
  const [light, setLight] = useState<string | null>(null);
  const edges = useMemo(() => chainEdges(chain), [chain]);
  const lit = light ? linkedNodes(edges, light) : null;
  const litOf = (id: string): 'on' | 'dim' | '' => (lit ? (lit.has(id) ? 'on' : 'dim') : '');
  const toggle = (id: string) => {
    setOpen((o) => ({ ...o, [id]: !o[id] }));
  };
  const stratName = Object.fromEntries(chain.strats.map((s) => [s.id, s.t]));
  const stars = Object.keys(star).length;
  const common = { onLight: setLight };
  return (
    <div class="cp-chain-w">
      <p class="cp-chain-top">
        <span class={`cp-tag${stars >= 3 ? ' cp-tag--ok' : ''}`}>
          <Icon name="star" size={14} /> {stars} de 3 prioridades marcadas
        </span>
        <span class="fine">Marca con la estrella lo que vas a hacer primero.</span>
      </p>
      <div class="cp-chain">
        <div class="cp-ch-col">
          <h4 class="cp-ch-h">
            Riesgos<small>Lo que puede salir mal</small>
          </h4>
          {chain.risks.map((r) => {
            const id = r.id ?? '';
            const sev = r.sev ?? 1;
            return (
              <ChainNode
                key={id}
                id={id}
                kind="rk"
                tone={`sev${String(sev)}`}
                open={!!open[id]}
                lit={litOf(id)}
                {...common}
                onToggle={() => {
                  toggle(id);
                }}
                head={
                  <>
                    <span class="cp-nd-i">
                      <Icon name="alert" size={16} />
                    </span>
                    <span class="cp-nd-t">
                      <b>{r.title}</b>
                    </span>
                    <span class={`cp-tag cp-tag--${SEV_TONE[sev] ?? 'ok'}`}>{SEV[sev]}</span>
                  </>
                }
                via={
                  <>
                    Se atiende con: <b>{stratName[r.strat]}</b>
                  </>
                }
              >
                <p>{r.text}</p>
                <p>
                  <span class="muted">Cómo reducirlo:</span> {r.fix}
                </p>
              </ChainNode>
            );
          })}
        </div>
        <div class="cp-ch-col">
          <h4 class="cp-ch-h">
            Estrategia<small>Cómo lo afrontas</small>
          </h4>
          {chain.strats.map((s) => {
            const id = strategyNode(s.id);
            return (
              <ChainNode
                key={id}
                id={id}
                kind="st"
                open={!!open[id]}
                lit={litOf(id)}
                {...common}
                onToggle={() => {
                  toggle(id);
                }}
                head={
                  <>
                    <span class="cp-nd-i">
                      <Icon name="bulb" size={16} />
                    </span>
                    <span class="cp-nd-t">
                      <b>{s.t}</b>
                    </span>
                  </>
                }
                via={`Frente a ${String(s.risks.length)} ${s.risks.length === 1 ? 'riesgo' : 'riesgos'} · ${String(s.recs.length)} ${s.recs.length === 1 ? 'recomendación' : 'recomendaciones'}`}
              >
                <p>{s.d}</p>
                {s.id === 'dif' && (
                  <p>
                    <ModuleLink mod="bo" label="Ver propuestas de diferenciación" onMap={onMap} />
                  </p>
                )}
              </ChainNode>
            );
          })}
        </div>
        <div class="cp-ch-col">
          <h4 class="cp-ch-h">
            Recomendaciones<small>Qué hacer, en orden</small>
          </h4>
          {chain.recs.map((r) => {
            const id = recNode(r.id);
            const on = !!star[r.id];
            return (
              <ChainNode
                key={id}
                id={id}
                kind="rc"
                tone={on ? 'pin' : ''}
                open={!!open[id]}
                lit={litOf(id)}
                {...common}
                onToggle={() => {
                  toggle(id);
                }}
                head={
                  <>
                    <span class="cp-nd-i tnum">{r.n}</span>
                    <span class="cp-nd-t">
                      <b>{r.t}</b>
                      <small>
                        {r.eff} · {r.tag}
                      </small>
                    </span>
                  </>
                }
                extra={
                  <button
                    type="button"
                    class="cp-star"
                    aria-pressed={on}
                    aria-label={`${on ? 'Quitar de prioridades' : 'Marcar como prioridad'}: ${r.t}`}
                    title={on ? 'Prioridad marcada' : 'Marcar como prioridad'}
                    onClick={() => {
                      onStar(r.id);
                    }}
                  >
                    <Icon name="star" size={18} />
                  </button>
                }
                via={
                  <>
                    Viene de: <b>{stratName[r.strat ?? '']}</b>
                  </>
                }
              >
                <RecBody rec={r} onPhase={onPhase} onMap={onMap} />
              </ChainNode>
            );
          })}
        </div>
      </div>
      <Proposals rep={flow.rep} adopt={adopt} onAdopt={onAdopt} />
    </div>
  );
}
