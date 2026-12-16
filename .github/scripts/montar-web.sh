#!/usr/bin/env bash
# Junta la versión clásica (en la raíz) y la nueva (en /nueva/) en una carpeta lista para GitHub Pages.
# Uso: bash .github/scripts/montar-web.sh [carpeta]   (antes: cd app && npm run build)
set -euo pipefail
OUT="${1:-_site}"
cd "$(dirname "$0")/../.."
[ -f app/dist/index.html ] || { echo "Falta app/dist: ejecuta antes «cd app && npm run build»" >&2; exit 1; }
rm -rf "$OUT"
mkdir -p "$OUT"
# Versión clásica: los archivos de la raíz que están en git (sin código de desarrollo).
git ls-files -z -- ':(top)*' ':!:*/*' | while IFS= read -r -d '' f; do cp "$f" "$OUT/"; done
[ -d datos ] && cp -r datos "$OUT/datos"
# Versión nueva.
cp -r app/dist "$OUT/nueva"
rm -f "$OUT"/nueva/*.map "$OUT"/nueva/assets/*.map
touch "$OUT/.nojekyll"
echo "Montado en $OUT: $(find "$OUT" -type f | wc -l) archivos"
