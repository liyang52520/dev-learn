import js from '@eslint/js'
import reactHooks from 'eslint-plugin-react-hooks'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'src/types'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      // 这里的 setState 都发生在「异步读接口后」或「外部系统同步」，
      // 不是渲染期派生状态；这条规则会把正常的数据加载误判成级联渲染。
      'react-hooks/set-state-in-effect': 'off',
      'max-lines': ['error', { max: 300, skipBlankLines: true, skipComments: true }],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    // 纯扩展名数据清单（近千项），按字母硬切只会增加检索成本；
    // backend/scripts/check_structure.py 里也登记了同一条豁免。
    files: ['src/features/chat/services/uploadExts/extensions.ts'],
    rules: { 'max-lines': 'off' },
  },
)
