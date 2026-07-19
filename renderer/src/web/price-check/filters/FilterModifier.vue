<template>
  <div
    :class="[
      isStandalone
        ? 'p-2.5 mb-1.5 rounded-xl bg-[#0d0e14]/40 hover:bg-[#1f2235]/95 border border-[#1b1c26]/60 hover:border-violet-500/50 hover:shadow-[0_0_15px_rgba(139,92,246,0.15)] transition-all duration-200 flex flex-col relative cursor-pointer'
        : $style['filter']
    ]"
    @click="toggleFilter"
  >
    <div v-if="!isStandalone && showSourceInfo" :class="$style['mods']" @click.stop>
      <div class="pl-5 py-1" v-for="(source, idx) of filter.sources" :key="idx">
        <source-info :source="source" :filter="filter" />
      </div>
    </div>
    <div class="flex flex-col min-w-0 flex-1">
      <div :class="[isStandalone ? 'flex items-center justify-between gap-2.5' : 'pb-px flex items-baseline justify-between']">
        <div
          class="flex items-center text-left min-w-0 flex-1 select-none"
        >
          <i
            class="w-5 text-base transition-colors duration-200 shrink-0"
            :class="[
              isStandalone
                ? (isDisabled ? 'far fa-square text-gray-600' : 'fas fa-check-square text-violet-500')
                : (isDisabled ? 'far fa-square text-gray-500' : 'fas fa-check-square')
            ]"
          ></i>
          <div
            class="search-text flex-1 mr-1 relative flex min-w-0"
            style="line-height: 1rem"
          >
            <span class="truncate text-[13px] font-semibold text-gray-200"
              ><item-modifier-text
                :text="showShortText ? shortText : text"
                :roll="roll?.value"
            /></span>
          </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0 select-none" @click.stop>
          <span
            v-if="showTag"
            :class="isStandalone ? getStandaloneTagClass(tag) : [$style['tag'], $style[`tag-${tag}`]]"
          >
            {{ t(`filters.tag_${tag.replace("-", "_")}`) }}
            {{ filter.sources.length > 1 ? ` x ${filter.sources.length}` : null }}
          </span>
          <button
            v-if="filter.tradeIdVariant && filter.tradeIdBase"
            @click.stop="toggleVariant"
            :class="isStandalone ? getStandaloneTagClass('pseudo') + ' hover:bg-[#202336] hover:text-gray-200 cursor-pointer transition-colors' : [$style['tag'], $style['tag-pseudo'], 'cursor-pointer hover:bg-gray-600']"
          >
            {{ filter.useVariant ? filter.variantLabel : 'Base' }}
          </button>
          <filter-modifier-tiers :filter="filter" :item="item" />
          <filter-modifier-item-has-empty
            :filter="filter"
            v-if="tradeId === 'item.has_empty_modifier'"
          />
          <filter-modifier-item-is-elemental
            :filter="filter"
            v-if="tradeId === 'item.elemental_dps'"
          />
          <div
            v-if="showAugmentNotice"
            :class="isStandalone ? '' : $style['qualityLabel']"
            class="self-center flex items-center"
          >
            <div
              v-if="isStandalone"
              class="bg-blue-950/20 border border-blue-900/30 text-blue-400 rounded-lg px-1.5 py-0.5 text-[9px] font-bold tracking-wider uppercase flex items-center gap-1 shrink-0"
            >
              <span>Augment</span>
              <img
                :src="
                  showAugmentNotice === '%NOT_FOUND%'
                    ? '/images/404.png'
                    : showAugmentNotice
                "
                class="w-3.5 h-3.5"
              />
            </div>
            <img
              v-else
              :src="
                showAugmentNotice === '%NOT_FOUND%'
                  ? '/images/404.png'
                  : showAugmentNotice
              "
              class="min-w-5 min-h-5 w-5 h-5"
            />
          </div>
          <div v-if="showQ20Notice" :class="isStandalone ? 'bg-teal-950/20 border border-teal-900/30 text-teal-400 rounded-lg px-1.5 py-0.5 text-[9px] font-bold tracking-wider uppercase shrink-0' : $style['qualityLabel']">
            {{ t("item.prop_quality", [calcQuality]) }}
          </div>
          <div v-if="showInputs" class="flex gap-1 items-center shrink-0 ml-1">
            <button @click.stop="adjustRoll(-10)" type="button" :class="isStandalone ? 'px-1 py-0.5 text-[9px] bg-[#151722] border border-[#222538]/60 rounded text-gray-400 hover:text-gray-200 hover:bg-[#1f2233] transition-colors' : 'px-1 py-0.5 text-[9px] bg-gray-800 border border-gray-700 rounded text-gray-400 hover:text-gray-200'">-10%</button>
            <button @click.stop="adjustRoll(10)" type="button" :class="isStandalone ? 'px-1 py-0.5 text-[9px] bg-[#151722] border border-[#222538]/60 rounded text-gray-400 hover:text-gray-200 hover:bg-[#1f2233] transition-colors' : 'px-1 py-0.5 text-[9px] bg-gray-800 border border-gray-700 rounded text-gray-400 hover:text-gray-200'">+10%</button>
          </div>
          <div class="flex gap-1 ml-1 select-all shrink-0">
            <input
              :class="isStandalone ? 'bg-[#07080b] border border-[#222538]/60 text-center w-12 py-1 rounded-md text-[11px] font-mono text-gray-300 placeholder-gray-700 focus:border-violet-500 focus:outline-none transition-colors' : $style['rollInput']"
              :placeholder="t('min')"
              :min="roll?.bounds?.min"
              :max="roll?.bounds?.max"
              :step="changeStep"
              type="number"
              v-if="showInputs"
              ref="inputMinEl"
              v-model.number="inputMin"
              @focus="inputFocus($event, 'min')"
              @click.stop
              @mousewheel.stop
            />
            <input
              :class="isStandalone ? 'bg-[#07080b] border border-[#222538]/60 text-center w-12 py-1 rounded-md text-[11px] font-mono text-gray-300 placeholder-gray-700 focus:border-violet-500 focus:outline-none transition-colors' : $style['rollInput']"
              :placeholder="t('max')"
              :min="roll?.bounds?.min"
              :max="roll?.bounds?.max"
              :step="changeStep"
              type="number"
              v-if="showInputs"
              ref="inputMaxEl"
              v-model.number="inputMax"
              @focus="inputFocus($event, 'max')"
              @click.stop
              @mousewheel.stop
            />
          </div>
        </div>
      </div>
      <div v-if="!isStandalone" class="flex" @click.stop>
        <div class="w-5 flex items-start">
          <ui-popover
            v-if="isHidden"
            tag-name="div"
            class="flex"
            placement="right-start"
            boundary="#price-window"
          >
            <template #target>
              <span class="text-xs leading-none text-gray-600 cursor-pointer" @click.stop>
                <i
                  class="fas fa-eye-slash"
                  :class="{ 'faa-ring': !isDisabled }"
                ></i>
              </span>
            </template>
            <template #content>
              <div style="max-width: 18.5rem">{{ hiddenReason }}</div>
            </template>
          </ui-popover>
        </div>

        <div class="flex-1 flex flex-col gap-1">
          <div class="flex-1 flex items-start gap-x-2">
            <span
              v-if="showTag"
              :class="isStandalone ? getStandaloneTagClass(tag) : [$style['tag'], $style[`tag-${tag}`]]"
            >
              {{ t(`filters.tag_${tag.replace("-", "_")}`) }}
              {{ filter.sources.length > 1 ? ` x ${filter.sources.length}` : null }}
            </span>
            <button
              v-if="filter.tradeIdVariant && filter.tradeIdBase"
              @click.stop="toggleVariant"
              :class="isStandalone ? getStandaloneTagClass('pseudo') + ' hover:bg-[#202336] hover:text-gray-200 cursor-pointer transition-colors' : [$style['tag'], $style['tag-pseudo'], 'cursor-pointer hover:bg-gray-600']"
            >
              {{ filter.useVariant ? filter.variantLabel : 'Base' }}
            </button>
            <filter-modifier-tiers :filter="filter" :item="item" />
            <filter-modifier-item-has-empty
              :filter="filter"
              v-if="tradeId === 'item.has_empty_modifier'"
            />
          </div>
          <filter-modifier-item-is-elemental
            :filter="filter"
            v-if="tradeId === 'item.elemental_dps'"
          />
        </div>

        <stat-roll-slider
          v-if="roll && roll.bounds"
          class="mr-4"
          style="width: 12.5rem"
          v-model="sliderValue"
          :roll="roll.value"
          :dp="roll.dp"
          :bounds="roll.bounds"
          @click.stop
        />
        <div v-if="!isStandalone" style="width: calc(2 * 3rem + 1px)" />
      </div>
    </div>
    <div class="flex flex-col" @click.stop>
      <modifier-anointment :filter="filter" v-if="filter.oils" />
    </div>
    <div
      v-if="isStandalone && showSourceInfo"
      class="mt-2 pt-2 border-t border-[#222538]/30 flex flex-col gap-1.5 pl-5"
      @click.stop
    >
      <div v-for="(source, idx) of filter.sources" :key="idx">
        <source-info :source="source" :filter="filter" />
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType, computed, ref, nextTick } from "vue";
import { useI18n } from "vue-i18n";
import UiPopover from "@/web/ui/Popover.vue";
import StatRollSlider from "../../ui/StatRollSlider.vue";
import ItemModifierText from "../../ui/ItemModifierText.vue";
import ModifierAnointment from "./FilterModifierAnointment.vue";
import FilterModifierItemHasEmpty from "./FilterModifierItemHasEmpty.vue";
import FilterModifierTiers from "./FilterModifierTiers.vue";
import { AppConfig } from "@/web/Config";
import {
  ItemCategory,
  itemIsModifiable,
  ItemRarity,
  ParsedItem,
} from "@/parser";
import { FilterTag, StatFilter, INTERNAL_TRADE_IDS } from "./interfaces";
import SourceInfo from "./SourceInfo.vue";
import FilterModifierItemIsElemental from "./FilterModifierItemIsElemental.vue";
import { CLIENT_STRINGS as _$ } from "@/assets/data";

export default defineComponent({
  components: {
    ItemModifierText,
    ModifierAnointment,
    FilterModifierItemHasEmpty,
    FilterModifierTiers,
    SourceInfo,
    StatRollSlider,
    UiPopover,
    FilterModifierItemIsElemental,
  },
  emits: ["submit"],
  props: {
    filter: {
      type: Object as PropType<StatFilter>,
      required: true,
    },
    item: {
      type: Object as PropType<ParsedItem>,
      required: true,
    },
    showSources: {
      type: Boolean,
      required: true,
    },
  },
  setup(props, ctx) {
    const isStandalone = computed(() => {
      const params = new URLSearchParams(window.location.search);
      return params.get("mode") === "standalone";
    });

    const showTag = computed(
      () =>
        props.filter.tag !== FilterTag.Property &&
        props.filter.tradeId?.[0] !== "item.has_empty_modifier" &&
        props.item.info.refName !== "Chronicle of Atzoatl" &&
        props.item.info.refName !== "Mirrored Tablet" &&
        props.item.info.refName !== "Filled Coffin" &&
        !(
          props.item.rarity === ItemRarity.Unique &&
          (props.filter.tag === FilterTag.Explicit ||
            props.filter.tag === FilterTag.Pseudo)
        ),
    );

    const showAugmentNotice = computed(() => {
      if (props.filter.editorAdded) {
        return props.filter.editorAdded.icon;
      }
      return false;
    });

    const showQ20Notice = computed(() => {
      return (
        [
          "item.armour",
          "item.evasion_rating",
          "item.energy_shield",
          "item.total_dps",
          "item.physical_dps",
        ].includes(props.filter.tradeId?.[0]) && itemIsModifiable(props.item)
      );
    });

    const calcQuality = computed(() => Math.max(20, props.item.quality || 0));

    const inputMinEl = ref<HTMLInputElement | null>(null);
    const inputMaxEl = ref<HTMLInputElement | null>(null);

    const sliderValue = computed<Array<number | "" | undefined>>({
      get() {
        const roll = props.filter.roll!;
        return [roll.min, roll.max];
      },
      set(value) {
        if (typeof value[0] === "number") {
          props.filter.roll!.min = value[0];
          nextTick(() => {
            inputMinEl.value!.focus();
          });
        } else if (typeof value[1] === "number") {
          props.filter.roll!.max = value[1];
          nextTick(() => {
            inputMaxEl.value!.focus();
          });
        }
        props.filter.disabled = false;
      },
    });

    function inputFocus(e: FocusEvent, type: "min" | "max") {
      const target = e.target as HTMLInputElement;
      if (target.value === "") {
        if (type === "max") {
          props.filter.roll!.max = props.filter.roll!.default.max;
        } else if (type === "min") {
          props.filter.roll!.min = props.filter.roll!.default.min;
        }
        nextTick(() => {
          target.select();
        });
      } else {
        target.select();
      }
      props.filter.disabled = false;
    }

    function toggleFilter(e: MouseEvent) {
      if (e.detail === 0) {
        ctx.emit("submit");
      } else {
        props.filter.disabled = !props.filter.disabled;
      }
    }

    function toggleVariant() {
      props.filter.useVariant = !props.filter.useVariant;
      if (props.filter.tradeIdVariant && props.filter.tradeIdBase) {
        props.filter.tradeId = [props.filter.useVariant ? props.filter.tradeIdVariant : props.filter.tradeIdBase];
      }
      ctx.emit("submit");
    }

    function adjustRoll(percent: number) {
      if (!props.filter.roll) return;
      const roll = props.filter.roll;
      const round = (val: number) => {
        return roll.dp ? Number(val.toFixed(2)) : Math.round(val);
      };

      if (roll.min != null) {
        roll.min = round(roll.min * (1 + percent / 100));
      } else if (percent < 0) {
        roll.min = round(roll.value * (1 + percent / 100));
      } else {
        roll.min = round(roll.value * (1 + percent / 100));
      }

      if (roll.max != null) {
        roll.max = round(roll.max * (1 + percent / 100));
      }

      props.filter.disabled = false;
    }

    const text = computed(() => {
      if (
        !props.filter.tradeId?.[0] ||
        !(INTERNAL_TRADE_IDS as readonly string[]).includes(
          props.filter.tradeId[0],
        )
      ) {
        return props.filter.text;
      } else {
        return t(props.filter.tradeId[0], ["#", "#"]);
      }
    });

    function getStandaloneTagClass(tag: string) {
      const base = "px-1.5 py-0.5 rounded text-[9px] font-bold tracking-wide uppercase border transition-all duration-200";
      switch (tag) {
        case "crafted":
        case "synthesised":
        case "rune":
        case "added-rune":
          return `${base} bg-blue-950/20 border-blue-900/30 text-blue-400`;
        case "corrupted":
          return `${base} bg-red-950/20 border-red-900/30 text-red-400`;
        case "fractured":
          return `${base} bg-yellow-950/20 border-yellow-900/30 text-yellow-400`;
        case "desecrated":
          return `${base} bg-green-950/20 border-green-900/30 text-green-400`;
        case "enchant":
          return `${base} bg-purple-950/20 border-purple-900/30 text-purple-400`;
        default:
          return `${base} bg-[#141620] border-[#222538]/60 text-gray-400`;
      }
    }

    const { t } = useI18n();

    return {
      isStandalone,
      getStandaloneTagClass,
      t,
      showTag,
      showAugmentNotice,
      showQ20Notice,
      calcQuality,
      inputMinEl,
      inputMaxEl,
      sliderValue,
      inputMin: computed({
        // this can be undefined
        get(): number | "" {
          return props.filter.roll!.min!;
        },
        set(value: "" | number) {
          props.filter.roll!.min = value;
        },
      }),
      inputMax: computed({
        // this can be undefined
        get(): number | "" {
          return props.filter.roll!.max!;
        },
        set(value: "" | number) {
          props.filter.roll!.max = value;
        },
      }),
      tag: computed(() => props.filter.tag),
      // TODO: change
      changeStep: computed(() => (props.filter.roll!.dp ? 0.01 : 1)),
      showInputs: computed(
        () => props.filter.roll != null && !props.filter.oils,
      ),
      fontSize: computed(() => AppConfig().fontSize),
      isDisabled: computed(() => props.filter.disabled),
      shortText: computed(() => {
        if (
          props.item.category === ItemCategory.Jewel &&
          props.item.info.refName.startsWith("Time-Lost")
        ) {
          const raw = text.value;
          const templates = [
            _$.TIMELESS_SMALL_PASSIVES,
            _$.TIMELESS_NOTABLE_PASSIVES,
          ];
          for (const template of templates) {
            const escaped = template.replace("{0}", "(.*)");
            const regex = new RegExp("^" + escaped + "$");
            const match = raw.match(regex);
            if (match) return match[1];
          }
        } else if (text.value.startsWith(_$.GRANTS_SKILL)) {
          return text.value.slice(_$.GRANTS_SKILL.length);
        }
        return text.value;
      }),
      text,
      roll: computed(() => props.filter.roll),
      isHidden: computed(() => props.filter.hidden != null),
      hiddenReason: computed(() => t(props.filter.hidden!)),
      showSourceInfo: computed(
        () =>
          props.showSources &&
          props.filter.sources.length &&
          (props.filter.option == null ||
            (props.filter.tradeId &&
              props.filter.tradeId.length > 0 &&
              props.filter.tradeId[0] === "item.elemental_dps")) &&
          (props.filter.tag === FilterTag.Pseudo ||
            props.filter.tag === FilterTag.Corrupted ||
            props.filter.tag === FilterTag.Enchant ||
            props.filter.tag === FilterTag.Augment ||
            props.filter.tag === FilterTag.AddedAugment ||
            props.filter.sources.length >= 2 ||
            props.filter.sources[0].modifier.info.name != null ||
            props.filter.sources[0].modifier.info.tier != null ||
            props.filter.sources[0].modifier.info.rank != null),
      ),
      inputFocus,
      toggleFilter,
      toggleVariant,
      adjustRoll,
      showShortText: computed(
        () =>
          (props.item.category === ItemCategory.Jewel &&
            props.item.info.refName.startsWith("Time-Lost")) ||
          text.value.startsWith(_$.GRANTS_SKILL),
      ),
      tradeId: computed(() => {
        if (props.filter.tradeId && props.filter.tradeId.length > 0) {
          return props.filter.tradeId[0];
        }
      }),
    };
  },
});
</script>

<style lang="postcss" module>
.filter {
  @apply py-2;
  @apply border-b border-gray-700;
  display: flex;
  position: relative;
  cursor: pointer;
}

.rollInput {
  @apply bg-gray-900;
  @apply text-gray-300;
  @apply text-center;
  @apply w-12;
  @apply px-1;
  @apply border border-transparent;

  &:first-child {
    @apply rounded-l;
  }
  &:last-child {
    @apply rounded-r;
  }

  &::placeholder {
    @apply text-gray-700;
    font-size: 0.8125rem;
  }

  /* &:not(:placeholder-shown) { @apply border-gray-600; } */

  &:focus {
    @apply border-gray-500;
    cursor: none;
  }
}

.qualityLabel {
  @apply text-gray-500;
  @apply border border-gray-700;
  @apply rounded;
  @apply px-2;
  @apply text-center;
}

.mods {
  border-bottom: 3px solid rgba(139, 92, 246, 0.4);
  background: linear-gradient(
    to bottom,
    #11121d,
    #0a0b12
  );
  @apply -mx-4 px-4;
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  pointer-events: none;
  z-index: 10;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.5);
}

.filter:not(:hover) > .mods {
  display: none;
}

.tag {
  @apply px-1;
  @apply rounded;
  @apply text-xs;
  line-height: 1;
}
.tag-variant {
  @apply bg-yellow-700 text-yellow-100;
}
.tag-eldritch {
  background: linear-gradient(
    to right,
    theme("colors.red.700"),
    theme("colors.blue.700")
  );
}
.tag-explicit-shaper,
.tag-explicit-elder,
.tag-explicit-crusader,
.tag-explicit-hunter,
.tag-explicit-redeemer,
.tag-explicit-warlord,
.tag-explicit-delve,
.tag-explicit-veiled,
.tag-explicit-incursion {
  display: flex;
  align-items: center;
  @apply -mx-1 pl-0.5 gap-x-0.5 text-gray-600;
  text-shadow: 0 0 4px theme("colors.gray.900");

  &::before {
    background-size: contain;
    @apply w-5 h-5 -my-5;
    content: "";
  }
}
.tag-explicit-shaper::before {
  background-image: url("/images/influence-Shaper.png");
}
.tag-explicit-elder::before {
  background-image: url("/images/influence-Elder.png");
}
.tag-explicit-crusader::before {
  background-image: url("/images/influence-Crusader.png");
}
.tag-explicit-hunter::before {
  background-image: url("/images/influence-Hunter.png");
}
.tag-explicit-redeemer::before {
  background-image: url("/images/influence-Redeemer.png");
}
.tag-explicit-warlord::before {
  background-image: url("/images/influence-Warlord.png");
}
.tag-explicit-delve::before {
  background-image: url("/images/delve.png");
}
.tag-explicit-veiled::before {
  background-image: url("/images/veiled.png");
}
.tag-explicit-incursion::before {
  background-image: url("/images/incursion.png");
}

.tag-corrupted {
  @apply bg-red-700 text-red-100;
}
.tag-fractured {
  @apply bg-yellow-400 text-black;
}
.tag-crafted,
.tag-synthesised,
.tag-rune {
  @apply bg-blue-600 text-blue-100;
}
.tag-skill,
.tag-implicit,
.tag-explicit {
  @apply -mx-1 text-gray-600;
  text-shadow: 0 0 4px theme("colors.gray.900");
}
.tag-scourge {
  @apply bg-orange-600 text-white;
}
.tag-enchant {
  @apply bg-purple-600 text-purple-100;
}
.tag-pseudo {
  @apply bg-gray-700 text-black;
}

.tag-added-rune {
  @apply text-blue-100 relative overflow-hidden;

  background: repeating-linear-gradient(
    45deg,
    #3182ce,
    #3182ce 8px,
    #1a4773 8px,
    #1a4773 16px
  );
}
.tag-sanctum {
  @apply border;
}
.tag-desecrated {
  @apply bg-green-900 text-green-100;
}
.tag-mutated {
  @apply bg-rose-900 text-yellow-100;
}
</style>

<style lang="postcss">
.truncate-start {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  direction: rtl;
}
.truncate-start:after {
  position: absolute;
  left: 0px;
  content: "...";
}
</style>
