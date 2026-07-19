import { createApp, watch } from "vue";
import App from "./web/App.vue";
import * as I18n from "./web/i18n";
import * as Data from "./assets/data";
import { initConfig, AppConfig } from "./web/Config";
import { Host } from "./web/background/IPC";

function setBootStatus(message: string) {
  const status = document.querySelector<HTMLElement>("#gfn-boot-status");
  if (status) status.textContent = message;
}

function showBootError(error: unknown) {
  const root = document.querySelector<HTMLElement>("#gfn-boot");
  const retry = document.querySelector<HTMLButtonElement>("#gfn-boot-retry");
  if (root) root.dataset.error = "true";
  setBootStatus(
    `Startup failed: ${error instanceof Error ? error.message : String(error)}`,
  );
  retry?.addEventListener("click", () => window.location.reload(), { once: true });
}

async function bootstrap() {
  setBootStatus("Connecting to the local screenshot service…");
  await Host.init();
  setBootStatus("Loading local settings…");
  await initConfig();

  setBootStatus("Preparing item and trade data…");
  const [i18nPlugin] = await Promise.all([
    I18n.init(AppConfig().language),
    Data.init(AppConfig().language),
  ]);

  watch(
    () => AppConfig().language,
    async () => {
      await Data.loadForLang(AppConfig().language);
      await I18n.loadLang(AppConfig().language);
    },
  );

  const app = createApp(App);
  app.use(i18nPlugin);
  app.mount("#app");
  if (import.meta.env.DEV) {
    app.config.performance = true;
    console.error("DEV MODE");
  }
}

bootstrap().catch(showBootError);
