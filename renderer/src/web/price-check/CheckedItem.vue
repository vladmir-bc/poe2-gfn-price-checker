<template>
  <div
    v-if="noUniqueSelection && isStandalone"
    ref="standaloneLayoutRoot"
    class="standalone-price-layout flex-1 flex gap-3 min-h-0 p-4 select-none w-full h-full text-gray-200 min-w-0"
  >
    <!-- Left Panel: Item Summary & Stat Filters -->
    <div
      :style="{ width: leftPanelWidthPx + 'px' }"
      class="standalone-filters-pane flex flex-col gap-3 shrink-0 min-h-0 h-full"
    >
      <!-- Item Info Box -->
      <div class="standalone-item-summary bg-[#0e1017] border border-[#191b22] rounded-2xl p-4 flex flex-col gap-3 shadow-lg shadow-black/45">
        <filter-name :filters="itemFilters" :item="item" />
        <price-trend :item="item" :filters="itemFilters" class="border-t border-[#1d202e]/60 pt-3" />
        <stack-value :filters="itemFilters" :item="item" />
      </div>

      <!-- Filters Block (scrollable) -->
      <div class="standalone-filter-card flex-1 bg-[#0e1017] border border-[#191b22] rounded-2xl p-4 flex flex-col gap-3 shadow-lg shadow-black/45 overflow-hidden min-h-0">
        <div class="flex items-center justify-between border-b border-[#1d202e]/60 pb-3 shrink-0">
          <span class="text-xs font-semibold text-gray-400 uppercase tracking-wider">Stat Filters</span>
          <div class="flex gap-2" v-if="presets.length > 1 && !isListingsDisabled">
            <button
              v-for="preset in presets"
              :key="preset.id"
              @click="selectPreset(preset.id)"
              :class="[
                'px-2.5 py-1 text-[10px] font-semibold tracking-wide rounded-lg border transition-all duration-200',
                preset.active
                  ? 'bg-violet-600 border-violet-500 text-white shadow-sm'
                  : 'bg-[#151722] border-[#222538] text-gray-400 hover:text-gray-200'
              ]"
            >
              {{ t(preset.id) }}
            </button>
          </div>
        </div>

        <div v-if="isListingsDisabled" class="flex-1 flex flex-col items-center justify-center p-8 text-center select-none">
          <div class="w-14 h-14 rounded-full bg-violet-500/5 flex items-center justify-center mb-4 border border-violet-500/10">
            <i class="fas fa-filter text-[#8b5cf6] text-xl" v-if="item.category !== ItemCategory.Gem"></i>
            <i class="fas fa-gem text-[#8b5cf6] text-xl" v-else></i>
          </div>
          <h4 class="text-xs font-semibold text-gray-300 uppercase tracking-wider">Stat Filters Disabled</h4>
          <p class="text-xs text-gray-500 max-w-xs mt-1.5 leading-relaxed">
            Stat filters are disabled for {{ item.category === ItemCategory.Currency ? 'currency' : (item.info.tradeTag ? 'commodity items' : 'lineage supports') }}.
          </p>
        </div>
        <div v-else class="flex-1 overflow-y-auto pr-1">
          <filters-block
            ref="filtersComponent"
            :filters="itemFilters"
            :stats="itemStats"
            :item="item"
            :presets="presets"
            @preset="selectPreset"
            @submit="doSearch = true"
            :rebuild-key="rebuildKey"
          />
        </div>
      </div>

      <!-- Search CTA Button -->
      <div v-if="!doSearch && !isListingsDisabled" class="standalone-search-cta bg-[#0e1017] border border-[#191b22] rounded-2xl p-3 flex flex-col gap-2 shadow-lg shadow-black/45 shrink-0">
        <p class="text-[10px] leading-snug text-gray-500 px-1">
          <template v-if="selectedStatCount">
            Searching with {{ selectedStatCount }} selected {{ selectedStatCount === 1 ? 'modifier' : 'modifiers' }}. Keep only value-defining rolls for broader, more reliable results.
          </template>
          <template v-else>
            No modifiers selected. This searches the base item only and may return a broad price range.
          </template>
        </p>
        <button
          @click="doSearch = true"
          class="w-full py-2.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 rounded-xl text-xs font-semibold text-white tracking-wide transition-all shadow-md shadow-violet-950/20"
        >
          {{ selectedStatCount ? 'SEARCH WITH SELECTED MODIFIERS' : 'SEARCH BASE ITEM' }}
        </button>
      </div>
    </div>

    <!-- Resizer Divider Splitter -->
    <div
      class="w-2 hover:bg-violet-500/50 bg-[#161822] cursor-col-resize self-stretch transition-colors duration-150 shrink-0 rounded-full flex items-center justify-center group"
      @mousedown="startResize"
    >
      <div class="w-0.5 h-8 bg-gray-700/40 group-hover:bg-violet-400 rounded transition-colors"></div>
    </div>

    <!-- Right Panel: Trade Listings -->
    <div class="standalone-listings-pane flex-1 min-w-0 bg-[#0e1017] border border-[#191b22] rounded-2xl flex flex-col shadow-lg shadow-black/45 overflow-hidden min-h-0 h-full">
      <div class="h-14 border-b border-[#191b22] px-6 flex items-center justify-between bg-[#11121a] shrink-0">
        <div class="flex items-center gap-2.5">
          <span class="w-2 h-2 rounded-full bg-teal-400 animate-pulse"></span>
          <span class="text-xs font-semibold text-gray-300 uppercase tracking-wider">Live Listings</span>
        </div>
        <div class="flex items-center gap-2">
          <trade-links v-if="tradeAPI === 'trade'" :get-link="makeTradeLink" />
        </div>
      </div>

      <!-- Trade Listings content -->
      <div class="flex-1 overflow-y-auto p-5 relative min-h-0">
        <div v-if="isListingsDisabled" class="absolute inset-0 flex flex-col items-center justify-center p-8 text-center select-none">
          <div class="w-14 h-14 rounded-full bg-violet-500/5 flex items-center justify-center mb-4 border border-violet-500/10">
            <i class="fas fa-coins text-[#8b5cf6] text-xl" v-if="item.category !== ItemCategory.Gem"></i>
            <i class="fas fa-gem text-[#8b5cf6] text-xl" v-else></i>
          </div>
          <h4 class="text-xs font-semibold text-gray-300 uppercase tracking-wider">Listings Disabled</h4>
          <p class="text-xs text-gray-500 max-w-xs mt-1.5 leading-relaxed">
            Live listings are disabled for this item type.
          </p>
        </div>
        <template v-else>
          <trade-listing
            v-slot="listingsProps"
            v-if="tradeAPI === 'trade' && doSearch"
            ref="tradeService"
            :filters="itemFilters"
            :stats="itemStats"
            :item="item"
          />
          <trade-bulk
            v-slot="bulkProps"
            v-if="tradeAPI === 'bulk' && doSearch"
            ref="tradeService"
            :filters="itemFilters"
            :item="item"
          />

          <div v-if="!doSearch" class="absolute inset-0 flex flex-col items-center justify-center p-8 text-center select-none">
            <div class="w-14 h-14 rounded-full bg-violet-500/5 flex items-center justify-center mb-4 border border-violet-500/10">
              <i class="fas fa-search text-[#8b5cf6] text-xl"></i>
            </div>
            <h4 class="text-xs font-semibold text-gray-300 uppercase tracking-wider">Ready to Search</h4>
            <p class="text-xs text-gray-500 max-w-xs mt-1.5 leading-relaxed">
              Click search to view current active trade database listings for this item.
            </p>
          </div>
        </template>
      </div>
    </div>
  </div>

  <div v-else-if="noUniqueSelection" class="p-4 layout-column min-h-0 flex-1">
    <filter-name :filters="itemFilters" :item="item" />
    <!-- <price-prediction v-if="showPredictedPrice" class="mb-4" :item="item" /> -->
    <!-- <price-trend v-else :item="item" :filters="itemFilters" /> -->
    <price-trend :item="item" :filters="itemFilters" />
    <filters-block
      v-if="!isListingsDisabled"
      ref="filtersComponent"
      :filters="itemFilters"
      :stats="itemStats"
      :item="item"
      :presets="presets"
      @preset="selectPreset"
      @submit="doSearch = true"
      :rebuild-key="rebuildKey"
    />
    <div v-if="isListingsDisabled" class="p-4 text-center text-xs text-gray-500">
      Live listings are disabled for this item type. Worth is shown above.
    </div>
    <template v-else>
      <trade-listing
        v-if="tradeAPI === 'trade' && doSearch"
        ref="tradeService"
        :filters="itemFilters"
        :stats="itemStats"
        :item="item"
      />
      <trade-bulk
        v-if="tradeAPI === 'bulk' && doSearch"
        ref="tradeService"
        :filters="itemFilters"
        :item="item"
      />
      <div v-if="!doSearch" class="flex justify-between items-center">
        <div class="flex w-40" @mouseenter="handleSearchMouseenter">
          <button class="btn" @click="doSearch = true" style="min-width: 5rem">
            {{ t("Search") }}
          </button>
        </div>
        <div class="flex flex-row gap-1">
          <trade-links v-if="tradeAPI === 'trade'" :get-link="makeTradeLink" />
        </div>
      </div>
    </template>
    <stack-value :filters="itemFilters" :item="item" />
    <div v-if="showSupportLinks" class="mt-auto border border-dashed p-2">
      <!-- <div class="mb-1">
        {{ t("Support development on") }}
        <a
          href="https://patreon.com/awakened_poe_trade"
          class="inline-flex align-middle animate__animated animate__fadeInRight"
          target="_blank"
          ><img class="inline h-5" src="/images/Patreon.svg"
        /></a>
      </div> -->
      <i18n-t keypath="app.thanks_3rd_party" tag="div">
        <a
          href="https://poe.ninja/support"
          target="_blank"
          class="bg-gray-900 px-1 rounded"
          >poe.ninja</a
        >
      </i18n-t>
    </div>
    <tip v-else-if="showTip" :selected="showTip" />
  </div>

  <!-- Beautiful Floating Tooltip Overlay Panel -->
  <transition name="fade">
    <div
      v-if="hoveredListing && widget.itemHoverTooltip !== 'off'"
      :class="[
        'fixed z-[100] bg-[#0c0d12]/95 border border-violet-500/30 rounded-2xl shadow-2xl p-4 pointer-events-none max-w-sm backdrop-blur-md',
        hoveredListing.mouseY < screenHeight / 2 ? 'bottom-6 left-1/2 -translate-x-1/2' : 'top-6 left-1/2 -translate-x-1/2'
      ]"
      style="box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.8), 0 0 20px 2px rgba(139, 92, 246, 0.15);"
    >
      <div class="scale-[0.93] origin-center overflow-hidden rounded-xl">
        <tooltip-item :result="hoveredListing.res" />
      </div>
    </div>
  </transition>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.15s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@media (max-height: 700px) {
  .standalone-price-layout {
    gap: 0.5rem;
    padding: 0.625rem;
  }

  .standalone-filters-pane {
    gap: 0.5rem;
  }

  .standalone-item-summary,
  .standalone-filter-card {
    gap: 0.5rem;
    padding: 0.625rem;
  }

  .standalone-search-cta {
    padding: 0.5rem;
  }

  .standalone-search-cta p {
    display: none;
  }
}
</style>

<script lang="ts">
import {
  defineComponent,
  PropType,
  watch,
  ref,
  nextTick,
  computed,
  ComponentPublicInstance,
  provide,
  onMounted,
  onUnmounted,
} from "vue";
import { useI18n } from "vue-i18n";
import { useStorage } from "@vueuse/core";
import { ItemRarity, ItemCategory, ParsedItem } from "@/parser";
import TradeListing from "./trade/TradeListing.vue";
import TradeBulk from "./trade/TradeBulk.vue";
import TradeLinks from "./trade/TradeLinks.vue";
import { apiToSatisfySearch, getTradeEndpoint } from "./trade/common";
import PriceTrend from "./trends/PriceTrend.vue";
import FiltersBlock from "./filters/FiltersBlock.vue";
import { createPresets } from "./filters/create-presets";
import PricePrediction from "./price-prediction/PricePrediction.vue";
import StackValue from "./stack-value/StackValue.vue";
import FilterName from "./filters/FilterName.vue";
import Tip from "../help/Tip.vue";
import TooltipItem from "./trade/TooltipItem.vue";
import {
  CATEGORY_TO_TRADE_ID,
  createTradeRequest,
  PricingResult,
} from "./trade/pathofexile-trade";
import { AppConfig, TipsFrequency } from "@/web/Config";
import { FilterPreset } from "./filters/interfaces";
import { PriceCheckWidget } from "../overlay/interfaces";
import { useLeagues } from "@/web/background/Leagues";
import { randomTip, TIP_FREQUENCY_MAP } from "../help/tips";
import { clampPriceCheckPanelWidth } from "../standalone/layout";

let _showSupportLinksCounter = 0;
let _showTipCounter = 15;

export default defineComponent({
  name: "CheckedItem",
  emits: ["item-editor-selection"],
  components: {
    PricePrediction,
    TradeListing,
    TradeBulk,
    TradeLinks,
    PriceTrend,
    FiltersBlock,
    FilterName,
    StackValue,
    Tip,
    TooltipItem,
  },
  props: {
    item: {
      type: Object as PropType<ParsedItem>,
      required: true,
    },
    advancedCheck: {
      type: Boolean,
      required: true,
    },
    rebuildKey: {
      type: Number,
      required: true,
    },
  },
  setup(props, ctx) {
    const widget = computed(() => AppConfig<PriceCheckWidget>("price-check")!);
    const hoveredListing = ref<{ res: PricingResult; mouseY: number } | null>(null);
    provide("hovered-listing", hoveredListing);

    const screenHeight = ref(window.innerHeight);
    const standaloneLayoutRoot = ref<HTMLElement | null>(null);
    const availablePanelWidth = ref(window.innerWidth);
    let layoutObserver: ResizeObserver | undefined;
    function handleResize() {
      screenHeight.value = window.innerHeight;
    }
    const isLineageSupport = computed(() => {
      return props.item.category === ItemCategory.Gem && (props.item.info.icon?.includes('/Lineage') ?? false);
    });

    const isListingsDisabled = computed(() => {
      return (
        props.item.category === ItemCategory.Currency ||
        isLineageSupport.value ||
        props.item.info.tradeTag != null
      );
    });

    onMounted(() => {
      window.addEventListener("resize", handleResize);
      const layoutRoot = standaloneLayoutRoot.value;
      if (layoutRoot && typeof ResizeObserver !== "undefined") {
        layoutObserver = new ResizeObserver(([entry]) => {
          availablePanelWidth.value = entry.contentRect.width;
        });
        layoutObserver.observe(layoutRoot);
        availablePanelWidth.value = layoutRoot.clientWidth;
      }
    });
    onUnmounted(() => {
      window.removeEventListener("resize", handleResize);
      layoutObserver?.disconnect();
    });

    const leagues = useLeagues();
    const isStandalone = computed(() => {
      const params = new URLSearchParams(window.location.search);
      return params.get("mode") === "standalone";
    });

    const presets = ref<{ active: string; presets: FilterPreset[] }>(null!);
    const itemFilters = computed(
      () =>
        presets.value.presets.find(
          (preset) => preset.id === presets.value.active,
        )!.filters,
    );
    const itemStats = computed(
      () =>
        presets.value.presets.find(
          (preset) => preset.id === presets.value.active,
        )!.stats,
    );
    const selectedStatCount = computed(
      () => itemStats.value.filter((stat) => !stat.disabled).length,
    );
    const doSearch = ref(false);
    const tradeAPI = ref<"trade" | "bulk">("bulk");

    // TradeListing.vue OR TradeBulk.vue
    const tradeService = ref<{ execSearch(): void } | null>(null);
    // FiltersBlock.vue
    const filtersComponent = ref<ComponentPublicInstance>(null!);

    watch(
      () => props.item,
      (item, prevItem) => {
        performance.mark("checked-item-item-changed");
        const prevCurrency =
          presets.value != null ? itemFilters.value.trade.currency : undefined;
        const prevListingType =
          presets.value != null
            ? itemFilters.value.trade.listingType
            : undefined;

        presets.value = createPresets(item, {
          league: leagues.selectedId.value!,
          collapseListings: widget.value.collapseListings,
          activateStockFilter: widget.value.activateStockFilter,
          searchStatRange: widget.value.searchStatRange,
          useEn:
            (AppConfig().language === "cmn-Hant" &&
              AppConfig().realm === "pc-ggg") ||
            AppConfig().preferredTradeSite === "www",
          currency:
            widget.value.rememberCurrency ||
            (prevItem &&
              item.info.namespace === prevItem.info.namespace &&
              item.info.refName === prevItem.info.refName)
              ? prevCurrency
              : undefined,
          listingType: widget.value.rememberListingType
            ? prevListingType
            : undefined,
          defaultAllSelected: widget.value.defaultAllSelected,
          autoFillEmptyAugmentSockets: widget.value.autoFillEmptyRuneSockets,
        });

        if (
          (!props.advancedCheck && !widget.value.smartInitialSearch) ||
          (props.advancedCheck && !widget.value.lockedInitialSearch)
        ) {
          doSearch.value = false;
        } else {
          doSearch.value = Boolean(
            item.rarity === ItemRarity.Unique ||
              item.category === ItemCategory.Map ||
              item.category === ItemCategory.HeistBlueprint ||
              item.category === ItemCategory.SanctumRelic ||
              item.category === ItemCategory.Charm ||
              !CATEGORY_TO_TRADE_ID.has(item.category!) ||
              item.isUnidentified ||
              item.isVeiled ||
              (item.rarity === ItemRarity.Magic && presets.value.active === "filters.preset_base_item")
          );
        }

        tradeAPI.value = apiToSatisfySearch(
          props.item,
          itemStats.value,
          itemFilters.value,
        );

        if (tradeAPI.value === "bulk") {
          itemFilters.value.trade.listingType = "online";
        }

        performance.mark("checked-item-switch-item-end");
      },
      { immediate: true, deep: true },
    );

    watch(
      () => [props.item, doSearch.value],
      () => {
        if (doSearch.value === false) return;

        tradeAPI.value = apiToSatisfySearch(
          props.item,
          itemStats.value,
          itemFilters.value,
        );

        // NOTE: child `trade-xxx` component renders/receives props on nextTick
        nextTick(() => {
          if (tradeService.value) {
            tradeService.value.execSearch();
          }
        });
      },
      { deep: false, immediate: true },
    );

    watch(
      () => [props.item, doSearch.value, itemStats.value, itemFilters.value],
      (curr, prev) => {
        const cItem = curr[0];
        const pItem = prev[0];
        const cIntaracted = curr[1];
        const pIntaracted = prev[1];

        if (cItem === pItem && cIntaracted === true && pIntaracted === true) {
          // force user to press Search button on change
          doSearch.value = false;
        }
      },
      { deep: true },
    );

    watch(
      () => [props.item, JSON.stringify(itemFilters.value.trade)],
      (curr, prev) => {
        const cItem = curr[0];
        const pItem = prev[0];
        const cTrade = curr[1];
        const pTrade = prev[1];

        if (cItem === pItem && cTrade !== pTrade) {
          nextTick(() => {
            doSearch.value = true;
          });
        }
      },
      { deep: false },
    );

    const noUniqueSelection = computed(() => {
      return true;
    });

    function handleSearchMouseenter(e: MouseEvent) {
      if (
        (filtersComponent.value.$el as HTMLElement).contains(
          e.relatedTarget as HTMLElement,
        )
      ) {
        doSearch.value = true;

        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
      }
    }

    const showSupportLinks = ref(false);
    const showTip = ref(0);
    watch(
      () => [props.item, doSearch.value],
      ([cItem, cInteracted], [pItem]) => {
        if (
          _showSupportLinksCounter >= 13 &&
          (!cInteracted || tradeAPI.value === "bulk")
        ) {
          showSupportLinks.value = true;
          _showSupportLinksCounter = 0;
        } else {
          showSupportLinks.value = false;
          if (
            AppConfig().tipsFrequency !== TipsFrequency.Never &&
            (AppConfig().tipsFrequency === TipsFrequency.Always ||
              _showTipCounter >=
                TIP_FREQUENCY_MAP[AppConfig().tipsFrequency]) &&
            !cInteracted
          ) {
            _showTipCounter = 0;
            showTip.value = randomTip();
          } else {
            showTip.value = 0;
            if (cItem !== pItem) {
              _showTipCounter += 1;
            }
          }

          if (cItem !== pItem) {
            _showSupportLinksCounter += 1;
          }
        }
      },
    );

    watch(
      () => itemFilters.value.itemEditorSelection,
      (val) => {
        ctx.emit("item-editor-selection", val);
      },
      { deep: true },
    );

    const { t } = useI18n();

    const leftPanelWidth = useStorage("priceCheckLeftPanelWidth", 520);
    const leftPanelWidthPx = computed(() =>
      clampPriceCheckPanelWidth(
        leftPanelWidth.value,
        availablePanelWidth.value,
      ),
    );
    function startResize(e: MouseEvent) {
      e.preventDefault();
      const startX = e.clientX;
      const startWidth = leftPanelWidth.value;

      function onMouseMove(moveEvent: MouseEvent) {
        const newWidth = startWidth + (moveEvent.clientX - startX);
        leftPanelWidth.value = clampPriceCheckPanelWidth(
          newWidth,
          availablePanelWidth.value,
        );
      }

      function onMouseUp() {
        document.removeEventListener("mousemove", onMouseMove);
        document.removeEventListener("mouseup", onMouseUp);
      }

      document.addEventListener("mousemove", onMouseMove);
      document.addEventListener("mouseup", onMouseUp);
    }

    return {
      t,
      isStandalone,
      isListingsDisabled,
      ItemCategory,
      itemFilters,
      itemStats,
      selectedStatCount,
      doSearch,
      tradeAPI,
      tradeService,
      filtersComponent,
      showTip,
      noUniqueSelection,
      handleSearchMouseenter,
      showSupportLinks,
      leftPanelWidth,
      leftPanelWidthPx,
      standaloneLayoutRoot,
      startResize,
      hoveredListing,
      screenHeight,
      widget,
      presets: computed(() =>
        presets.value.presets.map((preset) => ({
          id: preset.id,
          active: preset.id === presets.value.active,
        })),
      ),
      selectPreset(id: string) {
        presets.value.active = id;
      },
      makeTradeLink() {
        return `https://${getTradeEndpoint()}/trade2/search/poe2/${itemFilters.value.trade.league}?q=${JSON.stringify(createTradeRequest(itemFilters.value, itemStats.value, props.item))}`;
      },
    };
  },
});
</script>
