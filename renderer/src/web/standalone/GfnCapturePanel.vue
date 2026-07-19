<template>
  <section
    class="gfn-capture-panel bg-[#0d0e12]/60 border border-[#191b22] rounded-2xl p-3 xl:p-4 flex flex-col gap-2.5 shadow-md shadow-black/20 shrink-0"
    :class="{ 'gfn-capture-panel--expanded': !collapsed }"
  >
    <button
      type="button"
      class="w-full flex items-center justify-between text-left select-none"
      :aria-expanded="!collapsed"
      @click="$emit('update:collapsed', !collapsed)"
    >
      <span class="flex items-center gap-3 min-w-0">
        <span class="w-2.5 h-2.5 rounded-full shrink-0" :class="statusClass"></span>
        <span class="min-w-0">
          <span class="block text-xs font-semibold text-gray-300 uppercase tracking-wider">GFN Screenshot Capture</span>
          <span class="block text-[11px] text-gray-500 mt-0.5 truncate">{{ status.message }}</span>
        </span>
      </span>
      <span class="text-gray-400 hover:text-gray-200 transition-colors text-[10px] flex items-center gap-1.5 shrink-0 ml-3">
        <span>{{ collapsed ? "Review OCR" : "Hide OCR" }}</span>
        <i :class="['fas', collapsed ? 'fa-chevron-down' : 'fa-chevron-up']"></i>
      </span>
    </button>

    <div class="gfn-capture-help flex items-center gap-2 text-[11px] text-gray-400">
      <kbd class="bg-[#1b1c26] border border-[#2c2e42] px-2 py-1 rounded text-gray-200 font-mono">⌘1</kbd>
      <span class="truncate">Hover an item in the English client and use the GeForce NOW screenshot shortcut.</span>
    </div>

    <div v-if="warning" class="text-[11px] text-amber-300 flex items-start gap-2 bg-amber-500/5 border border-amber-500/20 rounded-lg px-3 py-2">
      <i class="fas fa-exclamation-triangle mt-0.5"></i>
      <span>{{ warning }}</span>
    </div>

    <div v-if="!collapsed" class="flex flex-col gap-3">
      <div :class="previewUrl ? 'grid grid-cols-[minmax(0,1fr)_15rem] gap-3' : ''">
        <div class="relative">
          <textarea
            :value="modelValue"
            placeholder="Recognized item text appears here. Correct it if needed, then press CHECK."
            class="gfn-capture-editor w-full h-20 bg-[#07080a] border border-[#202334] rounded-xl p-3 pr-20 text-xs font-mono text-gray-300 placeholder-gray-600 focus:outline-none focus:border-violet-500 focus:shadow-[0_0_15px_rgba(139,92,246,0.1)] transition-all duration-300 resize-none"
            @input="$emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)"
            @keydown.meta.enter.prevent="$emit('check')"
            @keydown.ctrl.enter.prevent="$emit('check')"
          ></textarea>
          <button
            type="button"
            class="absolute right-3 bottom-3 px-3 py-1 bg-violet-600 hover:bg-violet-500 rounded-lg text-[10px] font-semibold text-white tracking-wide transition-colors"
            @click="$emit('check')"
          >
            CHECK
          </button>
        </div>
        <div
          v-if="previewUrl"
          class="gfn-capture-preview h-20 rounded-xl overflow-hidden border border-[#202334] bg-black/40"
        >
          <img
            :src="previewUrl"
            alt="Latest GeForce NOW screenshot used for OCR"
            class="w-full h-full object-contain"
          />
        </div>
      </div>
      <div class="gfn-capture-review-tip text-[11px] text-gray-500 flex items-center gap-1.5">
        <i class="fas fa-info-circle text-violet-400"></i>
        <span>Correct uncertain OCR text, then press Command+Enter or CHECK.</span>
      </div>
    </div>
  </section>
</template>

<script lang="ts">
import { defineComponent, type PropType } from "vue";
import type { GfnCaptureStatus } from "@/gfn/capture-status";

export default defineComponent({
  name: "GfnCapturePanel",
  emits: ["update:modelValue", "update:collapsed", "check"],
  props: {
    modelValue: { type: String, required: true },
    collapsed: { type: Boolean, required: true },
    status: {
      type: Object as PropType<GfnCaptureStatus>,
      required: true,
    },
    statusClass: { type: String, required: true },
    warning: { type: String, required: true },
    previewUrl: { type: String, required: true },
  },
});
</script>

<style scoped>
textarea::placeholder {
  color: #4a4d62;
}

.gfn-capture-panel--expanded .gfn-capture-help,
.gfn-capture-panel--expanded .gfn-capture-review-tip {
  display: none;
}

@media (max-height: 700px) {
  .gfn-capture-panel {
    gap: 0.375rem;
    padding: 0.625rem;
  }

  .gfn-capture-editor,
  .gfn-capture-preview {
    height: 4rem;
  }
}
</style>
