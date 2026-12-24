<script setup lang="ts">
import { ref } from "vue";

defineProps<{
  brand: string;
  scene: string;
}>();

const expanded = ref(false);
const live = ref(false);
</script>

<template>
  <div class="island-host">
    <button
      class="island-pill"
      :class="expanded ? '-translate-y-[80px] opacity-0' : 'translate-y-[0px] opacity-100'"
      @click="expanded = true"
    >
      <div class="island-left">
        <svg viewBox="0 0 24 24" width="16" height="16">
          <path d="M3.5 5H8L12 14.8L16 5H20.5L13.8 20H10.2L3.5 5Z" fill="#38bdf8" />
          <path d="M9.4 5H14.6L12 10.6L9.4 5Z" fill="#ffffff" />
        </svg>
        <span class="island-brand">{{ brand }}</span>
        <span class="island-sep" />
        <span class="island-tag">{{ scene }}</span>
      </div>
      <span v-if="!live" class="island-dot-idle" />
      <span v-if="live" class="island-dot-live" />
    </button>

    <div
      class="island-sheet"
      :class="expanded ? 'translate-y-[0px] opacity-100' : '-translate-y-[160px] opacity-0'"
    >
      <div class="island-art-badge">
        <svg viewBox="0 0 24 24" width="24" height="24">
          <path d="M3.5 5H8L12 14.8L16 5H20.5L13.8 20H10.2L3.5 5Z" fill="#ffffff" />
        </svg>
      </div>

      <div class="island-meta">
        <span class="island-title">Spatial Glass</span>
        <span class="island-sub">Edit src/App</span>
      </div>

      <div class="island-actions">
        <button class="island-play" @click="live = !live">
          <span class="play-box-sm">
            <svg v-if="!live" viewBox="0 0 24 24" width="18" height="18" class="icon-abs">
              <path d="M8 5.5L19 12L8 18.5V5.5Z" fill="currentColor" />
            </svg>
            <svg v-if="live" viewBox="0 0 24 24" width="18" height="18" class="icon-abs">
              <rect x="6" y="5" width="4" height="14" rx="1.2" fill="currentColor" />
              <rect x="14" y="5" width="4" height="14" rx="1.2" fill="currentColor" />
            </svg>
          </span>
        </button>
        <button class="island-close" @click="expanded = false">×</button>
      </div>
    </div>
  </div>
</template>
