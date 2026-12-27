import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import globals from 'globals';

export default tseslint.config(
  {
    ignores: [
      'dist',
      'dist-muestra',
      'node_modules',
      'test-results',
      'playwright-report',
      '.lighthouseci',
      'dev-dist',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      globals: { ...globals.browser },
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      // Nada de HTML metido a mano: todo se pinta con componentes (Preact escapa el texto solo).
      'no-restricted-properties': [
        'error',
        { property: 'innerHTML', message: 'Usa componentes: nunca innerHTML.' },
        { property: 'outerHTML', message: 'Usa componentes: nunca outerHTML.' },
        { property: 'insertAdjacentHTML', message: 'Usa componentes: nunca insertAdjacentHTML.' },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message: 'Prohibido: usa componentes.',
        },
        { selector: "CallExpression[callee.name='eval']", message: 'Prohibido eval.' },
        { selector: "NewExpression[callee.name='Function']", message: 'Prohibido new Function.' },
      ],
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
    },
  },
  {
    files: ['src/**/*.tsx'],
    plugins: { 'jsx-a11y': jsxA11y },
    rules: { ...jsxA11y.flatConfigs.recommended.rules },
  },
  {
    files: ['*.config.{js,ts}', 'scripts/**', 'peliculas/*.mjs', 'tests/e2e/**'],
    languageOptions: { globals: { ...globals.node } },
  },
  { files: ['**/*.js', '**/*.mjs'], ...tseslint.configs.disableTypeChecked },
);
