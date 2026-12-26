/** Cabecera de cada parte del informe: número, nombre y un «?» que explica el método. */

export function Head({
  n,
  id,
  title,
  help,
}: {
  readonly n: number;
  readonly id: string;
  readonly title: string;
  readonly help: string;
}) {
  return (
    <header class="es-head">
      <span class="es-n" aria-hidden="true">
        {n}
      </span>
      <h3 id={id}>{title}</h3>
      <details class="es-help">
        <summary aria-label="¿Qué es esto?">?</summary>
        <p>{help}</p>
      </details>
    </header>
  );
}
