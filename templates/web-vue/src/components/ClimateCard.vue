<script setup lang="ts">
import { ref } from "vue";

defineProps<{
  room: string;
}>();

const temp = ref(22);
</script>

<template>
  <div class="glass-card tile-climate">
    <div class="tile-head">
      <div class="tile-head-left">
        <svg viewBox="0 0 24 24" width="17" height="17">
          <rect x="9.5" y="3" width="5" height="11" rx="2.5" fill="currentColor" />
          <circle cx="12" cy="17" r="4.8" fill="currentColor" />
        </svg>
        <span>Climate</span>
      </div>
      <span class="climate-tag">{{ room }}</span>
    </div>

    <div class="climate-row">
      <button class="glass-circle-btn" @click="temp--">-</button>
      <div class="temp-readout">
        <span class="temp-num">{{ temp }}</span>
        <span class="temp-deg">°</span>
      </div>
      <button class="glass-circle-btn" @click="temp++">+</button>
    </div>

    <span class="climate-foot">Target comfort</span>
  </div>
</template>
