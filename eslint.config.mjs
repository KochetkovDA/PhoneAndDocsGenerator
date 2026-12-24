import withNuxt from './.nuxt/eslint.config.mjs'
import prettier from 'eslint-config-prettier/flat'

export default withNuxt(
  { ignores: ['dist/**', '.output/**', '.nuxt/**', '.cache/**', 'release/**'] },
  {
    rules: {
      'prefer-const': 'error',
      'no-duplicate-imports': 'error',
      curly: ['error', 'multi-line'],
      'padding-line-between-statements': [
        'error',
        { blankLine: 'always', prev: '*', next: 'function' },
        { blankLine: 'always', prev: 'function', next: '*' },
      ],
    },
  },
  {
    files: ['**/*.ts', '**/*.vue'],
    rules: {
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
    },
  },
  prettier,
)
