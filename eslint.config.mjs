import js from '@eslint/js';
import globals from 'globals';
export default [
  {
    ignores: [
      'data/**',
      'test-results/**',
      'vendor/**',
      'dist/**',
      'build/**',
      'public/app.js',
      'public/segment-worker.js',
    ],
  },
  js.configs.recommended,
  { files: ['src/**/*.js', 'public/join.js'], languageOptions: { globals: globals.browser } },
  { files: ['**/*.mjs', '**/*.cjs'], languageOptions: { globals: globals.node } },
  { files: ['tests/browser/**'], languageOptions: { globals: { ...globals.node, ...globals.browser } } },
  {
    rules: {
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-var': 'error',
      'no-duplicate-imports': 'error',
      eqeqeq: ['error', 'always', { null: 'ignore' }],
    },
  },
];
