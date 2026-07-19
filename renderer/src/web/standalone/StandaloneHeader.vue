<template>
  <header class="standalone-header h-16 border-b border-[#191b22] flex items-center justify-between px-4 xl:px-6 select-none bg-[#090a0e]/40 backdrop-blur-md shrink-0 z-30 relative gap-3">
    <div class="flex items-center gap-3 min-w-0">
      <h1 class="text-base font-semibold tracking-wide text-gray-200 uppercase shrink-0">{{ title }}</h1>

      <div
        v-if="showRates && xchgRate"
        class="flex items-center gap-2 bg-[#0e1017] border border-[#202334] rounded-xl px-2.5 py-1 text-xs text-gray-300 shadow-sm min-w-0"
      >
        <div class="flex items-center gap-1 select-none border-r border-[#202334]/50 pr-2 mr-0.5">
          <span>1</span>
          <img src="/images/divine.png" class="w-4 h-4 object-contain" alt="Divine" />
          <span class="text-gray-500">=</span>
          <span class="font-bold text-teal-400 font-mono">{{ xchgRate }}</span>
          <img :src="xchgCurrency?.icon" class="w-4 h-4 object-contain" :alt="xchgCurrency?.text" />
        </div>
        <div v-if="chaosToExalt" class="hidden xl:flex items-center gap-1 border-r border-[#202334]/50 pr-2 mr-0.5" title="Chaos to Exalt ratio">
          <span>1</span>
          <img src="/images/chaos.png" class="w-4 h-4 object-contain" alt="Chaos" />
          <span class="text-gray-500">=</span>
          <span class="font-bold text-teal-400 font-mono">{{ chaosToExalt.toFixed(1) }}</span>
          <img src="/images/exa.png" class="w-4 h-4 object-contain" alt="Exalted" />
        </div>
        <div v-if="annulToExalt" class="hidden 2xl:flex items-center gap-1" title="Annulment to Exalt ratio">
          <span>1</span>
          <img src="/images/annul.png" class="w-4 h-4 object-contain" alt="Annulment" />
          <span class="text-gray-500">=</span>
          <span class="font-bold text-teal-400 font-mono">{{ annulToExalt.toFixed(1) }}</span>
          <img src="/images/exa.png" class="w-4 h-4 object-contain" alt="Exalted" />
        </div>
        <button
          type="button"
          class="text-gray-500 hover:text-teal-400 transition-colors p-0.5 flex items-center"
          :class="{ 'animate-spin': ratesLoading }"
          title="Refresh price rates"
          @click="$emit('refresh-rates')"
        >
          <i class="fas fa-sync-alt text-[9px]"></i>
        </button>
      </div>
    </div>

    <div class="flex items-center gap-2 shrink-0">
      <div class="px-2.5 py-1.5 border border-teal-500/30 bg-teal-500/10 rounded-xl text-xs flex items-center gap-2 text-teal-300 shadow-sm" title="Screenshots stay on this Mac">
        <i class="fas fa-shield-alt"></i>
        <span class="hidden xl:inline">Local GFN build</span>
      </div>

      <button
        v-if="isElectron"
        type="button"
        class="px-2.5 py-1.5 bg-[#0e1017] hover:bg-[#151822] border border-[#202334] rounded-xl text-xs flex items-center gap-2 transition-colors shadow-sm font-medium"
        :class="isLoggedIn ? 'text-green-400' : 'text-gray-300'"
        @click="$emit('login')"
      >
        <i :class="isLoggedIn ? 'fas fa-user-check' : 'fas fa-sign-in-alt'"></i>
        <span class="hidden 2xl:inline">{{ isLoggedIn ? "Logged In" : "Log in" }}</span>
      </button>

      <div class="relative">
        <button
          type="button"
          class="px-2.5 xl:px-4 py-1.5 bg-[#0e1017] hover:bg-[#151822] border border-[#202334] rounded-xl text-xs flex items-center gap-2 text-gray-300 transition-colors shadow-sm shadow-black/50 z-50 relative max-w-48"
          :aria-expanded="leagueMenuOpen"
          @click="leagueMenuOpen = !leagueMenuOpen"
        >
          <i class="fas fa-globe text-teal-400"></i>
          <span class="truncate">{{ leagueId || "Select League" }}</span>
          <i class="fas fa-chevron-down text-[10px] text-gray-500 ml-1"></i>
        </button>
        <button v-if="leagueMenuOpen" type="button" aria-label="Close league menu" class="fixed inset-0 z-40" @click="leagueMenuOpen = false"></button>
        <div v-if="leagueMenuOpen" class="absolute right-0 top-11 w-56 bg-[#0d0e12] border border-[#202334] rounded-xl shadow-2xl z-50 py-1.5 overflow-hidden">
          <button
            v-for="league in leagues"
            :key="league.id"
            type="button"
            class="w-full text-left px-4 py-2 text-xs transition-colors"
            :class="league.id === leagueId ? 'bg-[#151722] text-[#8b5cf6] font-medium' : 'text-gray-400 hover:text-gray-200 hover:bg-[#111218]/50'"
            @click="selectLeague(league.id)"
          >
            {{ league.text }}
          </button>
        </div>
      </div>
    </div>
  </header>
</template>

<script lang="ts">
import { defineComponent, ref, type PropType } from "vue";

interface LeagueOption {
  id: string;
  text: string;
}

interface CurrencyDisplay {
  icon: string;
  text: string;
}

export default defineComponent({
  name: "StandaloneHeader",
  emits: ["refresh-rates", "login", "select-league"],
  props: {
    title: { type: String, required: true },
    showRates: { type: Boolean, required: true },
    xchgRate: { type: [String, Number] as PropType<string | number | undefined>, default: undefined },
    xchgCurrency: { type: Object as PropType<CurrencyDisplay | undefined>, default: undefined },
    chaosToExalt: { type: Number, default: undefined },
    annulToExalt: { type: Number, default: undefined },
    ratesLoading: { type: Boolean, required: true },
    isElectron: { type: Boolean, required: true },
    isLoggedIn: { type: Boolean, required: true },
    leagueId: { type: String, default: undefined },
    leagues: { type: Array as PropType<LeagueOption[]>, required: true },
  },
  setup(_props, { emit }) {
    const leagueMenuOpen = ref(false);
    function selectLeague(id: string) {
      emit("select-league", id);
      leagueMenuOpen.value = false;
    }
    return { leagueMenuOpen, selectLeague };
  },
});
</script>

<style scoped>
@media (max-height: 700px) {
  .standalone-header {
    height: 3.25rem;
  }
}
</style>
