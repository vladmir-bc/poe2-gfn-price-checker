<template>
  <div class="p-2 flex flex-col h-full items-center">
    <div class="flex flex-col items-center p-2 mb-4">
      <img class="w-12 h-12" src="/images/jeweler.png" />
      <p class="text-base">PoE2 GFN Price Checker</p>
      <p class="">{{ t("app.version", [version]) }}</p>
      <div class="flex gap-2">
        <a
          class="border-b"
          :href="updatePolicy.releaseUrl"
          target="_blank"
          rel="noopener noreferrer"
          >{{ t("app.release_notes") }}</a
        >
        <a
          class="border-b"
          href="https://github.com/vladmir-bc/poe2-gfn-price-checker/issues"
          target="_blank"
          rel="noopener noreferrer"
          >{{ t("app.report_bug") }}</a
        >
      </div>
    </div>
    <div class="w-80 rounded border border-emerald-500/20 bg-emerald-950/20 p-3">
      <p class="font-semibold text-emerald-200">{{ updatePolicy.title }}</p>
      <p class="mt-1 text-sm text-gray-400">{{ updatePolicy.description }}</p>
      <a
        class="btn mt-3 block w-full text-center"
        :href="updatePolicy.releaseUrl"
        target="_blank"
        rel="noopener noreferrer"
      >{{ updatePolicy.actionLabel }}</a>
    </div>
    <div class="text-center mt-auto py-8 text-sm text-gray-500">
      Screenshots stay on this Mac. Trade searches use the official Path of Exile service.
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import { useI18n } from "vue-i18n";
import { Host } from "@/web/background/IPC";
import { MANUAL_UPDATE_POLICY } from "./update-policy";

export default defineComponent({
  name: "settings.about",
  inheritAttrs: false,
  setup() {
    const { t } = useI18n();

    return {
      t,
      updatePolicy: MANUAL_UPDATE_POLICY,
      version: Host.version,
    };
  },
});
</script>
