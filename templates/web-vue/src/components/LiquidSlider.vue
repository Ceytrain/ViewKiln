<script setup lang="ts">
import { ref } from "vue";

const props = defineProps<{
  label: string;
  hint: string;
  icon: "display" | "sound";
  defaultValue: number;
}>();

const level = ref(props.defaultValue);
</script>

<template>
  <div class="glass-card tile-slider">
    <div class="tile-head">
      <div class="tile-head-left">
        <svg v-if="icon === 'display'" viewBox="0 0 24 24" width="18" height="18">
          <circle cx="12" cy="12" r="4.5" fill="currentColor" />
          <rect x="11" y="2" width="2" height="3.5" rx="1" fill="currentColor" />
          <rect x="11" y="18.5" width="2" height="3.5" rx="1" fill="currentColor" />
          <rect x="2" y="11" width="3.5" height="2" rx="1" fill="currentColor" />
          <rect x="18.5" y="11" width="3.5" height="2" rx="1" fill="currentColor" />
        </svg>
        <svg v-else viewBox="0 0 24 24" width="18" height="18">
          <path d="M4 9.5H8.2L13.5 5V19L8.2 14.5H4V9.5Z" fill="currentColor" />
          <rect x="16" y="8.5" width="2" height="7" rx="1" fill="currentColor" />
          <rect x="19.5" y="6" width="2" height="12" rx="1" fill="currentColor" />
        </svg>
        <span>{{ label }}</span>
      </div>
    </div>

    <div class="slider-val-row">
      <span class="slider-num">{{ level }}</span>
      <span class="slider-unit">%</span>
    </div>

    <div class="liquid-capsule">
      <span class="liquid-track">
        <i
          class="liquid-fill"
          :style="{ transform: 'scaleX(' + Math.min(1, Math.max(0, level / 100)) + ')' }"
        />
      </span>
      <input
        type="range"
        min="0"
        max="100"
        step="1"
        v-model.number="level"
        class="slider-hit"
      />
    </div>

    <span class="slider-hint">{{ hint }}</span>
  </div>
</template>
