import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig([
  globalIgnores(['dist', 'dist-singlefile']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
    ],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
  },
  {
    files: [
      'src/hooks/useActiveTimer.ts',
      'src/components/RoundScoreDialog.tsx',
      'src/components/SettingsDialog.tsx',
    ],
    rules: {
      // Standard React 19 (non-Compiler) setup: scope disable to existing prop-driven
      // dialog draft resets and timer clock sync effects so new code stays checked.
      'react-hooks/set-state-in-effect': 'off',
    },
  },
]);
