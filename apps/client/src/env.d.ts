// apps/client/src/env.d.ts
/// <reference types="vite/client" />

// This declares the type for .vue files, so TypeScript doesn't complain about importing them.
declare module "*.vue" {
  import type { DefineComponent } from "vue";
  const component: DefineComponent<{}, {}, any>;
  export default component;
}

// Declare module for @tailwindcss/vite to help TypeScript resolve .d.mts files
declare module "@tailwindcss/vite" {
  import type { Plugin } from "vite";

  interface PluginOptions {
    /**
     * Optimize and minify the output CSS.
     */
    optimize?:
      | boolean
      | {
          minify?: boolean;
        };
  }

  export default function tailwindcss(opts?: PluginOptions): Plugin[];
}
