/** Hueco gris mientras algo carga, para que la pantalla no salte. */
export function Skeleton({
  lines = 3,
  label = 'Cargando…',
}: {
  readonly lines?: number;
  readonly label?: string;
}) {
  return (
    <div class="skeleton" role="status" aria-busy="true">
      <span class="sr-only">{label}</span>
      <span class="skeleton-block skeleton-block--title" aria-hidden="true" />
      {Array.from({ length: lines }, (_, i) => (
        <span key={i} class="skeleton-block" aria-hidden="true" />
      ))}
    </div>
  );
}
