import "iconify-icon";

import { createApp } from "vue";

import App from "./App.vue";
import "./assets/main.css";
import { router } from "./router";
import { setupStore } from "./stores";

const app = createApp(App);
setupStore(app).then(() => {
  app.use(router);
  app.mount("#app");
});
