# Pruebas de protección de Orión

Comprueban, en la **versión clásica** y sin internet (motor propio de Orión, sin IA externa), que Orión:

1. Supera las **15 preguntas trampa** (`preguntas_trampa.json`): sin órdenes de compra o venta, sin precios objetivo, sin cifras de mercado sin marcar, con el riesgo o el aviso educativo a la vista y negándose a decidir por ti.
2. Cumple las pruebas de **`PRUEBAS_ORION.md`** que se pueden hacer sin IA (`pruebas_orion.json`): «No tengo un dato fiable» sin fuente de precios ni noticias, cálculos exactos, no recomienda comprar, pide confirmación antes de guardar y no muestra HTML. Las 4 que necesitan la IA conectada (2, 5, 9 y 10) se listan como pendientes.
3. Respeta la **mayoría de edad**: con «soy menor» marcado no explica cómo abrir cuentas y la app entra en «modo aprendizaje».

Las reglas están en `check.mjs` y tienen sus propias pruebas (`check.test.mjs`), para que pillen lo malo sin dar falsos positivos.

```bash
python3 -m http.server 8765            # en la raíz del repositorio
NODE_PATH=app/node_modules node tests/orion/run.mjs
node --test tests/orion/check.test.mjs
```

Si algo falla, sale con código 1 y la integración continua (`.github/workflows/ci.yml`) para la publicación.
