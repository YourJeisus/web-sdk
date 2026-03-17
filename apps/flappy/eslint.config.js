import js from '@eslint/js';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';
import globals from 'globals';
import sveltePlugin from 'eslint-plugin-svelte';
import svelteParser from 'svelte-eslint-parser';

const sharedGlobals = {
	...globals.browser,
	...globals.node,
};

export default [
	{
		ignores: ['build/**', '.svelte-kit/**', 'node_modules/**'],
	},
	js.configs.recommended,
	...tsPlugin.configs['flat/recommended'],
	...sveltePlugin.configs['flat/recommended'],
	{
		files: ['**/*.{js,ts}'],
		languageOptions: {
			parser: tsParser,
			parserOptions: {
				ecmaVersion: 'latest',
				sourceType: 'module',
			},
			globals: sharedGlobals,
		},
	},
	{
		files: ['**/*.svelte'],
		languageOptions: {
			parser: svelteParser,
			parserOptions: {
				parser: tsParser,
				ecmaVersion: 'latest',
				extraFileExtensions: ['.svelte'],
				sourceType: 'module',
			},
			globals: sharedGlobals,
		},
	},
	{
		files: ['**/*.{js,ts,svelte}'],
		rules: {
			'no-console': 'off',
			'no-undef': 'off',
			'@typescript-eslint/no-explicit-any': 'off',
			'@typescript-eslint/no-unused-vars': 'off',
			'prefer-const': 'off',
			'svelte/prefer-svelte-reactivity': 'off',
			'svelte/require-each-key': 'off',
		},
	},
];
