<template>
  <div class="flex h-screen w-screen bg-[#07080a] text-gray-100 font-sans overflow-hidden">
    <standalone-sidebar
      :active-tab="activeTab"
      :tabs="tabs"
      @select="activeTab = $event"
    />

    <div class="flex-1 flex flex-col min-w-0 bg-[#07080a]">
      <standalone-header
        :title="currentTabName"
        :show-rates="activeTab === 'price-check'"
        :xchg-rate="xchgRate"
        :xchg-currency="xchgRateCurrency"
        :chaos-to-exalt="chaosToExalt"
        :annul-to-exalt="annulToExalt"
        :rates-loading="isNinjaLoading"
        :is-electron="isElectron"
        :is-logged-in="isLoggedIn"
        :league-id="leagueId"
        :leagues="tradeLeagues"
        @refresh-rates="forceLoad"
        @login="handleLoginClick"
        @select-league="selectLeague"
      />

      <main class="standalone-main flex-1 overflow-hidden relative flex flex-col p-3 xl:p-5">
        <div v-show="activeTab === 'price-check'" class="flex-1 flex flex-col gap-3 xl:gap-5 min-h-0">
          <gfn-capture-panel
            v-model="manualItemText"
            v-model:collapsed="isPasteCollapsed"
            :status="captureStatus"
            :status-class="captureStatusClass"
            :warning="captureWarning"
            :preview-url="capturePreviewUrl"
            @check="handleManualPaste"
          />

          <div class="flex-1 min-h-0 relative border border-[#191b22] rounded-2xl bg-[#0d0e12]/30 backdrop-blur-md overflow-hidden">
            <div v-show="!hasActivePriceCheck" class="absolute inset-0 flex flex-col items-center justify-center p-8 text-center select-none">
              <div class="w-16 h-16 rounded-full bg-violet-500/5 flex items-center justify-center mb-4 border border-violet-500/10">
                <i class="fas fa-search-dollar text-[#8b5cf6] text-2xl"></i>
              </div>
              <h3 class="text-sm font-semibold text-gray-300">No Item Checked Yet</h3>
              <p class="text-xs text-gray-500 max-w-xs mt-1.5 leading-relaxed">
                Hover an item in GeForce NOW and press Command+1. The screenshot is read locally on this Mac.
              </p>
            </div>

            <component
              v-show="hasActivePriceCheck"
              :is="priceCheckComponent"
              :config="priceCheckWidgetConfig"
            />
          </div>
        </div>

        <div v-show="activeTab === 'search'" class="flex-1 flex flex-col min-h-0 w-full relative">
          <component
            v-if="itemSearchWidgetConfig"
            :is="itemSearchComponent"
            :config="itemSearchWidgetConfig"
          />
        </div>
        <div v-show="activeTab === 'settings'" class="flex-1 flex flex-col min-h-0 w-full relative">
          <component
            v-if="settingsWidgetConfig"
            :is="settingsComponent"
            :config="settingsWidgetConfig"
          />
        </div>
      </main>
    </div>
  </div>
</template>

<script lang="ts">
import {
  defineComponent,
  ref,
  computed,
  provide,
  shallowRef,
  watch,
  onMounted,
  onUnmounted,
  nextTick
} from "vue";
import { registry } from "../overlay/widget-registry.js";
import { ItemCategory, ItemRarity, parseClipboard } from "@/parser";
import { ITEMS_ITERATOR, type BaseType } from "@/assets/data";
import { buildClipboardFromOcr } from "@/gfn/OcrItemBuilder";
import {
  shouldApplyCaptureStatus,
  type GfnCaptureStatus,
} from "@/gfn/capture-status";
import { AppConfig, saveConfig, pushHostConfig } from "@/web/Config";
import { Host } from "@/web/background/IPC";
import { useLeagues } from "@/web/background/Leagues";
import { usePoeninja } from "@/web/background/Prices";
import type { WidgetManager } from "../overlay/interfaces";
import GfnCapturePanel from "./GfnCapturePanel.vue";
import StandaloneHeader from "./StandaloneHeader.vue";
import StandaloneSidebar, { type StandaloneTab } from "./StandaloneSidebar.vue";

export default defineComponent({
  components: {
    GfnCapturePanel,
    StandaloneHeader,
    StandaloneSidebar,
  },
  setup() {
    // Run core background services
    const {
      xchgRate,
      xchgRateCurrency,
      forceLoad,
      isLoading: isNinjaLoading,
      chaosToExalt,
      annulToExalt,
    } = usePoeninja();
    const leagues = useLeagues();
    leagues.load();

    const tradeLeagues = computed(() => leagues.list.value);
    function selectLeague(id: string) {
      leagues.selectedId.value = id;
      saveConfig();
    }
    const captureStatus = ref<GfnCaptureStatus>({
      state: "watching",
      message: "Watching the GeForce NOW gallery…",
    });
    const captureWarning = ref("");
    const capturePreviewUrl = ref("");
    const captureStatusClass = computed(() => ({
      watching: "bg-teal-400 shadow-[0_0_8px_rgba(45,212,191,0.7)]",
      processing: "bg-violet-400 animate-pulse",
      ready: "bg-green-400 shadow-[0_0_8px_rgba(74,222,128,0.7)]",
      error: "bg-red-400 shadow-[0_0_8px_rgba(248,113,113,0.7)]",
    })[captureStatus.value.state]);
    let gfnCatalog: BaseType[] | undefined;

    function processIncomingItemText(text: string) {
      manualItemText.value = text;
      const parsed = parseClipboard(text);
      if (parsed.isOk()) {
        const item = parsed.value;
        const isUnidentifiedUnique = item.isUnidentified && item.rarity === ItemRarity.Unique;
        const isUnique = item.rarity === ItemRarity.Unique && !isUnidentifiedUnique;
        const isLineageSupport = item.category === ItemCategory.Gem && (item.info.icon?.includes('/Lineage') ?? false);
        const isListingsDisabled =
          item.category === ItemCategory.Currency ||
          isLineageSupport ||
          item.info.tradeTag != null ||
          isUnique;

        if (isListingsDisabled) {
          activeTab.value = "search";
          nextTick(() => {
            window.dispatchEvent(new CustomEvent("add-search-item", { detail: item }));
          });
          return;
        }
        activeTab.value = "price-check";
      }
      handleManualPaste();
    }

    Host.onEvent("MAIN->CLIENT::item-text", (event) => {
      if (!event.isManual && event.target === "price-check") {
        processIncomingItemText(event.clipboard);
      }
    });

    Host.onEvent("MAIN->CLIENT::gfn-capture-status", (status) => {
      if (!shouldApplyCaptureStatus(captureStatus.value, status)) return;
      captureStatus.value = status;
      if (status.state === "processing") captureWarning.value = "";
    });

    Host.onEvent("MAIN->CLIENT::gfn-ocr", (capture) => {
      capturePreviewUrl.value = `/gfn-screenshot?capture=${Date.now()}`;
      gfnCatalog ??= Array.from(ITEMS_ITERATOR('"namespace":'));
      const result = buildClipboardFromOcr(capture.lines, gfnCatalog);
      if (!result.ok) {
        captureStatus.value = { state: "error", message: result.error };
        captureWarning.value = "Open OCR review, correct the item header, then press CHECK.";
        manualItemText.value = result.rawText;
        isPasteCollapsed.value = false;
        activeTab.value = "price-check";
        return;
      }

      captureStatus.value = {
        state: "ready",
        message: `${result.itemName} · ${Math.round(result.confidence * 100)}% OCR confidence`,
      };
      captureWarning.value = result.warnings.join(" ");
      processIncomingItemText(result.clipboard);
    });

    // Tabs setup
    const activeTab = ref("price-check");

    const handleTabChange = (e: Event) => {
      const targetTab = (e as CustomEvent).detail;
      if (targetTab) {
        activeTab.value = targetTab;
      }
    };
    window.addEventListener("change-tab", handleTabChange);
    onUnmounted(() => {
      window.removeEventListener("change-tab", handleTabChange);
    });
    const tabs: StandaloneTab[] = [
      { id: "price-check", name: "Price Check", icon: "fas fa-search-dollar" },
      { id: "search", name: "Item Search", icon: "fas fa-search" },
      { id: "settings", name: "Settings", icon: "fas fa-cog" },
    ];

    const currentTabName = computed(() => {
      return tabs.find(t => t.id === activeTab.value)?.name || "";
    });

    const leagueId = computed(() => AppConfig().leagueId);

    // Manual input parsing
    const manualItemText = ref("");
    const isPasteCollapsed = ref(true);
    function handleManualPaste() {
      const text = manualItemText.value.trim();
      if (!text) return;

      Host.selfDispatch({
        name: "MAIN->CLIENT::item-text",
        payload: {
          target: "price-check",
          clipboard: text,
          position: { x: window.innerWidth / 2, y: window.innerHeight / 2 },
          focusOverlay: true,
          isManual: true,
        },
      });

      isPasteCollapsed.value = true;
    }

    // Widget Configurations
    const priceCheckWidgetConfig = computed(() => AppConfig("price-check")!);
    const itemSearchWidgetConfig = computed(() => AppConfig("item-search")!);
    const settingsWidgetConfig = computed(() => AppConfig("settings")!);

    // Check if price-check is open/showing
    const hasActivePriceCheck = computed(() => {
      return priceCheckWidgetConfig.value && priceCheckWidgetConfig.value.wmWants === "show";
    });

    // Auto-focus tab to Price Check when items are parsed/searched
    watch(hasActivePriceCheck, (isActive) => {
      if (isActive) {
        activeTab.value = "price-check";
        isPasteCollapsed.value = true;
      }
    });

    // Get Components from Registry
    const priceCheckComponent = computed(() => registry.getWidgetComponent("price-check"));
    const itemSearchComponent = computed(() => registry.getWidgetComponent("item-search"));
    const settingsComponent = computed(() => registry.getWidgetComponent("settings"));

    // Provide custom WidgetManager to avoid overlay positioning or auto-hiding
    const size = shallowRef({
      width: window.innerWidth,
      height: window.innerHeight,
    });
    function updateWindowSize() {
      size.value = {
        width: window.innerWidth,
        height: window.innerHeight,
      };
    }
    window.addEventListener("resize", updateWindowSize);
    onUnmounted(() => window.removeEventListener("resize", updateWindowSize));

    function show(wmId: number) {
      const w = AppConfig().widgets.find((_) => _.wmId === wmId);
      if (w) w.wmWants = "show";
    }

    function hide(wmId: number) {
      const w = AppConfig().widgets.find((_) => _.wmId === wmId);
      if (w) w.wmWants = "hide";
    }

    function remove(wmId: number) {
      AppConfig().widgets = AppConfig().widgets.filter((_) => _.wmId !== wmId);
    }

    function setFlag(wmId: number, flag: string, state: boolean) {
      const widget = AppConfig().widgets.find((_) => _.wmId === wmId);
      if (!widget) return false;
      const hasFlag = widget.wmFlags.includes(flag);
      if (state === false && hasFlag === true) {
        widget.wmFlags = widget.wmFlags.filter((_) => _ !== flag);
        return true;
      }
      if (state === true && hasFlag === false) {
        widget.wmFlags.push(flag);
        return true;
      }
      return false;
    }

    provide<WidgetManager>("wm", {
      poePanelWidth: computed(() => 0),
      size,
      active: computed(() => true), // Always active in standalone mode
      widgets: computed(() => AppConfig().widgets),
      show,
      hide,
      remove,
      bringToTop() {},
      create() {},
      setFlag,
    });

    // Custom league selection redirect
    function openLeagueSelection() {
      const settings = settingsWidgetConfig.value;
      const priceCheck = priceCheckWidgetConfig.value;
      if (settings && priceCheck) {
        setFlag(settings.wmId, `settings::widget=${priceCheck.wmId}`, true);
        activeTab.value = "settings";
      }
    }

    const isLoggedIn = computed(() => Host.isLoggedIn.value);
    const isElectron = computed(() => Host.isElectron);

    function handleLoginClick() {
      if (Host.isLoggedIn.value) {
        Host.sendEvent({
          name: "CLIENT->MAIN::user-action",
          payload: { action: "poe-logout" }
        });
      } else {
        Host.sendEvent({
          name: "CLIENT->MAIN::user-action",
          payload: { action: "poe-login" }
        });
      }
    }

    onMounted(() => {
      nextTick(() => {
        // Notify host we are running in standalone mode (not transparent overlay)
        Host.sendEvent({
          name: "CLIENT->MAIN::used-recently",
          payload: { isOverlay: false },
        });
        Host.sendEvent({
          name: "CLIENT->MAIN::gfn-ready",
          payload: undefined,
        });
        pushHostConfig();
      });
    });

    return {
      activeTab,
      tabs,
      currentTabName,
      leagueId,
      manualItemText,
      handleManualPaste,
      isPasteCollapsed,
      priceCheckWidgetConfig,
      itemSearchWidgetConfig,
      settingsWidgetConfig,
      hasActivePriceCheck,
      priceCheckComponent,
      itemSearchComponent,
      settingsComponent,
      openLeagueSelection,
      xchgRate,
      xchgRateCurrency,
      chaosToExalt,
      annulToExalt,
      forceLoad,
      isNinjaLoading,
      tradeLeagues,
      selectLeague,
      isLoggedIn,
      isElectron,
      handleLoginClick,
      captureStatus,
      captureStatusClass,
      captureWarning,
      capturePreviewUrl,
    };
  },
});
</script>

<style scoped>
::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

::-webkit-scrollbar-track {
  background: #07080a;
}

::-webkit-scrollbar-thumb {
  background: #202334;
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: #2b2e45;
}

@media (max-height: 700px) {
  .standalone-main {
    padding: 0.5rem;
  }
}
</style>
