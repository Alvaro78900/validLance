/**
 * Tu proyecto: tu idea tal como se la contaste a Astro, y el estado de tus datos.
 */
import { navigate } from '../app/navigation';
import { classicUrl } from '../app/router';
import { formatDateTime, plural } from '../lib/format';
import { modelLabel } from '../lib/models';
import { bringClassicChanges, classicChanged, legacyMeta, project, status } from '../state/store';
import { Icon } from '../ui/Icon';
import { InstallCard } from '../ui/Install';
import { Skeleton } from '../ui/Skeleton';

function ProjectCard() {
  const p = project.value;
  if (p === null) {
    return (
      <section class="card card--hero" aria-labelledby="proj-empty">
        <p class="eyebrow">Empieza aquí</p>
        <h2 id="proj-empty" class="hero-title">
          Aún no has contado tu idea
        </h2>
        <p class="muted">
          Astro la analiza contigo y desde ahí se arma tu proyecto. Por ahora se hace en la versión clásica;
          en cuanto vuelvas aquí, la verás.
        </p>
        <a class="btn btn--primary" href={classicUrl()}>
          Contar mi idea a Astro <Icon name="external" size={18} />
        </a>
      </section>
    );
  }
  const model = modelLabel(p.modelId);
  return (
    <section class="card card--hero" aria-labelledby="proj-name">
      <p class="eyebrow">Tu idea, según el análisis de Astro</p>
      <h2 id="proj-name" class="hero-title">
        {p.name || 'Tu idea'}
      </h2>
      {p.pitch && <p class="pitch">{p.pitch}</p>}
      <dl class="facts">
        {p.audience && (
          <div>
            <dt>Para quién</dt>
            <dd>{p.audience}</dd>
          </div>
        )}
        {model && (
          <div>
            <dt>Modelo de negocio</dt>
            <dd>{model}</dd>
          </div>
        )}
        {p.ownerName && (
          <div>
            <dt>Emprendedor/a</dt>
            <dd>{p.ownerName}</dd>
          </div>
        )}
      </dl>
    </section>
  );
}

function ClassicChangedCard() {
  if (!classicChanged.value) return null;
  return (
    <section class="card card--accent" aria-labelledby="changed-title">
      <h2 id="changed-title" class="card-title">
        Tienes cambios en la versión clásica
      </h2>
      <p class="muted">
        Has seguido usando la versión clásica. ¿Traigo esos cambios aquí? Antes guardo una copia.
      </p>
      <button type="button" class="btn btn--primary" onClick={() => void bringClassicChanges()}>
        <Icon name="refresh" /> Traer cambios
      </button>
    </section>
  );
}

function DataCard() {
  const meta = legacyMeta.value;
  return (
    <section class="card" aria-labelledby="data-title">
      <div class="card-row">
        <h2 id="data-title" class="card-title">
          <Icon name="lock" size={18} /> Tus datos, en tu dispositivo
        </h2>
      </div>
      {status.value === 'memory' ? (
        <p class="muted">
          Este navegador no deja guardar datos ahora mismo (¿modo privado?). Puedes mirar, pero no se guardará
          nada nuevo.
        </p>
      ) : meta ? (
        <p class="muted">
          He copiado {plural(meta.keyCount, 'dato', 'datos')} de la versión clásica el{' '}
          {formatDateTime(meta.importedAt)}. La versión clásica sigue igual.
        </p>
      ) : (
        <p class="muted">No salen de aquí. Puedes exportarlos a un archivo cuando quieras.</p>
      )}
      <a
        class="text-link"
        href="#/ajustes"
        onClick={(event) => {
          event.preventDefault();
          navigate({ kind: 'ajustes' });
        }}
      >
        Exportar, importar o borrar <Icon name="chevron" size={16} />
      </a>
    </section>
  );
}

export function ProyectoSection() {
  return (
    <div class="section-inner">
      {status.value === 'loading' ? <Skeleton lines={4} label="Cargando tu proyecto…" /> : <ProjectCard />}
      <ClassicChangedCard />
      {status.value !== 'loading' && <DataCard />}
      <p class="note" hidden={status.value === 'loading'}>
        Estás en la <strong>versión nueva</strong>, que se está construyendo por partes. Lo que aún no está
        aquí lo tienes en la{' '}
        <a class="text-link" href={classicUrl('hub')}>
          versión clásica
        </a>
        .
      </p>
      {/* Al final: el navegador puede ofrecer instalar un rato después, y así no empuja nada hacia abajo. */}
      <InstallCard />
    </div>
  );
}
