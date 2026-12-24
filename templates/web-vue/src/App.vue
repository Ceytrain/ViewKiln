<script setup lang="ts">
import { ref } from "vue";
import auroraNight from "./assets/aurora-night.svg";
import auroraSunset from "./assets/aurora-sunset.svg";
import prismOrb from "./assets/prism-orb.svg";
import ClimateCard from "./components/ClimateCard.vue";
import DynamicIsland from "./components/DynamicIsland.vue";
import LiquidSlider from "./components/LiquidSlider.vue";
import ToggleTile from "./components/ToggleTile.vue";
import "./glass.css";

const warm = ref(false);
const playing = ref(false);
</script>

<template>
  <main>
    <div class="bg-layer">
      <img :src="auroraNight" class="bg-img" alt="Aurora backdrop" />
      <img v-if="warm" :src="auroraSunset" class="bg-img" alt="Sunset backdrop" />
    </div>

    <section class="stage">
      <div class="col-left">
        <div class="glass-card tile-toggles">
          <div class="toggle-row">
            <ToggleTile label="AirDrop" icon="airdrop" />
            <ToggleTile label="Focus" icon="focus" />
          </div>

          <div class="toggle-row">
            <button class="qt-btn" @click="warm = !warm">
              <span class="qt-circle" :class="warm ? 'bg-[#f97316]' : 'bg-white/15'">
                <svg viewBox="0 0 24 24" width="19" height="19">
                  <circle cx="12" cy="12" r="4.5" fill="currentColor" />
                  <rect x="11" y="2.5" width="2" height="3.2" rx="1" fill="currentColor" />
                  <rect x="11" y="18.3" width="2" height="3.2" rx="1" fill="currentColor" />
                  <rect x="2.5" y="11" width="3.2" height="2" rx="1" fill="currentColor" />
                  <rect x="18.3" y="11" width="3.2" height="2" rx="1" fill="currentColor" />
                </svg>
              </span>
              <span class="qt-label">Sunset</span>
            </button>

            <button class="qt-btn" @click="playing = !playing">
              <span class="qt-circle" :class="playing ? 'bg-[#ec4899]' : 'bg-white/15'">
                <svg viewBox="0 0 24 24" width="19" height="19">
                  <path
                    d="M12 3L14.6 9.4L21 12L14.6 14.6L12 21L9.4 14.6L3 12L9.4 9.4L12 3Z"
                    fill="currentColor"
                  />
                </svg>
              </span>
              <span class="qt-label">Motion</span>
            </button>
          </div>
        </div>

        <ClimateCard room="Studio" />
      </div>

      <div class="col-mid">
        <div class="glass-card tile-media">
          <div class="orb-frame">
            <img v-if="!playing" :src="prismOrb" class="orb-idle" alt="Spatial glass orb" />
            <img v-if="playing" :src="prismOrb" class="orb-live" alt="Floating spatial orb" />
          </div>

          <div class="media-copy">
            <span class="media-title">Liquid Glass</span>
            <span class="media-sub">Edit src/App</span>
          </div>

          <div class="transport">
            <button class="transport-sub" @click="warm = !warm">
              <svg viewBox="0 0 24 24" width="18" height="18">
                <path d="M18 6L9 12L18 18V6ZM6 6H8V18H6V6Z" fill="currentColor" />
              </svg>
            </button>

            <button class="transport-main" @click="playing = !playing">
              <span class="play-box-lg">
                <svg v-if="!playing" viewBox="0 0 24 24" width="22" height="22" class="icon-abs">
                  <path d="M8 5L19 12L8 19V5Z" fill="currentColor" />
                </svg>
                <svg v-if="playing" viewBox="0 0 24 24" width="22" height="22" class="icon-abs">
                  <rect x="6" y="5" width="4.2" height="14" rx="1.4" fill="currentColor" />
                  <rect x="13.8" y="5" width="4.2" height="14" rx="1.4" fill="currentColor" />
                </svg>
              </span>
            </button>

            <button class="transport-sub" @click="warm = !warm">
              <svg viewBox="0 0 24 24" width="18" height="18">
                <path d="M6 6L15 12L6 18V6ZM16 6H18V18H16V6Z" fill="currentColor" />
              </svg>
            </button>
          </div>

          <div class="media-pill-row">
            <span class="spatial-chip">
              <svg viewBox="0 0 24 24" width="13" height="13">
                <circle cx="12" cy="12" r="4" fill="currentColor" />
                <circle cx="4" cy="12" r="2" fill="currentColor" />
                <circle cx="20" cy="12" r="2" fill="currentColor" />
              </svg>
              <span class="scene-label-box">
                <span v-if="!warm" class="scene-label-txt">Aurora Scene</span>
                <span v-if="warm" class="scene-label-txt">Sunset Scene</span>
              </span>
            </span>
          </div>
        </div>
      </div>

      <div class="col-right">
        <LiquidSlider label="Display" hint="True Tone" icon="display" :defaultValue="78" />
        <LiquidSlider label="Sound" hint="Spatial Audio" icon="sound" :defaultValue="64" />
      </div>
    </section>

    <DynamicIsland brand="ViewKiln" scene="Spatial" />
  </main>
</template>
