<template>
  <aside
    class="w-16 bg-[#0d0e12] border-r border-[#191b22] flex flex-col p-3 select-none shrink-0 overflow-hidden"
    aria-label="Primary navigation"
  >
    <div class="flex items-center mb-8 px-1">
      <div class="w-8 h-8 rounded-xl bg-gradient-to-tr from-violet-600 to-teal-400 p-[1px] flex items-center justify-center shadow-lg shadow-violet-950/20 shrink-0">
        <div class="w-full h-full bg-[#0d0e12] rounded-xl flex items-center justify-center overflow-hidden relative">
          <img
            src="/images/jeweler.png"
            class="w-5 h-5 animate-pulse absolute inset-0 m-auto object-contain"
            alt="PoE2 GFN Price Checker"
          />
        </div>
      </div>
    </div>

    <nav class="space-y-1">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        type="button"
        :title="tab.name"
        :aria-label="tab.name"
        :aria-current="activeTab === tab.id ? 'page' : undefined"
        class="w-full flex items-center justify-center px-2.5 py-3 rounded-xl text-sm transition-colors duration-200 font-medium border border-transparent"
        :class="[
          activeTab === tab.id
            ? 'bg-[#151722] text-[#8b5cf6] border-[#202334] shadow-inner shadow-black/40'
            : 'text-gray-400 hover:text-gray-200 hover:bg-[#111218]/50',
        ]"
        @click="$emit('select', tab.id)"
      >
        <i
          :class="[
            tab.icon,
            'text-base w-5 text-center shrink-0',
            activeTab === tab.id ? 'text-[#8b5cf6]' : 'text-gray-500',
          ]"
        ></i>
      </button>
    </nav>
  </aside>
</template>

<script lang="ts">
import { defineComponent, type PropType } from "vue";

export interface StandaloneTab {
  id: string;
  name: string;
  icon: string;
}

export default defineComponent({
  name: "StandaloneSidebar",
  emits: ["select"],
  props: {
    activeTab: { type: String, required: true },
    tabs: {
      type: Array as PropType<StandaloneTab[]>,
      required: true,
    },
  },
});
</script>
