import js from "@eslint/js";
import { globalIgnores } from "eslint/config";
import pluginPrettierRecommended from "eslint-plugin-prettier/recommended";
import pluginVue from "eslint-plugin-vue";
import globals from "globals";
import { createRequire } from "module";
import tseslint from "typescript-eslint";

const require = createRequire(import.meta.url);
const autoImport = require("./.eslintrc-auto-import.json");

export default tseslint.config(
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...pluginVue.configs["flat/recommended"],
  pluginPrettierRecommended,
  {
    languageOptions: {
      parserOptions: {
        tsconfigRootDir: import.meta.dirname,
      },
      globals: {
        ...globals.node,
        ...globals.browser,
        ...autoImport.globals,
        Bun: "readonly",
      },
    },
  },
  {
    files: ["*.vue", "**/*.vue"],
    languageOptions: {
      parserOptions: {
        parser: tseslint.parser,
      },
    },
  },
  {
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
      "@typescript-eslint/no-explicit-any": "off",
      "prefer-const": "error",
      "no-var": "error",
      "no-unused-vars": "off",
      "canonical-class": "off",
      "vue/multi-word-component-names": "off",
      "vue/first-attribute-linebreak": "off",
      "prettier/prettier": "off",
      cssConflict: "warn",
    },
  },
  globalIgnores([
    "!node_modules/", // unignore `node_modules/` directory
    "node_modules/*", // ignore its content
    "**/drizzle/**",
    "./tests/**",
    "./scripts/**",
    "./artifacts/**",
    "./pools/**",
    "./plans/**",
    "./src/db/seed/**",
    "./src/types/auto/**",
  ]),
);
