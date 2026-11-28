const eslint = require('@eslint/js');
const nextEslint = require('@eslint/next/js');

module.exports = [
  eslint.configs.recommended,
  ...nextEslint.configs.recommended,
  ...nextEslint.configs['compiler-recommended'],
  {
    files: ['**/*.{js,ts,jsx,tsx}'],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: 'module',
      rules: {
        'no-unused-vars': 'warn',
        'no-restricted-syntax': ['error', 'LabeledStatement'],
        'no-console': ['error', { allow: ['warn', 'error'] }],
      },
    },
  },
  ignores: ['.next/', 'node_modules/'],
];