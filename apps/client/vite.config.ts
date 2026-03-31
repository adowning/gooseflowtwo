import tailwindcss from "@tailwindcss/vite";
import vue from "@vitejs/plugin-vue";
import path from "path";
import AutoImport from "unplugin-auto-import/vite";
import Components from "unplugin-vue-components/vite";
import { defineConfig, type Plugin } from "vite";
import { nodePolyfills } from "vite-plugin-node-polyfills";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    nodePolyfills() as Plugin,
    vue({
      template: {
        compilerOptions: {
          isCustomElement: (tag) => tag === "iconify-icon",
        },
      },
    }) as Plugin,
    tailwindcss() as Plugin,

    AutoImport({
      imports: ["vue", "vue-router", "pinia"],

      dts: "src/types/auto/auto-imports.d.ts",
      // dirs: ['src/composables', 'src/stores'],
      eslintrc: {
        enabled: true,
        globalsPropValue: true,
      },
      include: [/\.[tj]sx?$/, /\.vue$/, /\.vue\?vue/],
      dirs: ["src/composables", "src/stores"],
      // dirs: [
      //   "./composables", // only root modules
      //   "./composables/**", // all nested modules
      //   // ...
      //   "stores",
      //   // {
      //   //   glob: './hooks',
      //   //   types: true // enable import the types
      //   // },
      //   {
      //     glob: "./composables",
      //     types: false, // If top level dirsScanOptions.types importing enabled, just only disable this directory
      //   },
      //   // ...
      // ],
    }) as Plugin,
    // AppLoading('loading.html'),

    // 自动按需导入组件
    Components({
      dts: "src/types/auto/components.d.ts",
      extensions: ["vue"],
      include: [/\.vue$/, /\.vue\?vue/],
      resolvers: [
        // RekaResolver({
        //   prefix: '' // use the prefix option to add Prefix to the imported components
        // })
      ],
    }) as Plugin,
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "#": path.resolve(__dirname, "../"),
      "@cashflow/api": path.resolve(__dirname, "../../packages/api/client.exports.ts"),
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/rpc": {
        target: "http://localhost:3000",
        changeOrigin: true,
      },
      "/hacksaw": {
        target: "http://localhost:3000/",
        changeOrigin: true,
        // rewrite: (path) => path.replace(/^\/hacksaw/, ""),
      },
      "/api-reference/redtiger": {
        target: "http://localhost:3000",
        changeOrigin: true,
        // rewrite: (path) => path.replace(/^\/hacksaw/, ""),
      },
      "/api": {
        target: "http://localhost:3000",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
      "/public": {
        target: "http://localhost:3000",
        changeOrigin: true,
      },
      "/relaxPatch.js": {
        target: "http://localhost:3000",
        changeOrigin: true,
        // rewrite: () => '/public/relaxPatch.js'
      },

      "/ws": {
        target: "ws://localhost:3000",
        ws: true,
      },
    },
    allowedHosts: [
      "localhost",
      "127.0.0.1",
      "0.0.0.0",
      "localhost:5173",
      "127.0.0.1:5173",
      "app.cashflowcasino.com",
      "https://cashflow-production.fly.dev",
      "https://prod.cashflowcasino.com",
      "https://app.cashflowcasino.com",
    ],
    watch: {
      ignored: ["**/node_modules/**", "**/.git/**"],
    },
  },
  optimizeDeps: {
    exclude: ["bun", "drizzle-orm/bun-sql"],
  },
  build: {
    rollupOptions: {
      external: ["bun", "drizzle-orm/bun-sql"],
    },
  },
});
