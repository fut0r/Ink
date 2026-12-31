import svelte from 'eslint-plugin-svelte';

export default [
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      'dist-pages/**',
      '**/.astro/**',
      '**/build/**',
      'apps/desktop/src-tauri/target/**',
      'assets/screenshots/**',
      'package-lock.json',
      'apps/app/public/sw.js',
    ],
  },
  ...svelte.configs['flat/recommended'],
  {
    files: ['**/*.js', '**/*.mjs'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
    },
    rules: {
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
      'no-undef': 'off',
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'prefer-const': 'warn',
    },
  },
  {
    files: ['**/*.svelte'],
    rules: {
      'svelte/no-at-html-tags': 'off',
      'svelte/require-each-key': 'warn',
    },
  },
];
